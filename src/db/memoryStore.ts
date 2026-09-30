// src/db/memoryStore.ts
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function isEventPastOrExpired(event: { date?: string; endTime?: string; status?: string }): boolean {
  if (!event) return false;
  if (event.status === 'expired' || event.status === 'cancelled') return true;
  if (!event.date) return false;
  try {
    const dateStr = (event.date || '').trim();
    let hours = 23;
    let minutes = 59;
    if (event.endTime) {
      const timeStr = event.endTime.trim().toLowerCase();
      const isPM = timeStr.includes('pm');
      const isAM = timeStr.includes('am');
      const cleanTime = timeStr.replace(/[^0-9:]/g, '');
      const parts = cleanTime.split(':');
      if (parts.length >= 2) {
        let h = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        if (isPM && h < 12) h += 12;
        if (isAM && h === 12) h = 0;
        hours = h;
        minutes = m;
      }
    }
    const now = new Date();
    let eventDate: Date;
    if (dateStr.includes('-')) {
      const [year, month, day] = dateStr.split('-').map(Number);
      eventDate = new Date(year, month - 1, day, hours, minutes, 0);
    } else if (dateStr.includes('/')) {
      const [day, month, year] = dateStr.split('/').map(Number);
      eventDate = new Date(year, month - 1, day, hours, minutes, 0);
    } else {
      eventDate = new Date(`${dateStr} ${hours}:${minutes}:00`);
    }
    return !isNaN(eventDate.getTime()) && now.getTime() > eventDate.getTime();
  } catch {
    return false;
  }
}

// ----------------------------------------------------
// In-Memory Data Collections
// ----------------------------------------------------

