export interface User {
  id: number;
  uid: string;
  email: string;
  role: 'organizer' | 'worker' | 'admin';
  name: string;
  phone?: string;
  avatarUrl?: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt?: string;
  organizerProfile?: OrganizerProfile | null;
  workerProfile?: WorkerProfile | null;
}

export interface OrganizerProfile {
  id: number;
  userId: string;
  organizationName: string;
  contactEmail?: string;
  contactPhone?: string;
  location?: string;
  city?: string;
  bio?: string;
  logoUrl?: string;
  website?: string;
  rating?: number;
  totalRatingsCount?: number;
  totalEventsCount?: number;
  completedEventsCount?: number;
  verificationStatus?: string;
}

export interface WorkerProfile {
  id: number;
  userId: string;
  fullName: string;
  headline?: string;
  location?: string;
  city: string;
  skills?: string; // JSON string
  experienceYears?: string;
  bio?: string;
  profilePhoto?: string;
  availability?: string; // 'available' | 'busy' | 'unavailable'
  expectedPayPerDay?: number;
  rating?: number;
  totalRatingsCount?: number;
  completedEventsCount?: number;
  verificationStatus?: string;
  idProofType?: string;
  idProofNumber?: string;
  emergencyContact?: string;
}

export interface EventItem {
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
  requiredSkills?: string; // JSON string
  workerSalary: string;
  eventBudget?: string;
  genderRequirement?: string;
  additionalInstructions?: string;
  imageUrl?: string;
  isPublic: boolean;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
  createdAt?: string;
}

export interface PublicEventCard {
  event: EventItem;
  organizer: {
    uid: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
  organizerProfile?: OrganizerProfile;
}

export interface EventApplication {
  id: number;
  eventId: number;
  workerId: string;
  organizerId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SHORTLISTED';
  note?: string;
  appliedAt: string;
  event?: EventItem;
  worker?: {
    uid: string;
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
  };
  workerProfile?: WorkerProfile;
}

export interface Booking {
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
  bookingStatus: 'ACCEPTED' | 'CHECK_IN_PENDING' | 'VERIFIED' | 'WORKING' | 'COMPLETED' | 'PAYMENT_PENDING' | 'PAID' | 'CANCELLED';
  checkInStatus: 'PENDING' | 'VERIFIED';
  workStatus: 'NOT_STARTED' | 'WORKING' | 'COMPLETED';
  paymentStatus: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REFUNDED';
  createdAt?: string;
  event?: EventItem;
  worker?: {
    uid: string;
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
  };
  workerProfile?: WorkerProfile;
  organizer?: {
    uid: string;
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
  };
  checkin?: WorkerCheckin;
}

export interface WorkerCheckin {
  id: number;
  bookingId: number;
  workerId: string;
  organizerId: string;
  otpCodeHash: string;
  otpCodeDisplay: string;
  otpExpiresAt: string;
  verifiedAt?: string;
  checkinNotes?: string;
  status: 'PENDING' | 'VERIFIED' | 'EXPIRED';
}

export interface NotificationItem {
  id: number;
  userId: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface TransactionItem {
  id: number;
  userId: string;
  relatedUserId?: string;
  bookingId?: number;
  eventId?: number;
  type: 'CREDIT' | 'DEBIT';
  amount: string;
  description: string;
  status: string;
  createdAt: string;
}

export interface ReviewItem {
  id: number;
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
  createdAt: string;
  reviewer?: {
    uid: string;
    name: string;
    avatarUrl?: string;
  };
}

export interface ShortlistedWorkerItem {
  shortlist: {
    id: number;
    organizerId: string;
    workerId: string;
    notes?: string;
    createdAt: string;
  };
  worker: {
    uid: string;
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
  };
  workerProfile?: WorkerProfile;
}

export interface ChatMessage {
  id: number;
  senderId: string;
  receiverId: string;
  message: string;
  bookingId?: number;
  eventId?: number;
  isRead: boolean;
  createdAt: string;
}

export interface ConversationItem {
  partner: {
    uid: string;
    name: string;
    email: string;
    role: string;
    avatarUrl?: string;
  };
  lastMessage: ChatMessage | null;
  unreadCount: number;
}
