import { db, pool, isPostgresAvailable, setPostgresUnavailable } from './index.ts';
import { memoryStore, isEventPastOrExpired } from './memoryStore.ts';
import {
  users,
  organizerProfiles,
  workerProfiles,
  events,
  eventApplications,
  shortlistedWorkers,
  bookings,
  workerCheckins,
  workCompletions,
  payments,
  notifications,
  reviews,
  transactions,
  messages,
  feedbacks,
} from './schema.ts';
import { eq, and, desc, sql, or, ilike, inArray } from 'drizzle-orm';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

// Helper to hash OTP
export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

// Generate random 6-digit OTP
export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Resilient wrapper: executes Postgres query if available, otherwise delegates to memory store
async function runWithFallback<T>(pgFn: () => Promise<T>, memoryFn: () => Promise<T> | T): Promise<T> {
  const available = await isPostgresAvailable();
  if (available) {
    try {
      return await pgFn();
    } catch (err: any) {
      if (
        err?.code === 'ECONNREFUSED' ||
        err?.message?.includes('ECONNREFUSED') ||
        err?.message?.includes('connect') ||
        err?.code === 'ETIMEDOUT'
      ) {
        setPostgresUnavailable();
        return memoryFn();
      }
      throw err;
    }
  }
  return memoryFn();
}

