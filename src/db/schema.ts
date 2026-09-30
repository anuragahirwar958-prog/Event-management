import { relations } from 'drizzle-orm';
import { boolean, integer, numeric, pgTable, real, serial, text, timestamp } from 'drizzle-orm/pg-core';

// 1. Users Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID or generated UID
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('worker'), // 'organizer' | 'worker' | 'admin'
  name: text('name').notNull(),
  phone: text('phone'),
  avatarUrl: text('avatar_url'),
  isVerified: boolean('is_verified').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 2. Organizer Profiles
export const organizerProfiles = pgTable('organizer_profiles', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.uid, { onDelete: 'cascade' }).unique(),
  organizationName: text('organization_name').notNull(),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  location: text('location'),
  city: text('city'),
  bio: text('bio'),
  logoUrl: text('logo_url'),
  website: text('website'),
  rating: real('rating').default(5.0),
  totalRatingsCount: integer('total_ratings_count').default(0),
  totalEventsCount: integer('total_events_count').default(0),
  completedEventsCount: integer('completed_events_count').default(0),
  verificationStatus: text('verification_status').default('verified'), // 'pending' | 'verified' | 'rejected'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 3. Worker Profiles
export const workerProfiles = pgTable('worker_profiles', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.uid, { onDelete: 'cascade' }).unique(),
  fullName: text('full_name').notNull(),
  headline: text('headline'),
  location: text('location'),
  city: text('city').notNull().default('Bhopal'),
  skills: text('skills').default('[]'), // JSON array string
  experienceYears: text('experience_years').default('2+ years'),
  bio: text('bio'),
  profilePhoto: text('profile_photo'),
  availability: text('availability').default('available'), // 'available' | 'busy' | 'unavailable'
  expectedPayPerDay: integer('expected_pay_per_day').default(800),
  rating: real('rating').default(4.9),
  totalRatingsCount: integer('total_ratings_count').default(0),
  completedEventsCount: integer('completed_events_count').default(0),
  verificationStatus: text('verification_status').default('verified'), // 'pending' | 'verified' | 'rejected'
  idProofType: text('id_proof_type').default('Aadhaar / National ID'),
  idProofNumber: text('id_proof_number'),
  emergencyContact: text('emergency_contact'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 4. Events
export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  organizerId: text('organizer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull().default('General Event'),
  date: text('date').notNull(), // YYYY-MM-DD
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  venue: text('venue').notNull(),
  fullAddress: text('full_address').notNull(),
  city: text('city').notNull().default('Bhopal'),
  requiredWorkersCount: integer('required_workers_count').notNull().default(5),
  hiredWorkersCount: integer('hired_workers_count').notNull().default(0),
  requiredSkills: text('required_skills').default('[]'), // JSON array string
  workerSalary: numeric('worker_salary').notNull().default('800'),
  eventBudget: numeric('event_budget').default('5000'),
  genderRequirement: text('gender_requirement').default('Any'), // 'Any' | 'Male' | 'Female'
  additionalInstructions: text('additional_instructions'),
  imageUrl: text('image_url'),
  isPublic: boolean('is_public').notNull().default(true),
  status: text('status').notNull().default('upcoming'), // 'upcoming' | 'active' | 'completed' | 'cancelled'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 5. Event Applications
export const eventApplications = pgTable('event_applications', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  workerId: text('worker_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  organizerId: text('organizer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SHORTLISTED'
  note: text('note'),
  appliedAt: timestamp('applied_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 6. Shortlisted Workers
export const shortlistedWorkers = pgTable('shortlisted_workers', {
  id: serial('id').primaryKey(),
  organizerId: text('organizer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  workerId: text('worker_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Bookings
export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  bookingCode: text('booking_code').notNull().unique(),
  eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  organizerId: text('organizer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  workerId: text('worker_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  workDate: text('work_date').notNull(),
  workTiming: text('work_timing').notNull(),
  paymentAmount: numeric('payment_amount').notNull().default('800'),
  platformFee: numeric('platform_fee').notNull().default('40'),
  totalAmount: numeric('total_amount').notNull().default('840'),
  bookingStatus: text('booking_status').notNull().default('ACCEPTED'), 
  // 'ACCEPTED' | 'CHECK_IN_PENDING' | 'VERIFIED' | 'WORKING' | 'COMPLETED' | 'PAYMENT_PENDING' | 'PAID' | 'CANCELLED'
  checkInStatus: text('check_in_status').notNull().default('PENDING'), // 'PENDING' | 'VERIFIED'
  workStatus: text('work_status').notNull().default('NOT_STARTED'), // 'NOT_STARTED' | 'WORKING' | 'COMPLETED'
  paymentStatus: text('payment_status').notNull().default('PENDING'), // 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REFUNDED'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 8. Worker Checkins (OTP Verification)
export const workerCheckins = pgTable('worker_checkins', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  workerId: text('worker_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  organizerId: text('organizer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  otpCodeHash: text('otp_code_hash').notNull(),
  otpCodeDisplay: text('otp_code_display').notNull(), // displayed in organizer's verification panel
  otpExpiresAt: timestamp('otp_expires_at').notNull(),
  verifiedAt: timestamp('verified_at'),
  checkinNotes: text('checkin_notes'),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'VERIFIED' | 'EXPIRED'
  createdAt: timestamp('created_at').defaultNow(),
});

// 9. Work Completions
export const workCompletions = pgTable('work_completions', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  workerId: text('worker_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  organizerId: text('organizer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  completionNotes: text('completion_notes'),
  hoursWorked: numeric('hours_worked').default('8'),
  confirmedByOrganizer: boolean('confirmed_by_organizer').notNull().default(true),
  completedAt: timestamp('completed_at').defaultNow(),
});

// 10. Payments
export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  organizerId: text('organizer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  workerId: text('worker_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  workerAmount: numeric('worker_amount').notNull().default('800'),
  platformFee: numeric('platform_fee').notNull().default('40'),
  totalAmount: numeric('total_amount').notNull().default('840'),
  paymentMethod: text('payment_method').notNull().default('UPI'), // 'UPI' | 'Debit Card' | 'Credit Card' | 'Net Banking'
  transactionRef: text('transaction_ref').notNull(),
  paymentGateway: text('payment_gateway').default('Razorpay/Cashfree Simulator'),
  status: text('status').notNull().default('PAID'), // 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REFUNDED'
  paidAt: timestamp('paid_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 11. Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('SYSTEM'),
  link: text('link'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// 12. Reviews
export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  reviewerId: text('reviewer_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  reviewerRole: text('reviewer_role').notNull(), // 'organizer' | 'worker'
  revieweeId: text('reviewee_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  overallRating: real('overall_rating').notNull().default(5.0),
  metric1: real('metric1').default(5.0), // Professionalism
  metric2: real('metric2').default(5.0), // Punctuality / Communication
  metric3: real('metric3').default(5.0), // Work Quality / Work Environment
  metric4: real('metric4').default(5.0), // Communication / Payment Experience
  feedback: text('feedback').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 13. Transactions
export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  relatedUserId: text('related_user_id').references(() => users.uid),
  bookingId: integer('booking_id').references(() => bookings.id),
  eventId: integer('event_id').references(() => events.id),
  type: text('type').notNull(), // 'CREDIT' | 'DEBIT'
  amount: numeric('amount').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('PAID'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 14. Direct Chat Messages (Organizer <-> Worker)
export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  senderId: text('sender_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  receiverId: text('receiver_id').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  bookingId: integer('booking_id').references(() => bookings.id, { onDelete: 'cascade' }),
  eventId: integer('event_id').references(() => events.id, { onDelete: 'cascade' }),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// 15. Platform Feedback
export const feedbacks = pgTable('feedbacks', {
  id: serial('id').primaryKey(),
  userId: text('user_id').references(() => users.uid, { onDelete: 'set null' }),
  userName: text('user_name'),
  userRole: text('user_role'),
  category: text('category').notNull().default('General'), // 'General' | 'Bug Report' | 'Feature Request' | 'Event Experience' | 'Payment Issue'
  rating: integer('rating').default(5),
  message: text('message').notNull(),
  contactEmail: text('contact_email'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  organizerProfile: one(organizerProfiles, {
    fields: [users.uid],
    references: [organizerProfiles.userId],
  }),
  workerProfile: one(workerProfiles, {
    fields: [users.uid],
    references: [workerProfiles.userId],
  }),
  events: many(events),
  applications: many(eventApplications),
  bookingsAsOrganizer: many(bookings, { relationName: 'organizerBookings' }),
  bookingsAsWorker: many(bookings, { relationName: 'workerBookings' }),
  notifications: many(notifications),
  transactions: many(transactions),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  organizer: one(users, {
    fields: [events.organizerId],
    references: [users.uid],
  }),
  applications: many(eventApplications),
  bookings: many(bookings),
}));

export const eventApplicationsRelations = relations(eventApplications, ({ one }) => ({
  event: one(events, {
    fields: [eventApplications.eventId],
    references: [events.id],
  }),
  worker: one(users, {
    fields: [eventApplications.workerId],
    references: [users.uid],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  event: one(events, {
    fields: [bookings.eventId],
    references: [events.id],
  }),
  worker: one(users, {
    fields: [bookings.workerId],
    references: [users.uid],
    relationName: 'workerBookings',
  }),
  organizer: one(users, {
    fields: [bookings.organizerId],
    references: [users.uid],
    relationName: 'organizerBookings',
  }),
  checkin: one(workerCheckins, {
    fields: [bookings.id],
    references: [workerCheckins.bookingId],
  }),
  workCompletion: one(workCompletions, {
    fields: [bookings.id],
    references: [workCompletions.bookingId],
  }),
  payment: one(payments, {
    fields: [bookings.id],
    references: [payments.bookingId],
  }),
  reviews: many(reviews),
}));