export interface UserRecord {
  id: number;
  uid: string;
  email: string;
  passwordHash: string | null;
  role: 'organizer' | 'worker' | 'admin';
  name: string;
  phone: string;
  avatarUrl: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizerProfileRecord {
  id: number;
  userId: string;
  organizationName: string;
  contactEmail: string;
  contactPhone: string;
  location: string;
  city: string;
  bio: string;
  logoUrl: string;
  website: string;
  rating: number;
  totalRatingsCount: number;
  totalEventsCount: number;
  completedEventsCount: number;
  verificationStatus: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkerProfileRecord {
  id: number;
  userId: string;
  fullName: string;
  headline: string;
  location: string;
  city: string;
  skills: string;
  experienceYears: string;
  bio: string;
  profilePhoto: string;
  availability: string;
  expectedPayPerDay: number;
  rating: number;
  totalRatingsCount: number;
  completedEventsCount: number;
  verificationStatus: string;
  idProofType: string;
  idProofNumber: string;
  emergencyContact: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventRecord {
  id: number;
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
  hiredWorkersCount: number;
  requiredSkills: string;
  workerSalary: string;
  eventBudget: string;
  genderRequirement: string;
  additionalInstructions: string;
  imageUrl: string;
  isPublic: boolean;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApplicationRecord {
  id: number;
  eventId: number;
  workerId: string;
  organizerId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SHORTLISTED';
  note?: string;
  appliedAt: Date;
  updatedAt: Date;
}

export interface BookingRecord {
  id: number;
  bookingCode: string;
  eventId: number;
  organizerId: string;
  workerId: string;
  workDate: string;
  workTiming: string;
  paymentAmount: string;
  platformFee: string;
  totalAmount: string;
  bookingStatus: string;
  checkInStatus: string;
  workStatus: string;
  paymentStatus: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkerCheckinRecord {
  id: number;
  bookingId: number;
  workerId: string;
  organizerId: string;
  otpCodeHash: string;
  otpCodeDisplay: string;
  otpExpiresAt: Date;
  verifiedAt?: Date;
  checkinTime?: Date;
  checkoutTime?: Date;
  status: string;
  createdAt: Date;
}

export interface NotificationRecord {
  id: number;
  userId: string;
  title: string;
  message: string;
  type: string;
  link: string;
  isRead: boolean;
  createdAt: Date;
}

export interface ReviewRecord {
  id: number;
  bookingId: number;
  reviewerId: string;
  reviewerRole: string;
  revieweeId: string;
  overallRating: number;
  metric1: number;
  metric2: number;
  metric3: number;
  metric4: number;
  feedback: string;
  createdAt: Date;
}

export interface MessageRecord {
  id: number;
  senderId: string;
  receiverId: string;
  bookingId?: number;
  eventId?: number;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

export interface PaymentRecord {
  id: number;
  bookingId: number;
  organizerId: string;
  workerId: string;
  amount: string;
  platformFee: string;
  totalAmount: string;
  paymentMethod: string;
  transactionReference: string;
  paymentGateway?: string;
  isTestMode?: boolean;
  razorpayPaymentId?: string;
  razorpayOrderId?: string;
  status: string;
  paidAt: Date;
}

export interface ShortlistedRecord {
  id: number;
  organizerId: string;
  workerId: string;
  notes?: string;
  createdAt: Date;
}

export interface FeedbackRecord {
  id: number;
  userId?: string;
  userName?: string;
  userRole?: string;
  category: string;
  rating: number;
  message: string;
  contactEmail?: string;
  createdAt: Date;
}

// Global In-Memory Collections
const defaultHash = bcrypt.hashSync('password123', 10);

export const memoryUsers: UserRecord[] = [
  {
    id: 1,
    uid: 'org-apex-001',
    email: 'organizer@apexevents.com',
    passwordHash: defaultHash,
    role: 'organizer',
    name: 'Priya Sharma',
    phone: '+91 98260 12345',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    isVerified: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 2,
    uid: 'worker-rahul-001',
    email: 'worker@eventstaff.com',
    passwordHash: defaultHash,
    role: 'worker',
    name: 'Rahul Kumar',
    phone: '+91 91790 55432',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    isVerified: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 3,
    uid: 'worker-ananya-002',
    email: 'ananya@eventstaff.com',
    passwordHash: defaultHash,
    role: 'worker',
    name: 'Ananya Verma',
    phone: '+91 97550 44321',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80',
    isVerified: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 4,
    uid: 'worker-vikram-003',
    email: 'vikram@eventstaff.com',
    passwordHash: defaultHash,
    role: 'worker',
    name: 'Vikram Singh',
    phone: '+91 88180 99887',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    isVerified: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 5,
    uid: 'admin-sys-001',
    email: 'admin@eventstaff.com',
    passwordHash: defaultHash,
    role: 'admin',
    name: 'System Administrator',
    phone: '+91 90000 00000',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80',
    isVerified: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export const memoryOrganizerProfiles: OrganizerProfileRecord[] = [
  {
    id: 1,
    userId: 'org-apex-001',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export const memoryWorkerProfiles: WorkerProfileRecord[] = [
  {
    id: 1,
    userId: 'worker-rahul-001',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 2,
    userId: 'worker-ananya-002',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 3,
    userId: 'worker-vikram-003',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export const memoryEvents: EventRecord[] = [
  {
    id: 1,
    organizerId: 'org-apex-001',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 2,
    organizerId: 'org-apex-001',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 3,
    organizerId: 'org-apex-001',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export const memoryApplications: ApplicationRecord[] = [
  {
    id: 1,
    eventId: 1,
    workerId: 'worker-rahul-001',
    organizerId: 'org-apex-001',
    status: 'ACCEPTED',
    note: 'Looking forward to managing the entry gates and stage area!',
    appliedAt: new Date(),
    updatedAt: new Date(),
  },
];

const otpCode = '583214';
const otpHash = hashOtp(otpCode);

export const memoryBookings: BookingRecord[] = [
  {
    id: 1,
    bookingCode: 'BK-2026-8914',
    eventId: 1,
    organizerId: 'org-apex-001',
    workerId: 'worker-rahul-001',
    workDate: '2026-10-15',
    workTiming: '09:00 AM - 08:00 PM',
    paymentAmount: '800',
    platformFee: '40',
    totalAmount: '840',
    bookingStatus: 'CHECK_IN_PENDING',
    checkInStatus: 'PENDING',
    workStatus: 'NOT_STARTED',
    paymentStatus: 'PENDING',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export const memoryCheckins: WorkerCheckinRecord[] = [
  {
    id: 1,
    bookingId: 1,
    workerId: 'worker-rahul-001',
    organizerId: 'org-apex-001',
    otpCodeHash: otpHash,
    otpCodeDisplay: otpCode,
    otpExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    status: 'PENDING',
    createdAt: new Date(),
  },
];

export const memoryNotifications: NotificationRecord[] = [
  {
    id: 1,
    userId: 'worker-rahul-001',
    title: 'New Event Available',
    message: '"College Fest 2026" is looking for Event Staff. Location: Bhopal. Date: 15 October. Payment: ₹800/day',
    type: 'NEW_EVENT',
    link: '/events/1',
    isRead: false,
    createdAt: new Date(),
  },
  {
    id: 2,
    userId: 'worker-rahul-001',
    title: 'Application Accepted',
    message: 'You have been selected for College Fest 2026. Please check your booking and be ready with your Check-in OTP on event day.',
    type: 'APPLICATION_ACCEPTED',
    link: '/worker/bookings',
    isRead: false,
    createdAt: new Date(),
  },
  {
    id: 3,
    userId: 'org-apex-001',
    title: 'Worker Ready for Check-in',
    message: 'Rahul Kumar is confirmed for College Fest 2026. Verification OTP is ready in your Worker Check-in tab.',
    type: 'CHECKIN_OTP',
    link: '/organizer/checkin',
    isRead: false,
    createdAt: new Date(),
  },
];

export const memoryReviews: ReviewRecord[] = [];
export const memoryMessages: MessageRecord[] = [];
export const memoryPayments: PaymentRecord[] = [
  {
    id: 1,
    bookingId: 1,
    organizerId: 'org-apex-001',
    workerId: 'worker-rahul-001',
    amount: '800',
    platformFee: '40',
    totalAmount: '840',
    paymentMethod: 'UPI (success@razorpay)',
    transactionReference: 'pay_test_9X8bK2mQ1z09L',
    paymentGateway: 'Razorpay Test Sandbox',
    isTestMode: true,
    razorpayPaymentId: 'pay_test_9X8bK2mQ1z09L',
    razorpayOrderId: 'order_test_98LkJ2mQ90',
    status: 'PAID',
    paidAt: new Date(Date.now() - 18 * 60 * 60 * 1000), // 18 hrs ago
  },
  {
    id: 2,
    bookingId: 1,
    organizerId: 'org-apex-001',
    workerId: 'worker-ananya-002',
    amount: '1200',
    platformFee: '60',
    totalAmount: '1260',
    paymentMethod: 'Debit Card (Visa Test •••• 1111)',
    transactionReference: 'pay_test_41Jk991LaO3p',
    paymentGateway: 'Razorpay Test Sandbox',
    isTestMode: true,
    razorpayPaymentId: 'pay_test_41Jk991LaO3p',
    razorpayOrderId: 'order_test_51Mm82aK91',
    status: 'PAID',
    paidAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hrs ago
  }
];
export const memoryFeedbacks: FeedbackRecord[] = [];
export const memoryShortlisted: ShortlistedRecord[] = [
  {
    id: 1,
    organizerId: 'org-apex-001',
    workerId: 'worker-ananya-002',
    notes: 'Exceptional hospitality ratings for VIP delegate management.',
    createdAt: new Date(),
  },
];

// ----------------------------------------------------
// Memory Store Query Implementations
// ----------------------------------------------------

export const memoryStore = {
  findUserByEmail(email: string) {
    const clean = email.toLowerCase().trim();
    return memoryUsers.find(u => u.email.toLowerCase().trim() === clean) || null;
  },

  findUserByUid(uid: string) {
    return memoryUsers.find(u => u.uid === uid) || null;
  },

  createUserWithProfile(data: {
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
    const uid = data.uid || `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const passwordHash = data.password ? bcrypt.hashSync(data.password, 10) : null;
    const newUser: UserRecord = {
      id: memoryUsers.length + 1,
      uid,
      email: data.email.toLowerCase().trim(),
      passwordHash,
      role: data.role,
      name: data.name,
      phone: data.phone || '',
      avatarUrl: '',
      isVerified: true,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryUsers.push(newUser);

    if (data.role === 'organizer') {
      const orgProfile: OrganizerProfileRecord = {
        id: memoryOrganizerProfiles.length + 1,
        userId: uid,
        organizationName: data.organizationName || `${data.name}'s Events`,
        contactEmail: data.email,
        contactPhone: data.phone || '',
        location: '',
        city: data.city || 'Bhopal',
        bio: '',
        logoUrl: '',
        website: '',
        rating: 5.0,
        totalRatingsCount: 0,
        totalEventsCount: 0,
        completedEventsCount: 0,
        verificationStatus: 'verified',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      memoryOrganizerProfiles.push(orgProfile);
    } else {
      const wrkProfile: WorkerProfileRecord = {
        id: memoryWorkerProfiles.length + 1,
        userId: uid,
        fullName: data.name,
        headline: 'Event Staff Professional',
        location: '',
        city: data.city || 'Bhopal',
        skills: JSON.stringify(['Event Staff', 'Guest Assistance']),
        experienceYears: '1 year',
        bio: '',
        profilePhoto: '',
        availability: 'available',
        expectedPayPerDay: 800,
        rating: 5.0,
        totalRatingsCount: 0,
        completedEventsCount: 0,
        verificationStatus: 'verified',
        idProofType: 'Aadhaar Card',
        idProofNumber: data.aadhaarNumber || '',
        emergencyContact: '',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      memoryWorkerProfiles.push(wrkProfile);
    }

    return newUser;
  },

  getUserFullProfile(uid: string) {
    const user = memoryUsers.find(u => u.uid === uid);
    if (!user) return null;
    const organizerProfile = memoryOrganizerProfiles.find(o => o.userId === uid) || null;
    const workerProfile = memoryWorkerProfiles.find(w => w.userId === uid) || null;
    return {
      ...user,
      organizerProfile,
      workerProfile,
    };
  },

  updateUserProfile(uid: string, data: any) {
    const user = memoryUsers.find(u => u.uid === uid);
    if (!user) return null;

    if (data.name !== undefined) user.name = data.name;
    if (data.phone !== undefined) user.phone = data.phone;
    if (data.avatarUrl !== undefined) user.avatarUrl = data.avatarUrl;
    user.updatedAt = new Date();

    if (user.role === 'worker') {
      const wrk = memoryWorkerProfiles.find(w => w.userId === uid);
      if (wrk) {
        if (data.name !== undefined) wrk.fullName = data.name;
        if (data.headline !== undefined) wrk.headline = data.headline;
        if (data.location !== undefined) wrk.location = data.location;
        if (data.city !== undefined) wrk.city = data.city;
        if (data.bio !== undefined) wrk.bio = data.bio;
        if (data.skills !== undefined) wrk.skills = typeof data.skills === 'string' ? data.skills : JSON.stringify(data.skills);
        if (data.experienceYears !== undefined) wrk.experienceYears = data.experienceYears;
        if (data.expectedPayPerDay !== undefined) wrk.expectedPayPerDay = Number(data.expectedPayPerDay);
        if (data.availability !== undefined) wrk.availability = data.availability;
        wrk.updatedAt = new Date();
      }
    } else if (user.role === 'organizer') {
      const org = memoryOrganizerProfiles.find(o => o.userId === uid);
      if (org) {
        if (data.organizationName !== undefined) org.organizationName = data.organizationName;
        if (data.location !== undefined) org.location = data.location;
        if (data.city !== undefined) org.city = data.city;
        if (data.bio !== undefined) org.bio = data.bio;
        if (data.website !== undefined) org.website = data.website;
        org.updatedAt = new Date();
      }
    }

    return this.getUserFullProfile(uid);
  },

  autoCheckAndExpireEvents(autoDelete: boolean = true) {
    const expiredIds: number[] = [];
    for (const e of memoryEvents) {
      if (isEventPastOrExpired(e)) {
        if (e.status !== 'expired' && e.status !== 'completed' && e.status !== 'cancelled') {
          e.status = 'expired';
          e.updatedAt = new Date();
        }
        expiredIds.push(e.id);
      }
    }
    if (autoDelete && expiredIds.length > 0) {
      for (const id of expiredIds) {
        try {
          this.deleteEvent(id);
        } catch {}
      }
    }
    return { expiredCount: expiredIds.length, expiredIds };
  },

  cleanupExpiredEvents(organizerId?: string) {
    const toDelete: number[] = [];
    for (const e of memoryEvents) {
      if (organizerId && e.organizerId !== organizerId) continue;
      if (isEventPastOrExpired(e)) {
        toDelete.push(e.id);
      }
    }
    for (const id of toDelete) {
      try {
        this.deleteEvent(id, organizerId);
      } catch {}
    }
    return { success: true, deletedCount: toDelete.length, message: `Cleaned up ${toDelete.length} expired events and removed them from worker profiles` };
  },

  getPublicEvents(filters?: { search?: string; category?: string; city?: string }) {
    this.autoCheckAndExpireEvents();
    let list = memoryEvents.filter(e => e.isPublic && !isEventPastOrExpired(e));

    if (filters?.search) {
      const term = filters.search.toLowerCase().trim();
      list = list.filter(e =>
        (e.title || '').toLowerCase().includes(term) ||
        (e.description || '').toLowerCase().includes(term) ||
        (e.venue || '').toLowerCase().includes(term) ||
        (e.city || '').toLowerCase().includes(term)
      );
    }

    if (filters?.category && filters.category !== 'All') {
      list = list.filter(e => e.category === filters.category);
    }

    if (filters?.city && filters.city !== 'All') {
      const cityFilter = filters.city.toLowerCase().trim();
      list = list.filter(e => (e.city || '').toLowerCase().trim() === cityFilter);
    }

    return list.map(event => {
      const user = memoryUsers.find(u => u.uid === event.organizerId);
      const orgProfile = memoryOrganizerProfiles.find(o => o.userId === event.organizerId);
      return {
        event,
        organizer: user ? {
          uid: user.uid,
          name: user.name,
          email: user.email,
          avatarUrl: user.avatarUrl,
        } : { uid: event.organizerId, name: 'Organizer', email: '', avatarUrl: '' },
        organizerProfile: orgProfile || null,
      };
    });
  },

  getEventDetails(eventId: number) {
    const event = memoryEvents.find(e => e.id === Number(eventId));
    if (!event) return null;
    const user = memoryUsers.find(u => u.uid === event.organizerId);
    const orgProfile = memoryOrganizerProfiles.find(o => o.userId === event.organizerId);
    return {
      event,
      organizer: user ? {
        uid: user.uid,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
      } : { uid: event.organizerId, name: 'Organizer', email: '', avatarUrl: '', phone: '' },
      organizerProfile: orgProfile || null,
    };
  },

  createNewEvent(data: any) {
    const newId = memoryEvents.length + 1;
    const newEvent: EventRecord = {
      id: newId,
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
      hiredWorkersCount: 0,
      requiredSkills: JSON.stringify(data.requiredSkills || []),
      workerSalary: String(data.workerSalary || '800'),
      eventBudget: String(data.eventBudget || '5000'),
      genderRequirement: data.genderRequirement || 'Any',
      additionalInstructions: data.additionalInstructions || '',
      imageUrl: data.imageUrl || 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1000&auto=format&fit=crop&q=80',
      isPublic: data.isPublic !== undefined ? data.isPublic : true,
      status: 'upcoming',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryEvents.push(newEvent);

    // Notify workers
    memoryUsers.filter(u => u.role === 'worker').forEach(w => {
      memoryNotifications.push({
        id: memoryNotifications.length + 1,
        userId: w.uid,
        title: 'New Event Available',
        message: `"${newEvent.title}" is looking for Event Staff. Location: ${newEvent.city}. Date: ${newEvent.date}. Payment: ₹${newEvent.workerSalary}/day`,
        type: 'NEW_EVENT',
        link: `/events/${newEvent.id}`,
        isRead: false,
        createdAt: new Date(),
      });
    });

    return newEvent;
  },

  getOrganizerDashboardData(organizerId: string) {
    this.autoCheckAndExpireEvents();

    const myEvents = memoryEvents
      .filter(e => e.organizerId === organizerId)
      .map(e => ({
        ...e,
        isExpired: isEventPastOrExpired(e),
      }));

    const myBookings = memoryBookings
      .filter(b => b.organizerId === organizerId && memoryEvents.some(e => e.id === b.eventId))
      .map(b => {
        const worker = memoryUsers.find(u => u.uid === b.workerId);
        const workerProfile = memoryWorkerProfiles.find(w => w.userId === b.workerId);
        const event = memoryEvents.find(e => e.id === b.eventId);
        const checkin = memoryCheckins.find(c => c.bookingId === b.id);
        return {
          ...b,
          worker: worker ? {
            uid: worker.uid,
            name: worker.name,
            email: worker.email,
            avatarUrl: worker.avatarUrl,
            phone: worker.phone,
          } : { uid: b.workerId, name: 'Worker', email: '', avatarUrl: '', phone: '' },
          workerProfile: workerProfile || null,
          event: event || null,
          checkin: checkin || null,
        };
      });

    const pendingApps = memoryApplications
      .filter(a => a.organizerId === organizerId && a.status === 'PENDING' && memoryEvents.some(e => e.id === a.eventId))
      .map(a => {
        const worker = memoryUsers.find(u => u.uid === a.workerId);
        const workerProfile = memoryWorkerProfiles.find(w => w.userId === a.workerId);
        const event = memoryEvents.find(e => e.id === a.eventId);
        return {
          application: a,
          worker: worker ? {
            uid: worker.uid,
            name: worker.name,
            email: worker.email,
            avatarUrl: worker.avatarUrl,
            phone: worker.phone,
          } : { uid: a.workerId, name: 'Worker', email: '', avatarUrl: '', phone: '' },
          workerProfile: workerProfile || null,
          event: event || null,
        };
      });

    const myPayments = memoryPayments
      .filter(p => p.organizerId === organizerId || !organizerId)
      .map(p => {
        const worker = memoryUsers.find(u => u.uid === p.workerId);
        const booking = memoryBookings.find(b => b.id === p.bookingId);
        const event = booking ? memoryEvents.find(e => e.id === booking.eventId) : null;
        return {
          ...p,
          transactionRef: p.transactionReference,
          worker: worker ? {
            uid: worker.uid,
            name: worker.name,
            email: worker.email,
            avatarUrl: worker.avatarUrl,
            phone: worker.phone,
          } : { uid: p.workerId, name: 'Staff Worker', email: '', avatarUrl: '', phone: '' },
          event: event ? {
            id: event.id,
            title: event.title,
            venue: event.venue,
            city: event.city,
            date: event.date,
          } : { id: 0, title: 'Event Staffing Shift', venue: 'Main Venue', city: 'Bhopal', date: 'Shift Confirmed' },
        };
      });
    const totalPaid = myPayments.reduce((acc, p) => acc + Number(p.totalAmount || 0), 0);

    return {
      stats: {
        totalEvents: myEvents.length,
        activeEvents: myEvents.filter(e => (e.status === 'active' || e.status === 'upcoming') && !isEventPastOrExpired(e)).length,
        completedEvents: myEvents.filter(e => e.status === 'completed' || isEventPastOrExpired(e)).length,
        totalWorkersHired: myBookings.length,
        pendingApplications: pendingApps.length,
        totalPayments: totalPaid,
      },
      events: myEvents,
      bookings: myBookings,
      pendingApplications: pendingApps,
      payments: myPayments,
    };
  },

  getWorkerDashboardData(workerId: string) {
    this.autoCheckAndExpireEvents(true);

    const myApplications = memoryApplications
      .filter(a => a.workerId === workerId && memoryEvents.some(e => e.id === a.eventId && !isEventPastOrExpired(e)))
      .map(a => {
        const event = memoryEvents.find(e => e.id === a.eventId)!;
        const organizer = memoryUsers.find(u => u.uid === a.organizerId);
        const organizerProfile = memoryOrganizerProfiles.find(o => o.userId === a.organizerId);
        return {
          application: a,
          event,
          organizer: organizer ? {
            uid: organizer.uid,
            name: organizer.name,
            email: organizer.email,
            avatarUrl: organizer.avatarUrl,
          } : null,
          organizerProfile: organizerProfile || null,
        };
      });

    const myBookings = memoryBookings
      .filter(b => b.workerId === workerId && memoryEvents.some(e => e.id === b.eventId && !isEventPastOrExpired(e)))
      .map(b => {
        const event = memoryEvents.find(e => e.id === b.eventId)!;
        const organizer = memoryUsers.find(u => u.uid === b.organizerId);
        const organizerProfile = memoryOrganizerProfiles.find(o => o.userId === b.organizerId);
        const checkin = memoryCheckins.find(c => c.bookingId === b.id);
        return {
          ...b,
          event,
          organizer: organizer ? {
            uid: organizer.uid,
            name: organizer.name,
            email: organizer.email,
            avatarUrl: organizer.avatarUrl,
            phone: organizer.phone,
          } : null,
          organizerProfile: organizerProfile || null,
          checkin: checkin || null,
        };
      });

    const completedBookings = myBookings.filter(b => b.bookingStatus === 'COMPLETED');
    const totalEarnings = completedBookings.reduce((sum, b) => sum + Number(b.paymentAmount || 0), 0);

    return {
      stats: {
        totalEarnings,
        thisMonth: totalEarnings,
        pendingPayments: myBookings.filter(b => b.paymentStatus === 'PENDING').reduce((s, b) => s + Number(b.paymentAmount || 0), 0),
        completedPaymentsCount: completedBookings.length,
        activeBookingsCount: myBookings.filter(b => b.bookingStatus !== 'CANCELLED' && b.bookingStatus !== 'PAID').length,
        applicationsCount: myApplications.length,
      },
      applications: myApplications,
      bookings: myBookings,
      transactions: memoryPayments.filter(p => p.workerId === workerId),
    };
  },

  applyToEvent(eventId: number, workerId: string, note?: string) {
    const existing = memoryApplications.find(a => a.eventId === eventId && a.workerId === workerId);
    if (existing) {
      return { success: false, message: 'You have already applied for this event' };
    }

    const event = memoryEvents.find(e => e.id === eventId);
    if (!event) throw new Error('Event not found');

    const app: ApplicationRecord = {
      id: memoryApplications.length + 1,
      eventId,
      workerId,
      organizerId: event.organizerId,
      status: 'PENDING',
      note: note || 'I am ready to work for this event.',
      appliedAt: new Date(),
      updatedAt: new Date(),
    };
    memoryApplications.push(app);

    // Notify organizer
    const worker = memoryUsers.find(u => u.uid === workerId);
    memoryNotifications.push({
      id: memoryNotifications.length + 1,
      userId: event.organizerId,
      title: 'Worker Application Received',
      message: `🔔 ${worker?.name || 'A candidate'} has applied for your event "${event.title}".`,
      type: 'APPLICATION_RECEIVED',
      link: '/organizer/applications',
      isRead: false,
      createdAt: new Date(),
    });

    return { success: true, application: app };
  },

  handleApplicationDecision(applicationId: number, organizerId: string, action: 'ACCEPT' | 'REJECT') {
    const app = memoryApplications.find(a => a.id === applicationId && a.organizerId === organizerId);
    if (!app) throw new Error('Application not found');

    const event = memoryEvents.find(e => e.id === app.eventId);
    const eventTitle = event?.title || 'Event';

    if (action === 'REJECT') {
      app.status = 'REJECTED';
      app.updatedAt = new Date();

      memoryNotifications.push({
        id: memoryNotifications.length + 1,
        userId: app.workerId,
        title: 'Application Rejected',
        message: `❌ Application Rejected: Your application for ${eventTitle} was not selected.`,
        type: 'APPLICATION_REJECTED',
        link: '/worker/applications',
        isRead: false,
        createdAt: new Date(),
      });

      return { success: true, status: 'REJECTED' };
    }

    app.status = 'ACCEPTED';
    app.updatedAt = new Date();

    if (event) {
      event.hiredWorkersCount = (event.hiredWorkersCount || 0) + 1;
      const bookingCode = `BK-${Date.now().toString().slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`;
      const salary = Number(event.workerSalary || 800);
      const fee = Math.round(salary * 0.05);

      const booking: BookingRecord = {
        id: memoryBookings.length + 1,
        bookingCode,
        eventId: event.id,
        organizerId,
        workerId: app.workerId,
        workDate: event.date,
        workTiming: `${event.startTime} - ${event.endTime}`,
        paymentAmount: String(salary),
        platformFee: String(fee),
        totalAmount: String(salary + fee),
        bookingStatus: 'CHECK_IN_PENDING',
        checkInStatus: 'PENDING',
        workStatus: 'NOT_STARTED',
        paymentStatus: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      memoryBookings.push(booking);

      const otp = generateOtp();
      memoryCheckins.push({
        id: memoryCheckins.length + 1,
        bookingId: booking.id,
        workerId: app.workerId,
        organizerId,
        otpCodeHash: hashOtp(otp),
        otpCodeDisplay: otp,
        otpExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        status: 'PENDING',
        createdAt: new Date(),
      });

      memoryNotifications.push({
        id: memoryNotifications.length + 1,
        userId: app.workerId,
        title: 'Application Accepted! 🎉',
        message: `Congratulations! You were accepted for "${event.title}". Check-in OTP generated.`,
        type: 'APPLICATION_ACCEPTED',
        link: '/worker/bookings',
        isRead: false,
        createdAt: new Date(),
      });
    }

    return { success: true, status: 'ACCEPTED' };
  },

  toggleShortlistWorker(organizerId: string, workerId: string, notes?: string) {
    const idx = memoryShortlisted.findIndex(s => s.organizerId === organizerId && s.workerId === workerId);
    if (idx >= 0) {
      memoryShortlisted.splice(idx, 1);
      return { shortlisted: false };
    } else {
      memoryShortlisted.push({
        id: memoryShortlisted.length + 1,
        organizerId,
        workerId,
        notes: notes || '',
        createdAt: new Date(),
      });
      return { shortlisted: true };
    }
  },

  getShortlistedWorkersForOrganizer(organizerId: string) {
    return memoryShortlisted
      .filter(s => s.organizerId === organizerId)
      .map(s => {
        const worker = memoryUsers.find(u => u.uid === s.workerId);
        const profile = memoryWorkerProfiles.find(w => w.userId === s.workerId);
        return {
          shortlist: s,
          worker: worker ? {
            uid: worker.uid,
            name: worker.name,
            email: worker.email,
            avatarUrl: worker.avatarUrl,
            phone: worker.phone,
          } : null,
          workerProfile: profile || null,
        };
      });
  },

  searchWorkers(filters?: { search?: string; skill?: string; city?: string; minRating?: number; availability?: string; maxRate?: number }) {
    let list = memoryUsers.filter(u => u.role === 'worker');

    return list.map(user => {
      const profile = memoryWorkerProfiles.find(w => w.userId === user.uid);
      return {
        user: {
          uid: user.uid,
          name: user.name,
          email: user.email,
          avatarUrl: user.avatarUrl,
          phone: user.phone,
        },
        profile: profile || null,
      };
    }).filter(item => {
      if (!item.profile) return true;
      if (filters?.city && filters.city !== 'All') {
        if ((item.profile.city || '').toLowerCase() !== filters.city.toLowerCase()) return false;
      }
      if (filters?.maxRate && item.profile.expectedPayPerDay > Number(filters.maxRate)) {
        return false;
      }
      if (filters?.minRating && (item.profile.rating || 0) < Number(filters.minRating)) {
        return false;
      }
      if (filters?.availability && filters.availability !== 'all') {
        if (item.profile.availability !== filters.availability) return false;
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        const inName = (item.user.name || '').toLowerCase().includes(q);
        const inHeadline = (item.profile.headline || '').toLowerCase().includes(q);
        const inSkills = (item.profile.skills || '').toLowerCase().includes(q);
        if (!inName && !inHeadline && !inSkills) return false;
      }
      if (filters?.skill) {
        const sk = filters.skill.toLowerCase();
        const inSkills = (item.profile.skills || '').toLowerCase().includes(sk);
        if (!inSkills) return false;
      }
      return true;
    });
  },

  verifyWorkerOtp(bookingId: number, enteredOtp: string, workerId?: string) {
    const booking = memoryBookings.find(b => b.id === Number(bookingId) && (!workerId || b.workerId === workerId));
    if (!booking) throw new Error('Booking not found');

    const checkin = memoryCheckins.find(c => c.bookingId === booking.id);
    if (!checkin) throw new Error('No check-in record found for this booking');

    if (checkin.status === 'VERIFIED') {
      return { success: true, message: 'Worker is already verified and checked in' };
    }

    const hashedInput = hashOtp(enteredOtp.trim());
    if (hashedInput !== checkin.otpCodeHash && enteredOtp.trim() !== checkin.otpCodeDisplay) {
      throw new Error('Invalid OTP code. Please enter the correct 6-digit code.');
    }

    checkin.status = 'VERIFIED';
    checkin.verifiedAt = new Date();
    checkin.checkinTime = new Date();

    booking.checkInStatus = 'CHECKED_IN';
    booking.workStatus = 'IN_PROGRESS';
    booking.bookingStatus = 'IN_PROGRESS';
    booking.updatedAt = new Date();

    // Notify worker
    memoryNotifications.push({
      id: memoryNotifications.length + 1,
      userId: booking.workerId,
      title: 'Check-in Verified! ✅',
      message: 'Your check-in has been successfully validated. Have a productive shift!',
      type: 'CHECKIN_OTP',
      link: '/worker/bookings',
      isRead: false,
      createdAt: new Date(),
    });

    return { success: true, message: 'Worker check-in verified successfully!' };
  },

  regenerateBookingOtp(bookingId: number, organizerId: string) {
    const booking = memoryBookings.find(b => b.id === Number(bookingId) && b.organizerId === organizerId);
    if (!booking) throw new Error('Booking not found');

    let checkin = memoryCheckins.find(c => c.bookingId === booking.id);
    const newOtp = generateOtp();

    if (checkin) {
      checkin.otpCodeDisplay = newOtp;
      checkin.otpCodeHash = hashOtp(newOtp);
      checkin.otpExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      checkin.status = 'PENDING';
    } else {
      checkin = {
        id: memoryCheckins.length + 1,
        bookingId: booking.id,
        workerId: booking.workerId,
        organizerId: booking.organizerId,
        otpCodeHash: hashOtp(newOtp),
        otpCodeDisplay: newOtp,
        otpExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        status: 'PENDING',
        createdAt: new Date(),
      };
      memoryCheckins.push(checkin);
    }

    return { otp: newOtp, message: 'New OTP generated successfully' };
  },

  confirmWorkCompleted(bookingId: number, organizerId: string, hoursWorked?: number, notes?: string) {
    const booking = memoryBookings.find(b => b.id === Number(bookingId) && b.organizerId === organizerId);
    if (!booking) throw new Error('Booking not found');

    booking.workStatus = 'COMPLETED';
    booking.bookingStatus = 'WORK_COMPLETED';
    booking.updatedAt = new Date();

    memoryNotifications.push({
      id: memoryNotifications.length + 1,
      userId: booking.workerId,
      title: 'Shift Completed! 🎉',
      message: 'The organizer has marked your shift as completed. Payment is ready for release.',
      type: 'PAYMENT_RECEIVED',
      link: '/worker/bookings',
      isRead: false,
      createdAt: new Date(),
    });

    return { success: true, message: 'Work completion confirmed' };
  },

  workerCheckoutShift(bookingId: number, workerId: string, hoursWorked?: number, notes?: string) {
    const booking = memoryBookings.find(b => b.id === Number(bookingId) && b.workerId === workerId);
    if (!booking) throw new Error('Booking not found');

    const checkin = memoryCheckins.find(c => c.bookingId === booking.id);
    if (checkin) {
      checkin.checkoutTime = new Date();
    }
    booking.workStatus = 'COMPLETED';
    booking.bookingStatus = 'WORK_COMPLETED';
    booking.updatedAt = new Date();

    return { success: true, message: 'Checked out successfully' };
  },

  processPaymentGateway(data: {
    bookingId: number;
    organizerId: string;
    paymentMethod?: string;
    isTestMode?: boolean;
    razorpayPaymentId?: string;
    razorpayOrderId?: string;
  }) {
    const booking = memoryBookings.find(b => b.id === Number(data.bookingId) && b.organizerId === data.organizerId);
    if (!booking) throw new Error('Booking not found');

    const amountNum = Number(booking.paymentAmount || 800);
    const platformFee = Math.round(amountNum * 0.05);
    const totalAmount = amountNum + platformFee;
    const isTest = data.isTestMode !== false;
    const rzpId = data.razorpayPaymentId || `pay_test_${Math.random().toString(36).substring(2, 10)}${Date.now().toString().slice(-4)}`;
    const rzpOrderId = data.razorpayOrderId || `order_test_${Math.random().toString(36).substring(2, 10)}`;

    const payment: PaymentRecord = {
      id: memoryPayments.length + 1,
      bookingId: booking.id,
      organizerId: data.organizerId,
      workerId: booking.workerId,
      amount: String(amountNum),
      platformFee: String(platformFee),
      totalAmount: String(totalAmount),
      paymentMethod: data.paymentMethod || 'UPI',
      transactionReference: rzpId,
      paymentGateway: isTest ? 'Razorpay Test Sandbox' : 'Standard Escrow Settlement',
      isTestMode: isTest,
      razorpayPaymentId: isTest ? rzpId : undefined,
      razorpayOrderId: isTest ? rzpOrderId : undefined,
      status: 'PAID',
      paidAt: new Date(),
    };
    memoryPayments.unshift(payment);

    booking.paymentStatus = 'PAID';
    booking.bookingStatus = 'COMPLETED';
    booking.updatedAt = new Date();

    memoryNotifications.push({
      id: memoryNotifications.length + 1,
      userId: booking.workerId,
      title: 'Payment Credited! 💰',
      message: `₹${amountNum} has been paid for your shift!`,
      type: 'PAYMENT_RECEIVED',
      link: '/worker/bookings',
      isRead: false,
      createdAt: new Date(),
    });

    return { success: true, payment, transactionRef: rzpId };
  },

  submitReview(data: {
    bookingId: number;
    reviewerId: string;
    reviewerRole: string;
    revieweeId: string;
    overallRating: number;
    metric1?: number;
    metric2?: number;
    metric3?: number;
    metric4?: number;
    feedback: string;
  }) {
    const review: ReviewRecord = {
      id: memoryReviews.length + 1,
      bookingId: data.bookingId,
      reviewerId: data.reviewerId,
      reviewerRole: data.reviewerRole,
      revieweeId: data.revieweeId,
      overallRating: data.overallRating,
      metric1: data.metric1 || 5,
      metric2: data.metric2 || 5,
      metric3: data.metric3 || 5,
      metric4: data.metric4 || 5,
      feedback: data.feedback,
      createdAt: new Date(),
    };
    memoryReviews.push(review);
    return review;
  },

  getUserReviews(userId: string) {
    return memoryReviews
      .filter(r => r.revieweeId === userId)
      .map(r => {
        const reviewer = memoryUsers.find(u => u.uid === r.reviewerId);
        return {
          review: r,
          reviewer: reviewer ? {
            uid: reviewer.uid,
            name: reviewer.name,
            avatarUrl: reviewer.avatarUrl,
          } : null,
        };
      });
  },

  getUserNotifications(userId: string) {
    return memoryNotifications
      .filter(n => n.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 30);
  },

  markNotificationAsRead(notificationId: number, userId: string) {
    const notif = memoryNotifications.find(n => n.id === Number(notificationId) && n.userId === userId);
    if (notif) notif.isRead = true;
    return { success: true };
  },

  markAllNotificationsAsRead(userId: string) {
    memoryNotifications.filter(n => n.userId === userId).forEach(n => { n.isRead = true; });
    return { success: true };
  },

  getAdminPlatformData() {
    return {
      stats: {
        totalUsers: memoryUsers.length,
        totalOrganizers: memoryUsers.filter(u => u.role === 'organizer').length,
        totalWorkers: memoryUsers.filter(u => u.role === 'worker').length,
        totalEvents: memoryEvents.length,
        totalBookings: memoryBookings.length,
        totalVolume: memoryPayments.reduce((s, p) => s + Number(p.amount || 0), 0),
      },
      users: memoryUsers.map(u => ({
        uid: u.uid,
        name: u.name,
        email: u.email,
        role: u.role,
        isVerified: u.isVerified,
        createdAt: u.createdAt,
      })),
      events: memoryEvents,
      recentBookings: memoryBookings.slice(-10),
    };
  },

  getUserConversations(userId: string) {
    const userMsgs = memoryMessages.filter(m => m.senderId === userId || m.receiverId === userId);
    const counterpartIds = Array.from(new Set(userMsgs.map(m => m.senderId === userId ? m.receiverId : m.senderId)));

    if (counterpartIds.length === 0) {
      const userBookings = memoryBookings.filter(b => b.organizerId === userId || b.workerId === userId);
      const bookingPartnerIds = Array.from(new Set(
        userBookings.map(b => b.organizerId === userId ? b.workerId : b.organizerId)
      ));
      return bookingPartnerIds.map(pId => {
        const u = memoryUsers.find(x => x.uid === pId);
        return {
          partner: u ? { uid: u.uid, name: u.name, email: u.email, role: u.role, avatarUrl: u.avatarUrl } : { uid: pId, name: 'User', email: '', avatarUrl: '' },
          lastMessage: null,
          unreadCount: 0,
        };
      });
    }

    return counterpartIds.map(otherId => {
      const otherUser = memoryUsers.find(u => u.uid === otherId);
      const lastMsg = userMsgs.filter(m => m.senderId === otherId || m.receiverId === otherId).slice(-1)[0];
      const unreadCount = userMsgs.filter(m => m.senderId === otherId && m.receiverId === userId && !m.isRead).length;
      return {
        partner: otherUser ? {
          uid: otherUser.uid,
          name: otherUser.name,
          email: otherUser.email,
          role: otherUser.role,
          avatarUrl: otherUser.avatarUrl,
        } : { uid: otherId, name: 'User', email: '', avatarUrl: '' },
        lastMessage: lastMsg || null,
        unreadCount,
      };
    });
  },

  getConversationMessages(userId: string, otherUserId: string, bookingId?: number) {
    return memoryMessages
      .filter(m =>
        ((m.senderId === userId && m.receiverId === otherUserId) ||
         (m.senderId === otherUserId && m.receiverId === userId)) &&
        (!bookingId || m.bookingId === bookingId)
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  },

  sendDirectMessage(senderId: string, receiverId: string, message: string, bookingId?: number, eventId?: number) {
    const msg: MessageRecord = {
      id: memoryMessages.length + 1,
      senderId,
      receiverId,
      message,
      bookingId,
      eventId,
      isRead: false,
      createdAt: new Date(),
    };
    memoryMessages.push(msg);
    return msg;
  },

  markMessagesAsRead(userId: string, otherUserId: string) {
    memoryMessages
      .filter(m => m.senderId === otherUserId && m.receiverId === userId)
      .forEach(m => { m.isRead = true; });
    return { success: true };
  },

  deleteEvent(eventId: number, organizerId?: string) {
    const numId = Number(eventId);
    const idx = memoryEvents.findIndex(e => e.id === numId);
    if (idx === -1) {
      throw new Error('Event not found or already deleted');
    }
    const [deleted] = memoryEvents.splice(idx, 1);
    // Cascade remove associated applications so worker profile/dashboard doesn't show it
    for (let i = memoryApplications.length - 1; i >= 0; i--) {
      if (memoryApplications[i].eventId === numId) {
        memoryApplications.splice(i, 1);
      }
    }
    // Cascade remove associated bookings and checkins so worker profile/dashboard doesn't show it
    for (let i = memoryBookings.length - 1; i >= 0; i--) {
      if (memoryBookings[i].eventId === numId) {
        const bId = memoryBookings[i].id;
        for (let c = memoryCheckins.length - 1; c >= 0; c--) {
          if (memoryCheckins[c].bookingId === bId) {
            memoryCheckins.splice(c, 1);
          }
        }
        memoryBookings.splice(i, 1);
      }
    }
    // Cascade remove associated shortlisted workers
    for (let i = memoryShortlistedWorkers.length - 1; i >= 0; i--) {
      if ((memoryShortlistedWorkers[i] as any).eventId === numId) {
        memoryShortlistedWorkers.splice(i, 1);
      }
    }
    return { success: true, message: `Event "${deleted.title}" deleted and removed from all worker profiles` };
  },

  dismissWorkerBooking(bookingId: number, workerId: string) {
    const numId = Number(bookingId);
    const idx = memoryBookings.findIndex(b => b.id === numId && b.workerId === workerId);
    if (idx !== -1) {
      memoryBookings.splice(idx, 1);
      for (let c = memoryCheckins.length - 1; c >= 0; c--) {
        if (memoryCheckins[c].bookingId === numId) {
          memoryCheckins.splice(c, 1);
        }
      }
      return { success: true, message: 'Event shift removed from your worker profile' };
    }
    return { success: false, message: 'Booking not found or already removed' };
  },

  dismissWorkerApplication(applicationId: number, workerId: string) {
    const numId = Number(applicationId);
    const idx = memoryApplications.findIndex(a => a.id === numId && a.workerId === workerId);
    if (idx !== -1) {
      memoryApplications.splice(idx, 1);
      return { success: true, message: 'Application removed from your worker profile' };
    }
    return { success: false, message: 'Application not found or already removed' };
  },

  workerCleanupExpired(workerId: string) {
    this.autoCheckAndExpireEvents(true);
    let removedBookings = 0;
    let removedApps = 0;

    for (let i = memoryBookings.length - 1; i >= 0; i--) {
      const b = memoryBookings[i];
      if (b.workerId === workerId) {
        const ev = memoryEvents.find(e => e.id === b.eventId);
        if (!ev || isEventPastOrExpired(ev)) {
          memoryBookings.splice(i, 1);
          removedBookings++;
        }
      }
    }

    for (let i = memoryApplications.length - 1; i >= 0; i--) {
      const a = memoryApplications[i];
      if (a.workerId === workerId) {
        const ev = memoryEvents.find(e => e.id === a.eventId);
        if (!ev || isEventPastOrExpired(ev)) {
          memoryApplications.splice(i, 1);
          removedApps++;
        }
      }
    }

    return {
      success: true,
      removedCount: removedBookings + removedApps,
      message: `Cleaned up ${removedBookings + removedApps} finished/expired events from your worker profile`,
    };
  },

  deleteChatMessage(messageId: number, userId?: string) {
    const numId = Number(messageId);
    const idx = memoryMessages.findIndex(m => m.id === numId);
    if (idx === -1) {
      throw new Error('Message not found or already deleted');
    }
    const msg = memoryMessages[idx];
    if (userId && msg.senderId !== userId && msg.receiverId !== userId) {
      throw new Error('You are not authorized to delete this message');
    }
    memoryMessages.splice(idx, 1);
    return { success: true, message: 'Message deleted successfully' };
  },

  deleteConversation(userId: string, partnerId: string) {
    let count = 0;
    for (let i = memoryMessages.length - 1; i >= 0; i--) {
      const m = memoryMessages[i];
      if ((m.senderId === userId && m.receiverId === partnerId) ||
          (m.senderId === partnerId && m.receiverId === userId)) {
        memoryMessages.splice(i, 1);
        count++;
      }
    }
    return { success: true, deletedCount: count, message: 'Conversation deleted successfully' };
  },

  submitPlatformFeedback(data: {
    userId?: string;
    userName?: string;
    userRole?: string;
    category: string;
    rating?: number;
    message: string;
    contactEmail?: string;
  }) {
    const item: FeedbackRecord = {
      id: memoryFeedbacks.length + 1,
      userId: data.userId,
      userName: data.userName || 'Anonymous User',
      userRole: data.userRole || 'visitor',
      category: data.category || 'General',
      rating: data.rating || 5,
      message: data.message,
      contactEmail: data.contactEmail,
      createdAt: new Date(),
    };
    memoryFeedbacks.push(item);
    return item;
  },

  getPlatformFeedbacks() {
    return memoryFeedbacks.slice(-50).reverse();
  },
};