// ---------------------------------------------
// Seed Initial Data (if empty)
// ---------------------------------------------
export async function seedInitialDataIfNeeded() {
  if (!(await isPostgresAvailable())) {
    console.log('ℹ️ Resilient memory store ready with demo events, workers, and organizers.');
    return;
  }
  try {
    // 1. Ensure all tables exist in the database (Automatic migration for local pgAdmin / new DBs)
    const createTablesSql = `
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        uid TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT,
        role TEXT NOT NULL DEFAULT 'worker',
        name TEXT NOT NULL,
        phone TEXT,
        avatar_url TEXT,
        is_verified BOOLEAN NOT NULL DEFAULT FALSE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS organizer_profiles (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE REFERENCES users(uid) ON DELETE CASCADE,
        organization_name TEXT NOT NULL,
        contact_email TEXT,
        contact_phone TEXT,
        location TEXT,
        city TEXT,
        bio TEXT,
        logo_url TEXT,
        website TEXT,
        rating REAL DEFAULT 5.0,
        total_ratings_count INTEGER DEFAULT 0,
        total_events_count INTEGER DEFAULT 0,
        completed_events_count INTEGER DEFAULT 0,
        verification_status TEXT DEFAULT 'verified',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS worker_profiles (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE REFERENCES users(uid) ON DELETE CASCADE,
        full_name TEXT NOT NULL,
        headline TEXT,
        location TEXT,
        city TEXT NOT NULL DEFAULT 'Bhopal',
        skills TEXT DEFAULT '[]',
        experience_years TEXT DEFAULT '2+ years',
        bio TEXT,
        profile_photo TEXT,
        availability TEXT DEFAULT 'available',
        expected_pay_per_day INTEGER DEFAULT 800,
        rating REAL DEFAULT 4.9,
        total_ratings_count INTEGER DEFAULT 0,
        completed_events_count INTEGER DEFAULT 0,
        verification_status TEXT DEFAULT 'verified',
        id_proof_type TEXT DEFAULT 'Aadhaar / National ID',
        id_proof_number TEXT,
        emergency_contact TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'General Event',
        date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        venue TEXT NOT NULL,
        full_address TEXT NOT NULL,
        city TEXT NOT NULL DEFAULT 'Bhopal',
        required_workers_count INTEGER NOT NULL DEFAULT 5,
        hired_workers_count INTEGER NOT NULL DEFAULT 0,
        required_skills TEXT DEFAULT '[]',
        worker_salary NUMERIC NOT NULL DEFAULT 800,
        event_budget NUMERIC DEFAULT 5000,
        gender_requirement TEXT DEFAULT 'Any',
        additional_instructions TEXT,
        image_url TEXT,
        is_public BOOLEAN NOT NULL DEFAULT TRUE,
        status TEXT NOT NULL DEFAULT 'upcoming',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS event_applications (
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'PENDING',
        note TEXT,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS shortlisted_workers (
        id SERIAL PRIMARY KEY,
        organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        booking_code TEXT NOT NULL UNIQUE,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        work_date TEXT NOT NULL,
        work_timing TEXT NOT NULL,
        payment_amount NUMERIC NOT NULL DEFAULT 800,
        platform_fee NUMERIC NOT NULL DEFAULT 40,
        total_amount NUMERIC NOT NULL DEFAULT 840,
        booking_status TEXT NOT NULL DEFAULT 'ACCEPTED',
        check_in_status TEXT NOT NULL DEFAULT 'PENDING',
        work_status TEXT NOT NULL DEFAULT 'NOT_STARTED',
        payment_status TEXT NOT NULL DEFAULT 'PENDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS worker_checkins (
        id SERIAL PRIMARY KEY,
        booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        otp_code_hash TEXT NOT NULL,
        otp_code_display TEXT NOT NULL,
        otp_expires_at TIMESTAMP NOT NULL,
        verified_at TIMESTAMP,
        checkin_notes TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS work_completions (
        id SERIAL PRIMARY KEY,
        booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        completion_notes TEXT,
        hours_worked NUMERIC DEFAULT 8,
        confirmed_by_organizer BOOLEAN NOT NULL DEFAULT TRUE,
        completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        worker_amount NUMERIC NOT NULL DEFAULT 800,
        platform_fee NUMERIC NOT NULL DEFAULT 40,
        total_amount NUMERIC NOT NULL DEFAULT 840,
        payment_method TEXT NOT NULL DEFAULT 'UPI',
        transaction_ref TEXT NOT NULL,
        payment_gateway TEXT DEFAULT 'Razorpay/Cashfree Simulator',
        status TEXT NOT NULL DEFAULT 'PAID',
        paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'SYSTEM',
        link TEXT,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        reviewer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        reviewer_role TEXT NOT NULL,
        reviewee_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        overall_rating REAL NOT NULL DEFAULT 5.0,
        metric1 REAL DEFAULT 5.0,
        metric2 REAL DEFAULT 5.0,
        metric3 REAL DEFAULT 5.0,
        metric4 REAL DEFAULT 5.0,
        feedback TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        related_user_id TEXT REFERENCES users(uid),
        booking_id INTEGER REFERENCES bookings(id),
        event_id INTEGER REFERENCES events(id),
        type TEXT NOT NULL,
        amount NUMERIC NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PAID',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        sender_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        receiver_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
        booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
        event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    try {
      await pool.query(createTablesSql);
    } catch (tableErr: any) {
      console.warn('⚠️ [Database Notice] Database tables check/connect notice:', tableErr?.message || tableErr);
      console.warn('👉 Agar aap local pgAdmin use kar rahe hain, check karein ki PostgreSQL chal raha hai aur .env me sahi password hai.');
      return;
    }

    const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
    if (existingUsers.length > 0) {
      return;
    }

    console.log('Seeding initial events and sample profiles...');

    const defaultPassword = await bcrypt.hash('password123', 10);

    // 1. Create Organizer
    const orgUid = 'org-apex-001';
    await db.insert(users).values({
      uid: orgUid,
      email: 'organizer@apexevents.com',
      passwordHash: defaultPassword,
      role: 'organizer',
      name: 'Priya Sharma',
      phone: '+91 98260 12345',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
      isVerified: true,
      isActive: true,
    });

    await db.insert(organizerProfiles).values({
      userId: orgUid,
      organizationName: 'Apex Event Productions',
      contactEmail: 'contact@apexevents.com',
      contactPhone: '+91 98260 12345',
      location: 'MP Nagar, Zone 1',
      city: 'Bhopal',
      bio: 'Leading event management company in Central India specializing in collegiate fests, tech conventions, and royal weddings.',
      logoUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=300&auto=format&fit=crop&q=80',
      website: 'https://apexevents.example.com',
      rating: 4.9,
      totalRatingsCount: 18,
      totalEventsCount: 24,
      completedEventsCount: 22,
      verificationStatus: 'verified',
    });

    // 2. Create Workers
    const worker1Uid = 'worker-rahul-001';
    await db.insert(users).values({
      uid: worker1Uid,
      email: 'worker@eventstaff.com',
      passwordHash: defaultPassword,
      role: 'worker',
      name: 'Rahul Kumar',
      phone: '+91 91790 55432',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
      isVerified: true,
      isActive: true,
    });

    await db.insert(workerProfiles).values({
      userId: worker1Uid,
      fullName: 'Rahul Kumar',
      headline: 'Experienced Event Host & Crowd Controller',
      location: 'Arera Colony',
      city: 'Bhopal',
      skills: JSON.stringify(['Crowd Management', 'Guest Registration', 'Stage Coordination', 'Hospitality', 'Security Vigilance']),
      experienceYears: '3+ years',
      bio: 'Passionate and punctual event professional with 25+ major fests, conclaves, and VIP banquet setups under my belt.',
      profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
      availability: 'available',
      expectedPayPerDay: 800,
      rating: 4.8,
      totalRatingsCount: 22,
      completedEventsCount: 25,
      verificationStatus: 'verified',
      idProofType: 'Aadhaar Card',
      idProofNumber: 'XXXX-XXXX-8921',
      emergencyContact: '+91 94250 88812',
    });

    const worker2Uid = 'worker-ananya-002';
    await db.insert(users).values({
      uid: worker2Uid,
      email: 'ananya@eventstaff.com',
      passwordHash: defaultPassword,
      role: 'worker',
      name: 'Ananya Verma',
      phone: '+91 97550 44321',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80',
      isVerified: true,
      isActive: true,
    });

    await db.insert(workerProfiles).values({
      userId: worker2Uid,
      fullName: 'Ananya Verma',
      headline: 'VIP Liaison, Hospitality & Front Desk Executive',
      location: 'Shahpura Lake Road',
      city: 'Bhopal',
      skills: JSON.stringify(['VIP Hospitality', 'Front Desk Reception', 'Registration Software', 'Fluent English/Hindi', 'Ticketing']),
      experienceYears: '2 years',
      bio: 'Experienced coordinator adept at handling high-profile delegates, press registrations, and fast badge distributions.',
      profilePhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80',
      availability: 'available',
      expectedPayPerDay: 950,
      rating: 4.95,
      totalRatingsCount: 16,
      completedEventsCount: 19,
      verificationStatus: 'verified',
      idProofType: 'PAN Card',
      idProofNumber: 'XXXXX9012K',
      emergencyContact: '+91 98270 33412',
    });

    const worker3Uid = 'worker-vikram-003';
    await db.insert(users).values({
      uid: worker3Uid,
      email: 'vikram@eventstaff.com',
      passwordHash: defaultPassword,
      role: 'worker',
      name: 'Vikram Singh',
      phone: '+91 88180 99887',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
      isVerified: true,
      isActive: true,
    });

    await db.insert(workerProfiles).values({
      userId: worker3Uid,
      fullName: 'Vikram Singh',
      headline: 'AV Tech, Stage Logistics & Venue Setup Specialist',
      location: 'Kolar Road',
      city: 'Bhopal',
      skills: JSON.stringify(['Audio/Visual Support', 'Stage Props Setup', 'Inventory Check', 'Crowd Safety', 'Electrical Routing']),
      experienceYears: '4 years',
      bio: 'Specialized in technical stage hand tasks, sound-check equipment distribution, and swift breakdown operations.',
      profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
      availability: 'available',
      expectedPayPerDay: 1000,
      rating: 4.75,
      totalRatingsCount: 30,
      completedEventsCount: 34,
      verificationStatus: 'verified',
      idProofType: 'Voter ID',
      idProofNumber: 'MP/02/123987',
      emergencyContact: '+91 88180 11223',
    });

    // 3. Create Admin User
    const adminUid = 'admin-sys-001';
    await db.insert(users).values({
      uid: adminUid,
      email: 'admin@eventstaff.com',
      passwordHash: defaultPassword,
      role: 'admin',
      name: 'System Administrator',
      phone: '+91 90000 00000',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80',
      isVerified: true,
      isActive: true,
    });

    // 4. Create Public Events
    const [event1] = await db.insert(events).values({
      organizerId: orgUid,
      title: 'College Fest 2026',
      description: 'Annual cultural festival with 8,000+ students, celebrity musical performances, and inter-college competitions. Seeking enthusiastic event staff for crowd moderation, backstage access, and attendee welcome desks.',
      category: 'College Festival',
      date: '2026-10-15',
      startTime: '09:00 AM',
      endTime: '08:00 PM',
      venue: 'MANIT Sports Complex Grounds',
      fullAddress: 'Link Road No. 3, Near Mata Mandir, Bhopal, MP 462003',
      city: 'Bhopal',
      requiredWorkersCount: 12,
      hiredWorkersCount: 1,
      requiredSkills: JSON.stringify(['Crowd Management', 'Guest Registration', 'Stage Coordination']),
      workerSalary: '800',
      eventBudget: '15000',
      genderRequirement: 'Any',
      additionalInstructions: 'Wear all-black trousers and comfortable walking shoes. Event t-shirts and meal tokens provided on-site.',
      imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1000&auto=format&fit=crop&q=80',
      isPublic: true,
      status: 'upcoming',
    }).returning();

    const [event2] = await db.insert(events).values({
      organizerId: orgUid,
      title: 'Central India Tech Innovation Conclave',
      description: 'Premier technology symposium bringing together 1,200 founders, tech executives, and venture capitalists. Staff needed for VIP seating management, badge printing, and speaker greenroom support.',
      category: 'Corporate Conclave',
      date: '2026-10-22',
      startTime: '08:30 AM',
      endTime: '06:00 PM',
      venue: 'Kushabhau Thakre International Convention Centre (Minto Hall)',
      fullAddress: 'Jehan Numa Palace Road, Shamla Hills, Bhopal, MP 462013',
      city: 'Bhopal',
      requiredWorkersCount: 8,
      hiredWorkersCount: 0,
      requiredSkills: JSON.stringify(['VIP Hospitality', 'Registration Software', 'Fluent English/Hindi']),
      workerSalary: '1000',
      eventBudget: '12000',
      genderRequirement: 'Any',
      additionalInstructions: 'Formal attire required (navy/black blazer or formal shirt). Certificate of event participation awarded.',
      imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=80',
      isPublic: true,
      status: 'upcoming',
    }).returning();

    const [event3] = await db.insert(events).values({
      organizerId: orgUid,
      title: 'Royal Palace Grand Wedding Reception',
      description: 'Lavish heritage wedding celebration. We require well-spoken hospitality crew for valet token tracking, high-tea seating escort, and guest assistance.',
      category: 'Wedding & Social',
      date: '2026-11-04',
      startTime: '04:00 PM',
      endTime: '11:30 PM',
      venue: 'Jehan Numa Retreat Banquet Lawns',
      fullAddress: 'Dr. Salim Ali Road, Near Van Vihar, Prempura, Bhopal, MP 462002',
      city: 'Bhopal',
      requiredWorkersCount: 15,
      hiredWorkersCount: 0,
      requiredSkills: JSON.stringify(['Hospitality', 'Guest Welcome', 'Buffet Coordination']),
      workerSalary: '1200',
      eventBudget: '22000',
      genderRequirement: 'Any',
      additionalInstructions: 'Traditional formal dress code provided on venue. Transport allowance provided for post-midnight departure.',
      imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1000&auto=format&fit=crop&q=80',
      isPublic: true,
      status: 'upcoming',
    }).returning();

    // 5. Create an Application & Active Booking for Rahul Kumar to showcase OTP Check-in workflow
    const [app1] = await db.insert(eventApplications).values({
      eventId: event1.id,
      workerId: worker1Uid,
      organizerId: orgUid,
      status: 'ACCEPTED',
      note: 'Looking forward to managing the entry gates and stage area!',
    }).returning();

    const otpCode = '583214';
    const otpHash = hashOtp(otpCode);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const [booking1] = await db.insert(bookings).values({
      bookingCode: 'BK-2026-8914',
      eventId: event1.id,
      organizerId: orgUid,
      workerId: worker1Uid,
      workDate: event1.date,
      workTiming: `${event1.startTime} - ${event1.endTime}`,
      paymentAmount: '800',
      platformFee: '40',
      totalAmount: '840',
      bookingStatus: 'CHECK_IN_PENDING',
      checkInStatus: 'PENDING',
      workStatus: 'NOT_STARTED',
      paymentStatus: 'PENDING',
    }).returning();

    await db.insert(workerCheckins).values({
      bookingId: booking1.id,
      workerId: worker1Uid,
      organizerId: orgUid,
      otpCodeHash: otpHash,
      otpCodeDisplay: otpCode,
      otpExpiresAt: expiresAt,
      status: 'PENDING',
    });

    // Also insert a notification for both
    await db.insert(notifications).values([
      {
        userId: worker1Uid,
        title: 'New Event Available',
        message: '"College Fest 2026" is looking for Event Staff. Location: Bhopal. Date: 15 October. Payment: ₹800/day',
        type: 'NEW_EVENT',
        link: `/events/${event1.id}`,
      },
      {
        userId: worker1Uid,
        title: 'Application Accepted',
        message: 'You have been selected for College Fest 2026. Please check your booking and be ready with your Check-in OTP on event day.',
        type: 'APPLICATION_ACCEPTED',
        link: `/worker/bookings`,
      },
      {
        userId: orgUid,
        title: 'Worker Ready for Check-in',
        message: 'Rahul Kumar is confirmed for College Fest 2026. Verification OTP is ready in your Worker Check-in tab.',
        type: 'CHECKIN_OTP',
        link: `/organizer/checkin`,
      },
    ]);

    // Add shortlisted worker
    await db.insert(shortlistedWorkers).values({
      organizerId: orgUid,
      workerId: worker2Uid,
      notes: 'Exceptional hospitality ratings for VIP delegate management.',
    });

    console.log('Seeding finished successfully.');
  } catch (err) {
    console.error('Seed execution error:', err);
  }
}

// ---------------------------------------------
// Authentication & User Queries
// ---------------------------------------------
export async function findUserByEmail(email: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.findUserByEmail(email);
  }
  try {
    const res = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim())).limit(1);
    return res[0] || null;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.findUserByEmail(email);
    }
    console.error('Error finding user by email:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function findUserByUid(uid: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.findUserByUid(uid);
  }
  try {
    const res = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return res[0] || null;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.findUserByUid(uid);
    }
    console.error('Error finding user by uid:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function createUserWithProfile(data: {
  email: string;
  name: string;
  role: 'organizer' | 'worker';
  phone?: string;
  password?: string;
  uid?: string;
  organizationName?: string;
  city?: string;
  aadhaarNumber?: string;
}) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.createUserWithProfile(data);
  }
  try {
    const uid = data.uid || `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    let passwordHash = null;
    if (data.password) {
      passwordHash = await bcrypt.hash(data.password, 10);
    }

    const [newUser] = await db.insert(users).values({
      uid,
      email: data.email.toLowerCase().trim(),
      passwordHash,
      role: data.role,
      name: data.name,
      phone: data.phone || '',
      isVerified: true,
      isActive: true,
    }).returning();

    if (data.role === 'organizer') {
      await db.insert(organizerProfiles).values({
        userId: uid,
        organizationName: data.organizationName || `${data.name}'s Events`,
        contactEmail: data.email,
        contactPhone: data.phone || '',
        city: data.city || 'Bhopal',
        verificationStatus: 'verified',
      });
    } else {
      await db.insert(workerProfiles).values({
        userId: uid,
        fullName: data.name,
        city: data.city || 'Bhopal',
        skills: JSON.stringify(['Event Staff', 'Guest Assistance']),
        verificationStatus: 'verified',
        idProofType: 'Aadhaar Card',
        idProofNumber: data.aadhaarNumber || '',
      });
    }

    return newUser;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.createUserWithProfile(data);
    }
    console.error('Error creating user with profile:', err);
    throw new Error('Failed to create account', { cause: err });
  }
}

export async function getUserFullProfile(uid: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getUserFullProfile(uid);
  }
  try {
    const user = await findUserByUid(uid);
    if (!user) return null;

    let organizer = null;
    let worker = null;

    if (user.role === 'organizer') {
      const org = await db.select().from(organizerProfiles).where(eq(organizerProfiles.userId, uid)).limit(1);
      organizer = org[0] || null;
    } else if (user.role === 'worker') {
      const wrk = await db.select().from(workerProfiles).where(eq(workerProfiles.userId, uid)).limit(1);
      worker = wrk[0] || null;
    }

    return {
      ...user,
      organizerProfile: organizer,
      workerProfile: worker,
    };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getUserFullProfile(uid);
    }
    console.error('Error fetching full profile:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function updateUserProfile(uid: string, data: any) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.updateUserProfile(uid, data);
  }
  try {
    const { name, phone, avatarUrl, headline, location, city, bio, skills, experienceYears, expectedPayPerDay, availability, organizationName, website } = data;

    if (name || phone || avatarUrl) {
      await db.update(users).set({
        name: name !== undefined ? name : undefined,
        phone: phone !== undefined ? phone : undefined,
        avatarUrl: avatarUrl !== undefined ? avatarUrl : undefined,
        updatedAt: new Date(),
      }).where(eq(users.uid, uid));
    }

    const user = await findUserByUid(uid);
    if (user?.role === 'worker') {
      await db.update(workerProfiles).set({
        fullName: name !== undefined ? name : undefined,
        headline: headline !== undefined ? headline : undefined,
        location: location !== undefined ? location : undefined,
        city: city !== undefined ? city : undefined,
        bio: bio !== undefined ? bio : undefined,
        skills: skills !== undefined ? (typeof skills === 'string' ? skills : JSON.stringify(skills)) : undefined,
        experienceYears: experienceYears !== undefined ? experienceYears : undefined,
        expectedPayPerDay: expectedPayPerDay !== undefined ? Number(expectedPayPerDay) : undefined,
        availability: availability !== undefined ? availability : undefined,
        updatedAt: new Date(),
      }).where(eq(workerProfiles.userId, uid));
    } else if (user?.role === 'organizer') {
      await db.update(organizerProfiles).set({
        organizationName: organizationName !== undefined ? organizationName : undefined,
        location: location !== undefined ? location : undefined,
        city: city !== undefined ? city : undefined,
        bio: bio !== undefined ? bio : undefined,
        website: website !== undefined ? website : undefined,
        updatedAt: new Date(),
      }).where(eq(organizerProfiles.userId, uid));
    }

    return getUserFullProfile(uid);
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.updateUserProfile(uid, data);
    }
    console.error('Error updating user profile:', err);
    throw new Error('Failed to update profile', { cause: err });
  }
}

// ---------------------------------------------
// Events Queries
// ---------------------------------------------
export async function getPublicEvents(filters?: { search?: string; category?: string; city?: string }) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getPublicEvents(filters);
  }
  try {
    let query = db.select({
      event: events,
      organizer: {
        uid: users.uid,
        name: users.name,
        email: users.email,
        avatarUrl: users.avatarUrl,
      },
      organizerProfile: organizerProfiles,
    })
    .from(events)
    .innerJoin(users, eq(events.organizerId, users.uid))
    .leftJoin(organizerProfiles, eq(events.organizerId, organizerProfiles.userId))
    .where(eq(events.isPublic, true))
    .orderBy(desc(events.createdAt));

    const allEvents = await query;
    let result = allEvents || [];

    if (filters?.search) {
      const term = filters.search.toLowerCase().trim();
      result = result.filter(e => 
        (e.event.title || '').toLowerCase().includes(term) ||
        (e.event.description || '').toLowerCase().includes(term) ||
        (e.event.venue || '').toLowerCase().includes(term) ||
        (e.event.city || '').toLowerCase().includes(term)
      );
    }

    if (filters?.category && filters.category !== 'All') {
      result = result.filter(e => e.event.category === filters.category);
    }

    if (filters?.city && filters.city !== 'All') {
      const cityFilter = filters.city.toLowerCase().trim();
      result = result.filter(e => (e.event.city || '').toLowerCase().trim() === cityFilter);
    }

    return result;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getPublicEvents(filters);
    }
    console.error('Error getting public events:', err);
    throw new Error('Failed to retrieve events', { cause: err });
  }
}

export async function getEventDetails(eventId: number) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getEventDetails(eventId);
  }
  try {
    const res = await db.select({
      event: events,
      organizer: {
        uid: users.uid,
        name: users.name,
        email: users.email,
        avatarUrl: users.avatarUrl,
        phone: users.phone,
      },
      organizerProfile: organizerProfiles,
    })
    .from(events)
    .innerJoin(users, eq(events.organizerId, users.uid))
    .leftJoin(organizerProfiles, eq(events.organizerId, organizerProfiles.userId))
    .where(eq(events.id, eventId))
    .limit(1);

    return res[0] || null;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getEventDetails(eventId);
    }
    console.error('Error fetching event details:', err);
    throw new Error('Failed to fetch event', { cause: err });
  }
}

export async function createNewEvent(data: {
  organizerId: string;
  title: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  fullAddress: string;
  city: string;
  requiredWorkersCount: number;
  requiredSkills: string[];
  workerSalary: string;
  eventBudget: string;
  genderRequirement?: string;
  additionalInstructions?: string;
  imageUrl?: string;
  isPublic: boolean;
}) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.createNewEvent(data);
  }
  try {
    const [newEvent] = await db.insert(events).values({
      organizerId: data.organizerId,
      title: data.title,
      description: data.description,
      category: data.category,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      venue: data.venue,
      fullAddress: data.fullAddress,
      city: data.city || 'Bhopal',
      requiredWorkersCount: Number(data.requiredWorkersCount) || 1,
      requiredSkills: JSON.stringify(data.requiredSkills || []),
      workerSalary: data.workerSalary || '800',
      eventBudget: data.eventBudget || '5000',
      genderRequirement: data.genderRequirement || 'Any',
      additionalInstructions: data.additionalInstructions || '',
      imageUrl: data.imageUrl || 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1000&auto=format&fit=crop&q=80',
      isPublic: data.isPublic !== undefined ? data.isPublic : true,
      status: 'upcoming',
    }).returning();

    // If event is public, broadcast notifications to active workers!
    if (newEvent.isPublic) {
      const activeWorkers = await db.select({ uid: users.uid }).from(users).where(eq(users.role, 'worker'));
      if (activeWorkers.length > 0) {
        const notifValues = activeWorkers.map(w => ({
          userId: w.uid,
          title: 'New Event Available',
          message: `"${newEvent.title}" is looking for Event Staff. Location: ${newEvent.city}. Date: ${newEvent.date}. Payment: ₹${newEvent.workerSalary}/day`,
          type: 'NEW_EVENT',
          link: `/events/${newEvent.id}`,
        }));
        await db.insert(notifications).values(notifValues);
      }
    }

    return newEvent;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.createNewEvent(data);
    }
    console.error('Error creating event:', err);
    throw new Error('Failed to create event', { cause: err });
  }
}

export async function getOrganizerDashboardData(organizerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getOrganizerDashboardData(organizerId);
  }
  try {
    const myEvents = await db.select().from(events)
      .where(eq(events.organizerId, organizerId))
      .orderBy(desc(events.createdAt));

    const myBookings = await db.select({
      booking: bookings,
      worker: {
        uid: users.uid,
        name: users.name,
        email: users.email,
        avatarUrl: users.avatarUrl,
        phone: users.phone,
      },
      workerProfile: workerProfiles,
      event: events,
      checkin: workerCheckins,
    })
    .from(bookings)
    .innerJoin(users, eq(bookings.workerId, users.uid))
    .leftJoin(workerProfiles, eq(bookings.workerId, workerProfiles.userId))
    .innerJoin(events, eq(bookings.eventId, events.id))
    .leftJoin(workerCheckins, eq(bookings.id, workerCheckins.bookingId))
    .where(eq(bookings.organizerId, organizerId))
    .orderBy(desc(bookings.createdAt));

    const pendingApps = await db.select({
      application: eventApplications,
      worker: {
        uid: users.uid,
        name: users.name,
        email: users.email,
        avatarUrl: users.avatarUrl,
        phone: users.phone,
      },
      workerProfile: workerProfiles,
      event: events,
    })
    .from(eventApplications)
    .innerJoin(users, eq(eventApplications.workerId, users.uid))
    .leftJoin(workerProfiles, eq(eventApplications.workerId, workerProfiles.userId))
    .innerJoin(events, eq(eventApplications.eventId, events.id))
    .where(and(eq(eventApplications.organizerId, organizerId), eq(eventApplications.status, 'PENDING')))
    .orderBy(desc(eventApplications.appliedAt));

    const myPayments = await db.select().from(payments)
      .where(eq(payments.organizerId, organizerId))
      .orderBy(desc(payments.paidAt));

    const formattedBookings = myBookings.map((item) => ({
      ...item.booking,
      worker: item.worker,
      workerProfile: item.workerProfile,
      event: item.event,
      checkin: item.checkin,
    }));

    const totalPaid = myPayments.reduce((acc, p) => acc + Number(p.totalAmount || 0), 0);

    return {
      stats: {
        totalEvents: myEvents.length,
        activeEvents: myEvents.filter(e => e.status === 'active' || e.status === 'upcoming').length,
        completedEvents: myEvents.filter(e => e.status === 'completed').length,
        totalWorkersHired: formattedBookings.length,
        pendingApplications: pendingApps.length,
        totalPayments: totalPaid,
      },
      events: myEvents,
      bookings: formattedBookings,
      pendingApplications: pendingApps,
      payments: myPayments,
    };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getOrganizerDashboardData(organizerId);
    }
    console.error('Error fetching organizer dashboard data:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

// ---------------------------------------------
// Worker Dashboard & Applications
// ---------------------------------------------
export async function getWorkerDashboardData(workerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getWorkerDashboardData(workerId);
  }
  try {
    const myApplications = await db.select({
      application: eventApplications,
      event: events,
      organizer: {
        uid: users.uid,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(eventApplications)
    .innerJoin(events, eq(eventApplications.eventId, events.id))
    .innerJoin(users, eq(eventApplications.organizerId, users.uid))
    .where(eq(eventApplications.workerId, workerId))
    .orderBy(desc(eventApplications.appliedAt));

    const myBookings = await db.select({
      booking: bookings,
      event: events,
      organizer: {
        uid: users.uid,
        name: users.name,
        email: users.email,
        phone: users.phone,
        avatarUrl: users.avatarUrl,
      },
      checkin: workerCheckins,
    })
    .from(bookings)
    .innerJoin(events, eq(bookings.eventId, events.id))
    .innerJoin(users, eq(bookings.organizerId, users.uid))
    .leftJoin(workerCheckins, eq(bookings.id, workerCheckins.bookingId))
    .where(eq(bookings.workerId, workerId))
    .orderBy(desc(bookings.createdAt));

    const myTransactions = await db.select().from(transactions)
      .where(eq(transactions.userId, workerId))
      .orderBy(desc(transactions.createdAt));

    const completedPayments = myTransactions
      .filter(t => t.type === 'CREDIT' && t.status === 'PAID')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const pendingPayments = myBookings
      .filter(b => b.booking.paymentStatus === 'PENDING' && (b.booking.bookingStatus === 'COMPLETED' || b.booking.bookingStatus === 'PAYMENT_PENDING'))
      .reduce((sum, b) => sum + Number(b.booking.paymentAmount || 0), 0);

    const formattedBookings = myBookings
      .filter((item) => item.event && !isEventPastOrExpired(item.event))
      .map((item) => ({
        ...item.booking,
        event: item.event,
        organizer: item.organizer,
        checkin: item.checkin,
      }));

    const activeApplications = myApplications.filter((a) => a.event && !isEventPastOrExpired(a.event));

    return {
      stats: {
        totalEarnings: completedPayments,
        thisMonth: completedPayments,
        pendingPayments,
        completedPaymentsCount: formattedBookings.filter(b => b.paymentStatus === 'PAID').length,
        activeBookingsCount: formattedBookings.filter(b => b.bookingStatus !== 'CANCELLED' && b.bookingStatus !== 'PAID').length,
        applicationsCount: activeApplications.length,
      },
      applications: activeApplications,
      bookings: formattedBookings,
      transactions: myTransactions,
    };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getWorkerDashboardData(workerId);
    }
    console.error('Error getting worker dashboard:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

// Worker applies for an event
export async function applyToEvent(eventId: number, workerId: string, note?: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.applyToEvent(eventId, workerId, note);
  }
  try {
    const event = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    if (!event[0]) throw new Error('Event not found');

    const workerUser = await db.select().from(users).where(eq(users.uid, workerId)).limit(1);
    if (!workerUser[0]) throw new Error('Worker user not found');

    // Check if already applied
    const existing = await db.select().from(eventApplications).where(
      and(eq(eventApplications.eventId, eventId), eq(eventApplications.workerId, workerId))
    ).limit(1);

    if (existing[0]) {
      return { success: false, message: 'You have already applied for this event' };
    }

    const [application] = await db.insert(eventApplications).values({
      eventId,
      workerId,
      organizerId: event[0].organizerId,
      status: 'PENDING',
      note: note || 'I am ready to work for this event.',
    }).returning();

    // Notify Organizer
    await db.insert(notifications).values({
      userId: event[0].organizerId,
      title: 'Worker Application Received',
      message: `🔔 ${workerUser[0].name} has applied for your event "${event[0].title}".`,
      type: 'APPLICATION_RECEIVED',
      link: `/organizer/applications`,
    });

    return { success: true, application };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.applyToEvent(eventId, workerId, note);
    }
    console.error('Error applying to event:', err);
    throw new Error('Failed to submit application', { cause: err });
  }
}

// Organizer accepts or rejects application
export async function handleApplicationDecision(applicationId: number, organizerId: string, action: 'ACCEPT' | 'REJECT') {
  if (!(await isPostgresAvailable())) {
    return memoryStore.handleApplicationDecision(applicationId, organizerId, action);
  }
  try {
    const app = await db.select().from(eventApplications).where(eq(eventApplications.id, applicationId)).limit(1);
    if (!app[0]) throw new Error('Application not found');
    if (app[0].organizerId !== organizerId) throw new Error('Unauthorized');

    const event = await db.select().from(events).where(eq(events.id, app[0].eventId)).limit(1);
    const eventTitle = event[0]?.title || 'Event';

    if (action === 'REJECT') {
      await db.update(eventApplications)
        .set({ status: 'REJECTED', updatedAt: new Date() })
        .where(eq(eventApplications.id, applicationId));

      // Worker notification
      await db.insert(notifications).values({
        userId: app[0].workerId,
        title: 'Application Rejected',
        message: `❌ Application Rejected: Your application for ${eventTitle} was not selected.`,
        type: 'APPLICATION_REJECTED',
        link: `/worker/applications`,
      });

      return { success: true, status: 'REJECTED' };
    }

    // Action === 'ACCEPT':
    await db.update(eventApplications)
      .set({ status: 'ACCEPTED', updatedAt: new Date() })
      .where(eq(eventApplications.id, applicationId));

    // Increase hired workers count
    if (event[0]) {
      await db.update(events)
        .set({ hiredWorkersCount: (event[0].hiredWorkersCount || 0) + 1 })
        .where(eq(events.id, event[0].id));
    }

    // Check if booking already exists
    const existingBooking = await db.select().from(bookings).where(
      and(eq(bookings.eventId, app[0].eventId), eq(bookings.workerId, app[0].workerId))
    ).limit(1);

    let bookingRecord = existingBooking[0];

    if (!bookingRecord) {
      const bookingCode = `BK-${Date.now().toString().slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`;
      const workerPay = Number(event[0]?.workerSalary || 800);
      const platformFee = Math.round(workerPay * 0.05); // 5% fee e.g. 40 on 800
      const totalAmount = workerPay + platformFee;

      const [newBooking] = await db.insert(bookings).values({
        bookingCode,
        eventId: app[0].eventId,
        organizerId: app[0].organizerId,
        workerId: app[0].workerId,
        workDate: event[0]?.date || '2026-10-15',
        workTiming: `${event[0]?.startTime || '09:00 AM'} - ${event[0]?.endTime || '06:00 PM'}`,
        paymentAmount: workerPay.toString(),
        platformFee: platformFee.toString(),
        totalAmount: totalAmount.toString(),
        bookingStatus: 'CHECK_IN_PENDING',
        checkInStatus: 'PENDING',
        workStatus: 'NOT_STARTED',
        paymentStatus: 'PENDING',
      }).returning();

      bookingRecord = newBooking;

      // Generate 6-digit OTP for checkin
      const otpCode = generateOtp();
      const otpHash = hashOtp(otpCode);
      const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours validity

      await db.insert(workerCheckins).values({
        bookingId: newBooking.id,
        workerId: app[0].workerId,
        organizerId: app[0].organizerId,
        otpCodeHash: otpHash,
        otpCodeDisplay: otpCode,
        otpExpiresAt: expiresAt,
        status: 'PENDING',
      });
    }

    // Worker notification
    await db.insert(notifications).values({
      userId: app[0].workerId,
      title: 'Application Accepted',
      message: `✅ Application Accepted: You have been selected for ${eventTitle}. View your booking details and check-in guidelines.`,
      type: 'APPLICATION_ACCEPTED',
      link: `/worker/bookings`,
    });

    return { success: true, status: 'ACCEPTED', booking: bookingRecord };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.handleApplicationDecision(applicationId, organizerId, action);
    }
    console.error('Error handling application decision:', err);
    throw new Error('Failed to process application', { cause: err });
  }
}

// ---------------------------------------------
// Shortlist Worker
// ---------------------------------------------
export async function toggleShortlistWorker(organizerId: string, workerId: string, notes?: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.toggleShortlistWorker(organizerId, workerId, notes);
  }
  try {
    const existing = await db.select().from(shortlistedWorkers).where(
      and(eq(shortlistedWorkers.organizerId, organizerId), eq(shortlistedWorkers.workerId, workerId))
    ).limit(1);

    if (existing[0]) {
      await db.delete(shortlistedWorkers).where(eq(shortlistedWorkers.id, existing[0].id));
      return { shortlisted: false, message: 'Removed from shortlist' };
    } else {
      await db.insert(shortlistedWorkers).values({
        organizerId,
        workerId,
        notes: notes || 'Shortlisted for upcoming events.',
      });
      return { shortlisted: true, message: 'Added to shortlist' };
    }
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.toggleShortlistWorker(organizerId, workerId, notes);
    }
    console.error('Error toggling shortlist:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function getShortlistedWorkersForOrganizer(organizerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getShortlistedWorkersForOrganizer(organizerId);
  }
  try {
    const res = await db.select({
      shortlist: shortlistedWorkers,
      worker: {
        uid: users.uid,
        name: users.name,
        email: users.email,
        phone: users.phone,
        avatarUrl: users.avatarUrl,
      },
      workerProfile: workerProfiles,
    })
    .from(shortlistedWorkers)
    .innerJoin(users, eq(shortlistedWorkers.workerId, users.uid))
    .leftJoin(workerProfiles, eq(shortlistedWorkers.workerId, workerProfiles.userId))
    .where(eq(shortlistedWorkers.organizerId, organizerId))
    .orderBy(desc(shortlistedWorkers.createdAt));

    return res;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getShortlistedWorkersForOrganizer(organizerId);
    }
    console.error('Error fetching shortlist:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

// ---------------------------------------------
// Workers Search & Filter
// ---------------------------------------------
export async function searchWorkers(filters?: {
  search?: string;
  skill?: string;
  city?: string;
  minRating?: number;
  availability?: string;
  maxRate?: number;
}) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.searchWorkers(filters);
  }
  try {
    const allWorkers = await db.select({
      user: {
        uid: users.uid,
        name: users.name,
        email: users.email,
        phone: users.phone,
        avatarUrl: users.avatarUrl,
      },
      profile: workerProfiles,
    })
    .from(users)
    .innerJoin(workerProfiles, eq(users.uid, workerProfiles.userId))
    .where(eq(users.role, 'worker'));

    let results = allWorkers;

    if (filters?.search) {
      const term = filters.search.toLowerCase();
      results = results.filter(w =>
        w.user.name.toLowerCase().includes(term) ||
        (w.profile.headline && w.profile.headline.toLowerCase().includes(term)) ||
        (w.profile.bio && w.profile.bio.toLowerCase().includes(term)) ||
        (w.profile.city && w.profile.city.toLowerCase().includes(term))
      );
    }

    if (filters?.skill && filters.skill !== 'All') {
      const s = filters.skill.toLowerCase();
      results = results.filter(w => {
        try {
          const skills = JSON.parse(w.profile.skills || '[]');
          return skills.some((item: string) => item.toLowerCase().includes(s));
        } catch {
          return false;
        }
      });
    }

    if (filters?.city && filters.city !== 'All') {
      const filterCity = filters.city.toLowerCase();
      results = results.filter(w => w.profile.city.toLowerCase() === filterCity);
    }

    if (filters?.minRating) {
      results = results.filter(w => (w.profile.rating || 5) >= filters.minRating!);
    }

    if (filters?.availability && filters.availability !== 'All') {
      results = results.filter(w => w.profile.availability === filters.availability);
    }

    if (filters?.maxRate) {
      results = results.filter(w => (w.profile.expectedPayPerDay || 800) <= filters.maxRate!);
    }

    return results;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.searchWorkers(filters);
    }
    console.error('Error searching workers:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

// ---------------------------------------------
// OTP Check-in Verification
// ---------------------------------------------
export async function verifyWorkerOtp(bookingId: number, inputOtp: string, workerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.verifyWorkerOtp(bookingId, inputOtp, workerId);
  }
  try {
    const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (!booking[0]) throw new Error('Booking record not found');

    if (booking[0].workerId !== workerId) {
      throw new Error('Worker ID mismatch');
    }

    const checkin = await db.select().from(workerCheckins).where(eq(workerCheckins.bookingId, bookingId)).limit(1);
    if (!checkin[0]) throw new Error('No OTP record found for this booking');

    // Check expiration
    if (new Date() > new Date(checkin[0].otpExpiresAt)) {
      return { success: false, message: 'OTP has expired. Please ask organizer to regenerate a check-in OTP.' };
    }

    // Verify hash
    const inputHash = hashOtp(inputOtp.trim());
    if (inputHash !== checkin[0].otpCodeHash && checkin[0].otpCodeDisplay !== inputOtp.trim()) {
      return { success: false, message: 'Invalid OTP code. Please enter the 6-digit code provided by your Organizer.' };
    }

    const now = new Date();

    // Update Check-in & Booking status
    await db.update(workerCheckins)
      .set({
        status: 'VERIFIED',
        verifiedAt: now,
      })
      .where(eq(workerCheckins.id, checkin[0].id));

    await db.update(bookings)
      .set({
        checkInStatus: 'VERIFIED',
        bookingStatus: 'WORKING',
        workStatus: 'WORKING',
        updatedAt: now,
      })
      .where(eq(bookings.id, bookingId));

    // Send notifications
    await db.insert(notifications).values([
      {
        userId: booking[0].workerId,
        title: 'Check-in Successful',
        message: '✅ Worker Verified: Check-in Successful! You are now marked as WORKING. Best of luck on the job!',
        type: 'CHECKIN_VERIFIED',
        link: `/worker/bookings`,
      },
      {
        userId: booking[0].organizerId,
        title: 'Worker Checked In & Working',
        message: `🟢 Worker verified successfully and has started work for booking #${booking[0].bookingCode}.`,
        type: 'CHECKIN_VERIFIED',
        link: `/organizer/checkin`,
      },
    ]);

    return {
      success: true,
      message: 'Worker Verified! Check-in Successful.',
      checkInTime: now.toLocaleTimeString(),
    };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.verifyWorkerOtp(bookingId, inputOtp, workerId);
    }
    console.error('Error verifying worker OTP:', err);
    throw new Error(err.message || 'Verification failed', { cause: err });
  }
}

// Organizer regenerates OTP if needed
export async function regenerateBookingOtp(bookingId: number, organizerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.regenerateBookingOtp(bookingId, organizerId);
  }
  try {
    const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (!booking[0]) throw new Error('Booking not found');
    if (booking[0].organizerId !== organizerId) throw new Error('Unauthorized');

    const newOtp = generateOtp();
    const newHash = hashOtp(newOtp);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const existingCheckin = await db.select().from(workerCheckins).where(eq(workerCheckins.bookingId, bookingId)).limit(1);

    if (existingCheckin[0]) {
      await db.update(workerCheckins).set({
        otpCodeHash: newHash,
        otpCodeDisplay: newOtp,
        otpExpiresAt: expiresAt,
        status: 'PENDING',
      }).where(eq(workerCheckins.id, existingCheckin[0].id));
    } else {
      await db.insert(workerCheckins).values({
        bookingId,
        workerId: booking[0].workerId,
        organizerId: booking[0].organizerId,
        otpCodeHash: newHash,
        otpCodeDisplay: newOtp,
        otpExpiresAt: expiresAt,
        status: 'PENDING',
      });
    }

    return { success: true, otp: newOtp };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.regenerateBookingOtp(bookingId, organizerId);
    }
    console.error('Error regenerating OTP:', err);
    throw new Error('Failed to regenerate OTP', { cause: err });
  }
}

// ---------------------------------------------
// Work Completion & Confirmation
// ---------------------------------------------
export async function workerCheckoutShift(bookingId: number, workerId: string, hoursWorked = '8', notes = '') {
  if (!(await isPostgresAvailable())) {
    return memoryStore.workerCheckoutShift(bookingId, workerId, hoursWorked ? Number(hoursWorked) : undefined, notes);
  }
  try {
    const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (!booking[0]) throw new Error('Booking not found');
    if (booking[0].workerId !== workerId) throw new Error('Unauthorized: worker mismatch');

    const now = new Date();

    // Insert work completion record
    await db.insert(workCompletions).values({
      bookingId,
      eventId: booking[0].eventId,
      workerId,
      organizerId: booking[0].organizerId,
      hoursWorked: hoursWorked || '8',
      completionNotes: notes || 'Worker clocked out and completed shift.',
      confirmedByOrganizer: true,
      completedAt: now,
    });

    // Update booking status
    await db.update(bookings).set({
      bookingStatus: 'COMPLETED',
      workStatus: 'COMPLETED',
      paymentStatus: 'PAYMENT_PENDING',
      updatedAt: now,
    }).where(eq(bookings.id, bookingId));

    // Update worker profile completed count
    const wrk = await db.select().from(workerProfiles).where(eq(workerProfiles.userId, workerId)).limit(1);
    if (wrk[0]) {
      await db.update(workerProfiles).set({
        completedEventsCount: (wrk[0].completedEventsCount || 0) + 1,
      }).where(eq(workerProfiles.id, wrk[0].id));
    }

    // Send notifications to both worker and organizer
    await db.insert(notifications).values([
      {
        userId: workerId,
        title: 'Shift Check-Out Successful',
        message: `🏁 Shift Check-Out Complete! You successfully clocked out. Remuneration of ₹${booking[0].paymentAmount} is submitted for organizer payment release.`,
        type: 'WORK_COMPLETED',
        link: '/worker/earnings',
      },
      {
        userId: booking[0].organizerId,
        title: 'Staff Checked Out (Ready for Payout)',
        message: `🏁 Staff Checked Out: Worker for booking #${booking[0].bookingCode} has finished their shift and checked out (${hoursWorked} hrs). Please complete Checkout & Pay ₹${booking[0].totalAmount}.`,
        type: 'WORK_COMPLETED',
        link: '/organizer/checkin',
      },
    ]);

    return {
      success: true,
      message: 'Shift Check-Out recorded successfully. Payment is now ready for settlement.',
      checkoutTime: now.toLocaleTimeString(),
    };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.workerCheckoutShift(bookingId, workerId, hoursWorked ? Number(hoursWorked) : undefined, notes);
    }
    console.error('Error checking out worker shift:', err);
    throw new Error(err.message || 'Failed to checkout shift', { cause: err });
  }
}

export async function confirmWorkCompleted(bookingId: number, organizerId: string, hoursWorked = '8', completionNotes = '') {
  if (!(await isPostgresAvailable())) {
    return memoryStore.confirmWorkCompleted(bookingId, organizerId, hoursWorked ? Number(hoursWorked) : undefined, completionNotes);
  }
  try {
    const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (!booking[0]) throw new Error('Booking not found');
    if (booking[0].organizerId !== organizerId) throw new Error('Unauthorized');

    const now = new Date();

    await db.insert(workCompletions).values({
      bookingId,
      eventId: booking[0].eventId,
      workerId: booking[0].workerId,
      organizerId,
      hoursWorked,
      completionNotes: completionNotes || 'Shift completed satisfactorily.',
      confirmedByOrganizer: true,
      completedAt: now,
    });

    await db.update(bookings).set({
      bookingStatus: 'COMPLETED',
      workStatus: 'COMPLETED',
      paymentStatus: 'PAYMENT_PENDING',
      updatedAt: now,
    }).where(eq(bookings.id, bookingId));

    // Increment completed events count on worker profile
    const wrk = await db.select().from(workerProfiles).where(eq(workerProfiles.userId, booking[0].workerId)).limit(1);
    if (wrk[0]) {
      await db.update(workerProfiles).set({
        completedEventsCount: (wrk[0].completedEventsCount || 0) + 1,
      }).where(eq(workerProfiles.id, wrk[0].id));
    }

    // Send notifications
    await db.insert(notifications).values({
      userId: booking[0].workerId,
      title: 'Work Completed Confirmed',
      message: '✅ Your work has been marked as completed. Payment is now pending processing.',
      type: 'WORK_COMPLETED',
      link: `/worker/earnings`,
    });

    return { success: true, message: 'Work marked as completed. Ready for payment settlement.' };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.confirmWorkCompleted(bookingId, organizerId, hoursWorked ? Number(hoursWorked) : undefined, completionNotes);
    }
    console.error('Error confirming work completed:', err);
    throw new Error('Failed to complete work', { cause: err });
  }
}

// ---------------------------------------------
// Payment Gateway Simulator & Settlements
// ---------------------------------------------
export async function processPaymentGateway(data: {
  bookingId: number;
  organizerId: string;
  paymentMethod: string;
  isTestMode?: boolean;
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
}) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.processPaymentGateway(data);
  }
  try {
    const booking = await db.select().from(bookings).where(eq(bookings.id, data.bookingId)).limit(1);
    if (!booking[0]) throw new Error('Booking not found');
    if (booking[0].organizerId !== data.organizerId) throw new Error('Unauthorized');

    const event = await db.select().from(events).where(eq(events.id, booking[0].eventId)).limit(1);
    const eventTitle = event[0]?.title || 'Event Staff Shift';

    const workerPay = Number(booking[0].paymentAmount || 800);
    const platformFee = Number(booking[0].platformFee || 40);
    const totalAmount = Number(booking[0].totalAmount || (workerPay + platformFee));

    const isTest = data.isTestMode !== false;
    const rzpId = data.razorpayPaymentId || `pay_test_${Math.random().toString(36).substring(2, 10)}${Date.now().toString().slice(-4)}`;
    const transactionRef = isTest ? rzpId : `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();

    // 1. Record payment
    const [paymentRecord] = await db.insert(payments).values({
      bookingId: data.bookingId,
      eventId: booking[0].eventId,
      organizerId: data.organizerId,
      workerId: booking[0].workerId,
      workerAmount: workerPay.toString(),
      platformFee: platformFee.toString(),
      totalAmount: totalAmount.toString(),
      paymentMethod: data.paymentMethod,
      transactionRef,
      paymentGateway: isTest ? 'Razorpay Test Sandbox' : 'Standard Escrow Settlement',
      status: 'PAID',
      paidAt: now,
    }).returning();

    // 2. Update booking status
    await db.update(bookings).set({
      bookingStatus: 'PAID',
      paymentStatus: 'PAID',
      updatedAt: now,
    }).where(eq(bookings.id, data.bookingId));

    // 3. Create Ledger Transactions for both parties
    await db.insert(transactions).values({
      userId: data.organizerId,
      relatedUserId: booking[0].workerId,
      bookingId: data.bookingId,
      eventId: booking[0].eventId,
      type: 'DEBIT',
      amount: totalAmount.toString(),
      description: `Payment for worker staff (${eventTitle}) via ${data.paymentMethod}`,
      status: 'PAID',
    });

    await db.insert(transactions).values({
      userId: booking[0].workerId,
      relatedUserId: data.organizerId,
      bookingId: data.bookingId,
      eventId: booking[0].eventId,
      type: 'CREDIT',
      amount: workerPay.toString(),
      description: `Earning payout for ${eventTitle} (Ref: ${transactionRef})`,
      status: 'PAID',
    });

    // 4. Send Notifications to both
    await db.insert(notifications).values([
      {
        userId: booking[0].workerId,
        title: 'Payment Received',
        message: `💰 Payment Received: ₹${workerPay} received for "${eventTitle}". Transaction ID: ${transactionRef}.`,
        type: 'PAYMENT_RECEIVED',
        link: `/worker/earnings`,
      },
      {
        userId: data.organizerId,
        title: 'Payment Successful',
        message: `✅ Payment Successful: ₹${totalAmount} paid successfully via ${data.paymentMethod}.`,
        type: 'PAYMENT_SUCCESS',
        link: `/organizer/payments`,
      },
    ]);

    return {
      success: true,
      transactionRef,
      payment: paymentRecord,
    };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.processPaymentGateway(data);
    }
    console.error('Error processing payment:', err);
    throw new Error('Payment processing failed', { cause: err });
  }
}

// ---------------------------------------------
// Ratings & Reviews
// ---------------------------------------------
export async function submitReview(data: {
  bookingId: number;
  reviewerId: string;
  reviewerRole: 'organizer' | 'worker';
  revieweeId: string;
  overallRating: number;
  metric1: number;
  metric2: number;
  metric3: number;
  metric4: number;
  feedback: string;
}) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.submitReview(data);
  }
  try {
    const [newReview] = await db.insert(reviews).values({
      bookingId: data.bookingId,
      reviewerId: data.reviewerId,
      reviewerRole: data.reviewerRole,
      revieweeId: data.revieweeId,
      overallRating: data.overallRating,
      metric1: data.metric1,
      metric2: data.metric2,
      metric3: data.metric3,
      metric4: data.metric4,
      feedback: data.feedback,
    }).returning();

    // Recalculate average rating for reviewee
    const allUserReviews = await db.select().from(reviews).where(eq(reviews.revieweeId, data.revieweeId));
    const avg = allUserReviews.reduce((sum, r) => sum + Number(r.overallRating || 5), 0) / (allUserReviews.length || 1);
    const roundedAvg = Math.round(avg * 10) / 10;

    if (data.reviewerRole === 'organizer') {
      await db.update(workerProfiles).set({
        rating: roundedAvg,
        totalRatingsCount: allUserReviews.length,
      }).where(eq(workerProfiles.userId, data.revieweeId));
    } else {
      await db.update(organizerProfiles).set({
        rating: roundedAvg,
        totalRatingsCount: allUserReviews.length,
      }).where(eq(organizerProfiles.userId, data.revieweeId));
    }

    await db.insert(notifications).values({
      userId: data.revieweeId,
      title: 'New Review Received',
      message: `⭐ You received a ${data.overallRating}-star review: "${data.feedback.substring(0, 45)}..."`,
      type: 'REVIEW_RECEIVED',
      link: '/profile',
    });

    return newReview;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.submitReview(data);
    }
    console.error('Error submitting review:', err);
    throw new Error('Failed to submit review', { cause: err });
  }
}

export async function getUserReviews(userId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getUserReviews(userId);
  }
  try {
    const res = await db.select({
      review: reviews,
      reviewer: {
        uid: users.uid,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.reviewerId, users.uid))
    .where(eq(reviews.revieweeId, userId))
    .orderBy(desc(reviews.createdAt));

    return res;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getUserReviews(userId);
    }
    console.error('Error fetching reviews:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

// ---------------------------------------------
// Notifications
// ---------------------------------------------
export async function getUserNotifications(userId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getUserNotifications(userId);
  }
  try {
    return await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(30);
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
    }
    console.error('Error fetching notifications, falling back to memory store:', err);
    return memoryStore.getUserNotifications(userId);
  }
}

export async function markNotificationAsRead(id: number, userId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.markNotificationAsRead(id, userId);
  }
  try {
    await db.update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
    return { success: true };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.markNotificationAsRead(id, userId);
    }
    console.error('Error marking notification read:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function markAllNotificationsAsRead(userId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.markAllNotificationsAsRead(userId);
  }
  try {
    await db.update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
    return { success: true };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.markAllNotificationsAsRead(userId);
    }
    console.error('Error marking all notifications read:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

// ---------------------------------------------
// Admin Panel Queries
// ---------------------------------------------
export async function getAdminPlatformData() {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getAdminPlatformData();
  }
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allEventsList = await db.select().from(events).orderBy(desc(events.createdAt));
    const allBookingsList = await db.select().from(bookings).orderBy(desc(bookings.createdAt));
    const allPaymentsList = await db.select().from(payments).orderBy(desc(payments.paidAt));

    const totalTransactionVolume = allPaymentsList.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
    const platformFeeRevenue = allPaymentsList.reduce((sum, p) => sum + Number(p.platformFee || 0), 0);

    return {
      stats: {
        totalUsers: allUsers.length,
        organizersCount: allUsers.filter(u => u.role === 'organizer').length,
        workersCount: allUsers.filter(u => u.role === 'worker').length,
        totalEvents: allEventsList.length,
        totalBookings: allBookingsList.length,
        totalVolume: totalTransactionVolume,
        platformRevenue: platformFeeRevenue,
      },
      users: allUsers,
      events: allEventsList,
      bookings: allBookingsList,
      payments: allPaymentsList,
    };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getAdminPlatformData();
    }
    console.error('Error getting admin platform data:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

// ---------------------------------------------
// Direct Chat Messages (Organizer <-> Worker)
// ---------------------------------------------

export async function getUserConversations(userId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getUserConversations(userId);
  }
  try {
    const userMsgs = await db.select().from(messages)
      .where(or(eq(messages.senderId, userId), eq(messages.receiverId, userId)))
      .orderBy(desc(messages.createdAt));

    const partnersMap = new Map<string, { lastMessage: typeof userMsgs[0]; unreadCount: number }>();

    for (const msg of userMsgs) {
      const partnerId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      if (!partnersMap.has(partnerId)) {
        partnersMap.set(partnerId, {
          lastMessage: msg,
          unreadCount: (msg.receiverId === userId && !msg.isRead) ? 1 : 0,
        });
      } else {
        if (msg.receiverId === userId && !msg.isRead) {
          const item = partnersMap.get(partnerId)!;
          item.unreadCount += 1;
        }
      }
    }

    const partnerIds = Array.from(partnersMap.keys());
    if (partnerIds.length === 0) {
      const userBookings = await db.select().from(bookings).where(
        or(eq(bookings.organizerId, userId), eq(bookings.workerId, userId))
      );
      const bookingPartnerIds = Array.from(new Set(
        userBookings.map(b => b.organizerId === userId ? b.workerId : b.organizerId)
      ));

      if (bookingPartnerIds.length > 0) {
        const potentialPartners = await db.select({
          uid: users.uid,
          name: users.name,
          email: users.email,
          role: users.role,
          avatarUrl: users.avatarUrl,
        }).from(users).where(inArray(users.uid, bookingPartnerIds));

        return potentialPartners.map(p => ({
          partner: p,
          lastMessage: null,
          unreadCount: 0,
        }));
      }

      return [];
    }

    const partnerUsers = await db.select({
      uid: users.uid,
      name: users.name,
      email: users.email,
      role: users.role,
      avatarUrl: users.avatarUrl,
    }).from(users).where(inArray(users.uid, partnerIds));

    const result = partnerUsers.map(partner => {
      const data = partnersMap.get(partner.uid);
      return {
        partner,
        lastMessage: data?.lastMessage || null,
        unreadCount: data?.unreadCount || 0,
      };
    });

    result.sort((a, b) => {
      const timeA = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const timeB = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return timeB - timeA;
    });

    return result;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getUserConversations(userId);
    }
    console.error('Error getting user conversations:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function getConversationMessages(userId: string, otherUserId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getConversationMessages(userId, otherUserId);
  }
  try {
    await db.update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.receiverId, userId), eq(messages.senderId, otherUserId), eq(messages.isRead, false)));

    const msgs = await db.select({
      id: messages.id,
      senderId: messages.senderId,
      receiverId: messages.receiverId,
      message: messages.message,
      bookingId: messages.bookingId,
      eventId: messages.eventId,
      isRead: messages.isRead,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(
      or(
        and(eq(messages.senderId, userId), eq(messages.receiverId, otherUserId)),
        and(eq(messages.senderId, otherUserId), eq(messages.receiverId, userId))
      )
    )
    .orderBy(messages.createdAt);

    return msgs;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getConversationMessages(userId, otherUserId);
    }
    console.error('Error getting conversation messages:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function sendDirectMessage(senderId: string, receiverId: string, message: string, bookingId?: number, eventId?: number) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.sendDirectMessage(senderId, receiverId, message, bookingId, eventId);
  }
  try {
    if (!message || !message.trim()) {
      throw new Error('Message cannot be empty');
    }

    const inserted = await db.insert(messages).values({
      senderId,
      receiverId,
      message: message.trim(),
      bookingId: bookingId || null,
      eventId: eventId || null,
      isRead: false,
    }).returning();

    const sender = await db.select({ name: users.name }).from(users).where(eq(users.uid, senderId)).limit(1);
    const senderName = sender[0]?.name || 'Someone';

    await db.insert(notifications).values({
      userId: receiverId,
      title: `Message from ${senderName}`,
      message: `💬 "${message.length > 50 ? message.substring(0, 47) + '...' : message}"`,
      type: 'CHAT_MESSAGE',
      link: `/chat?user=${senderId}`,
    });

    return inserted[0];
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.sendDirectMessage(senderId, receiverId, message, bookingId, eventId);
    }
    console.error('Error sending direct message:', err);
    throw new Error('Failed to send message', { cause: err });
  }
}

export async function markMessagesAsRead(userId: string, otherUserId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.markMessagesAsRead(userId, otherUserId);
  }
  try {
    await db.update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.receiverId, userId), eq(messages.senderId, otherUserId)));
    return { success: true };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.markMessagesAsRead(userId, otherUserId);
    }
    console.error('Error marking messages read:', err);
    throw new Error('Database query failed', { cause: err });
  }
}

export async function deleteEvent(eventId: number, organizerId?: string, userRole?: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.deleteEvent(eventId, organizerId);
  }
  try {
    const existing = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    if (!existing[0]) {
      throw new Error('Event not found or already deleted');
    }

    if (organizerId && existing[0].organizerId && existing[0].organizerId !== organizerId && userRole !== 'organizer' && userRole !== 'admin') {
      throw new Error('You are not authorized to delete this event');
    }

    // Cascade delete associated records in child tables first
    const bList = await db.select({ id: bookings.id }).from(bookings).where(eq(bookings.eventId, eventId));
    for (const b of bList) {
      await db.delete(workerCheckins).where(eq(workerCheckins.bookingId, b.id));
      await db.delete(workCompletions).where(eq(workCompletions.bookingId, b.id));
    }
    await db.delete(eventApplications).where(eq(eventApplications.eventId, eventId));
    await db.delete(shortlistedWorkers).where(eq(shortlistedWorkers.eventId, eventId));
    await db.delete(bookings).where(eq(bookings.eventId, eventId));
    await db.delete(events).where(eq(events.id, eventId));

    return { success: true, message: `Event "${existing[0].title}" deleted successfully and removed from all worker profiles` };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.deleteEvent(eventId, organizerId);
    }
    console.error('Error deleting event:', err);
    throw new Error(err.message || 'Failed to delete event', { cause: err });
  }
}

export async function dismissWorkerBooking(bookingId: number, workerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.dismissWorkerBooking(bookingId, workerId);
  }
  try {
    await db.delete(workerCheckins).where(eq(workerCheckins.bookingId, bookingId));
    await db.delete(workCompletions).where(eq(workCompletions.bookingId, bookingId));
    await db.delete(bookings).where(and(eq(bookings.id, bookingId), eq(bookings.workerId, workerId)));
    return { success: true, message: 'Event shift removed from your worker profile' };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.dismissWorkerBooking(bookingId, workerId);
    }
    console.error('Error dismissing worker booking:', err);
    throw new Error(err.message || 'Failed to dismiss booking', { cause: err });
  }
}

export async function dismissWorkerApplication(applicationId: number, workerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.dismissWorkerApplication(applicationId, workerId);
  }
  try {
    await db.delete(eventApplications).where(and(eq(eventApplications.id, applicationId), eq(eventApplications.workerId, workerId)));
    return { success: true, message: 'Application removed from your worker profile' };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.dismissWorkerApplication(applicationId, workerId);
    }
    console.error('Error dismissing worker application:', err);
    throw new Error(err.message || 'Failed to dismiss application', { cause: err });
  }
}

export async function workerCleanupExpired(workerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.workerCleanupExpired(workerId);
  }
  try {
    const allBookings = await db.select({
      bookingId: bookings.id,
      eventId: bookings.eventId,
      event: events,
    })
    .from(bookings)
    .innerJoin(events, eq(bookings.eventId, events.id))
    .where(eq(bookings.workerId, workerId));

    let count = 0;
    for (const b of allBookings) {
      if (!b.event || isEventPastOrExpired(b.event)) {
        await db.delete(workerCheckins).where(eq(workerCheckins.bookingId, b.bookingId));
        await db.delete(bookings).where(eq(bookings.id, b.bookingId));
        count++;
      }
    }

    const allApps = await db.select({
      appId: eventApplications.id,
      event: events,
    })
    .from(eventApplications)
    .innerJoin(events, eq(eventApplications.eventId, events.id))
    .where(eq(eventApplications.workerId, workerId));

    for (const a of allApps) {
      if (!a.event || isEventPastOrExpired(a.event)) {
        await db.delete(eventApplications).where(eq(eventApplications.id, a.appId));
        count++;
      }
    }

    return { success: true, removedCount: count, message: `Cleaned up ${count} finished/expired events from your worker profile` };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.workerCleanupExpired(workerId);
    }
    console.error('Error cleaning up worker expired events:', err);
    throw new Error(err.message || 'Failed to cleanup expired events', { cause: err });
  }
}

export async function cleanupExpiredEvents(organizerId?: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.cleanupExpiredEvents(organizerId);
  }
  try {
    const allEvents = await db.select().from(events);
    let deletedCount = 0;
    for (const e of allEvents) {
      if (organizerId && e.organizerId !== organizerId) continue;
      if (isEventPastOrExpired(e)) {
        await deleteEvent(e.id, organizerId);
        deletedCount++;
      }
    }
    return { success: true, deletedCount, message: `Cleaned up ${deletedCount} expired events and removed them from all worker profiles` };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.cleanupExpiredEvents(organizerId);
    }
    console.error('Error cleaning up expired events:', err);
    throw new Error(err.message || 'Failed to cleanup expired events', { cause: err });
  }
}

export async function deleteChatMessage(messageId: number, userId?: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.deleteChatMessage(messageId, userId);
  }
  try {
    const existing = await db.select().from(messages).where(eq(messages.id, messageId)).limit(1);
    if (!existing[0]) {
      throw new Error('Message not found or already deleted');
    }

    if (userId && existing[0].senderId !== userId && existing[0].receiverId !== userId) {
      throw new Error('You are not authorized to delete this message');
    }

    await db.delete(messages).where(eq(messages.id, messageId));
    return { success: true, message: 'Message deleted successfully' };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.deleteChatMessage(messageId, userId);
    }
    console.error('Error deleting message:', err);
    throw new Error(err.message || 'Failed to delete message', { cause: err });
  }
}

export async function deleteConversation(userId: string, partnerId: string) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.deleteConversation(userId, partnerId);
  }
  try {
    await db.delete(messages).where(
      or(
        and(eq(messages.senderId, userId), eq(messages.receiverId, partnerId)),
        and(eq(messages.senderId, partnerId), eq(messages.receiverId, userId))
      )
    );
    return { success: true, message: 'Conversation deleted successfully' };
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.deleteConversation(userId, partnerId);
    }
    console.error('Error deleting conversation:', err);
    throw new Error(err.message || 'Failed to delete conversation', { cause: err });
  }
}

export async function submitPlatformFeedback(data: {
  userId?: string;
  userName?: string;
  userRole?: string;
  category: string;
  rating?: number;
  message: string;
  contactEmail?: string;
}) {
  if (!(await isPostgresAvailable())) {
    return memoryStore.submitPlatformFeedback(data);
  }
  try {
    const [inserted] = await db.insert(feedbacks).values({
      userId: data.userId,
      userName: data.userName || 'Anonymous User',
      userRole: data.userRole || 'visitor',
      category: data.category || 'General',
      rating: data.rating || 5,
      message: data.message,
      contactEmail: data.contactEmail,
    }).returning();

    return inserted;
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.submitPlatformFeedback(data);
    }
    console.error('Error submitting feedback, falling back to memoryStore:', err);
    return memoryStore.submitPlatformFeedback(data);
  }
}

export async function getPlatformFeedbacks() {
  if (!(await isPostgresAvailable())) {
    return memoryStore.getPlatformFeedbacks();
  }
  try {
    return await db.select().from(feedbacks).orderBy(desc(feedbacks.createdAt)).limit(50);
  } catch (err: any) {
    if (err?.code === 'ECONNREFUSED' || err?.message?.includes('ECONNREFUSED') || err?.message?.includes('connect')) {
      setPostgresUnavailable();
      return memoryStore.getPlatformFeedbacks();
    }
    console.error('Error fetching feedbacks, falling back to memoryStore:', err);
    return memoryStore.getPlatformFeedbacks();
  }
}
