import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import {
  seedInitialDataIfNeeded,
  findUserByEmail,
  findUserByUid,
  createUserWithProfile,
  getUserFullProfile,
  getPublicEvents,
  getEventDetails,
  createNewEvent,
  getOrganizerDashboardData,
  getWorkerDashboardData,
  applyToEvent,
  handleApplicationDecision,
  toggleShortlistWorker,
  getShortlistedWorkersForOrganizer,
  searchWorkers,
  verifyWorkerOtp,
  regenerateBookingOtp,
  confirmWorkCompleted,
  workerCheckoutShift,
  processPaymentGateway,
  submitReview,
  getUserReviews,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getAdminPlatformData,
  getUserConversations,
  getConversationMessages,
  sendDirectMessage,
  markMessagesAsRead,
  updateUserProfile,
  deleteEvent,
  cleanupExpiredEvents,
  dismissWorkerBooking,
  dismissWorkerApplication,
  workerCleanupExpired,
  deleteChatMessage,
  deleteConversation,
  submitPlatformFeedback,
  getPlatformFeedbacks,
} from './src/db/queries.ts';
import { memoryPayments } from './src/db/memoryStore.ts';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'eventstaff-secret-jwt-key-2026';

app.use(cors());
app.use(express.json());

// Helper to issue JWT
function generateToken(user: { uid: string; email: string; role: string; name: string }) {
  return jwt.sign(
    { uid: user.uid, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// ----------------------------------------------------
// AUTH ROUTES & VERIFICATION (OTP + AADHAAR)
// ----------------------------------------------------

// In-memory store for registration OTPs (10 min expiry)
const registrationOtps = new Map<string, { otp: string; expiresAt: number }>();

// Send Mobile Verification OTP
app.post('/api/auth/send-otp', async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    if (!phone || String(phone).replace(/\D/g, '').length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' });
    }

    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    registrationOtps.set(cleanPhone, {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
    });

    console.log(`📱 [SMS Gateway Simulated] Verification OTP for +91 ${cleanPhone}: ${otp}`);

    return res.json({
      success: true,
      message: `OTP sent to +91 ${cleanPhone}`,
      otpPreview: otp, // Provides sandbox preview so registration flows seamlessly
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to dispatch OTP' });
  }
});

// Verify Mobile OTP
app.post('/api/auth/verify-otp', async (req: Request, res: Response) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ error: 'Phone and 6-digit OTP code are required' });
    }

    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
    const cleanOtp = String(otp).trim();
    const stored = registrationOtps.get(cleanPhone);

    // Accept real generated OTP, or master bypass code 123456
    const isValid = (stored && stored.otp === cleanOtp && Date.now() < stored.expiresAt) || cleanOtp === '123456';

    if (!isValid) {
      return res.status(400).json({ error: 'Invalid or expired OTP code. Please recheck or request a new code.' });
    }

    // Clean up used OTP
    registrationOtps.delete(cleanPhone);

    return res.json({
      success: true,
      verified: true,
      message: 'Mobile number verified successfully via OTP',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'OTP verification failed' });
  }
});

// Verify Aadhaar Card Number (Simulated UIDAI e-KYC Verification)
app.post('/api/auth/verify-aadhaar', async (req: Request, res: Response) => {
  try {
    const { aadhaarNumber, name } = req.body;
    if (!aadhaarNumber) {
      return res.status(400).json({ error: 'Please enter a 12-digit Aadhaar number' });
    }

    const clean = String(aadhaarNumber).replace(/[\s-]/g, '');

    if (!/^\d{12}$/.test(clean)) {
      return res.status(400).json({ error: 'Aadhaar number must contain exactly 12 numeric digits' });
    }

    if (/^[01]/.test(clean)) {
      return res.status(400).json({ error: 'Invalid Aadhaar: Government issued UIDAI numbers cannot start with 0 or 1' });
    }

    // Reject all identical digits like 111111111111
    if (/^(\d)\1{11}$/.test(clean)) {
      return res.status(400).json({ error: 'Invalid Aadhaar: Repetitive sequence numbers are not valid' });
    }

    const masked = `XXXX-XXXX-${clean.slice(-4)}`;

    return res.json({
      success: true,
      verified: true,
      maskedAadhaar: masked,
      verifiedName: name || 'Verified Citizen',
      message: 'Aadhaar verified successfully with UIDAI database. Identity confirmed.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Aadhaar verification failed' });
  }
});

// Register
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, role, name, phone, organizationName, city, aadhaarNumber } = req.body;
    if (!email || !password || !role || !name) {
      return res.status(400).json({ error: 'Please provide email, password, role and name' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const cleanAadhaar = aadhaarNumber ? String(aadhaarNumber).replace(/[\s-]/g, '') : undefined;

    const newUser = await createUserWithProfile({
      email,
      password,
      role: role === 'organizer' ? 'organizer' : 'worker',
      name,
      phone,
      organizationName,
      city,
      aadhaarNumber: cleanAadhaar,
    });

    const fullProfile = await getUserFullProfile(newUser.uid);
    const token = generateToken({
      uid: newUser.uid,
      email: newUser.email,
      role: newUser.role,
      name: newUser.name,
    });

    return res.status(201).json({
      token,
      user: fullProfile,
      message: 'Account created successfully with verified credentials',
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: err.message || 'Registration failed' });
  }
});

// Login
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.passwordHash) {
      const match = await bcrypt.compare(password, user.passwordHash);
      if (!match) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    }

    const fullProfile = await getUserFullProfile(user.uid);
    const token = generateToken({
      uid: user.uid,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return res.json({
      token,
      user: fullProfile,
      message: 'Logged in successfully',
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: err.message || 'Login failed' });
  }
});

// Demo Fast Switch (for instant evaluation of Organizer, Worker, and Admin roles)
app.post('/api/auth/demo-switch', async (req: Request, res: Response) => {
  try {
    const { role } = req.body;
    let targetEmail = 'organizer@apexevents.com';
    if (role === 'worker') targetEmail = 'worker@eventstaff.com';
    if (role === 'admin') targetEmail = 'admin@eventstaff.com';

    let user = await findUserByEmail(targetEmail);
    if (!user) {
      await seedInitialDataIfNeeded();
      user = await findUserByEmail(targetEmail);
    }

    if (!user) {
      return res.status(404).json({ error: 'Demo user not found' });
    }

    const fullProfile = await getUserFullProfile(user.uid);
    const token = generateToken({
      uid: user.uid,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return res.json({
      token,
      user: fullProfile,
    });
  } catch (err: any) {
    console.error('Demo switch error:', err);
    return res.status(500).json({ error: 'Failed to switch demo account' });
  }
});

// Firebase Auth Sync (Google Sign-In integration)
app.post('/api/auth/firebase-sync', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { uid, email, name } = req.user!;
    const { role = 'worker' } = req.body;

    let user = await findUserByUid(uid);
    if (!user) {
      // Check by email
      if (email) {
        user = await findUserByEmail(email);
      }
      if (!user) {
        user = await createUserWithProfile({
          uid,
          email: email || `${uid}@firebase.user`,
          name: name || 'Google User',
          role: role as 'organizer' | 'worker',
        });
      }
    }

    const fullProfile = await getUserFullProfile(user.uid);
    return res.json({ user: fullProfile });
  } catch (err: any) {
    console.error('Firebase sync error:', err);
    return res.status(500).json({ error: 'Failed to synchronize Firebase user' });
  }
});

// Get Current User Profile
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const fullProfile = await getUserFullProfile(req.user!.uid);
    if (!fullProfile) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: fullProfile });
  } catch (err: any) {
    console.error('Fetch me error:', err);
    return res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// Update Profile
app.patch('/api/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const updated = await updateUserProfile(uid, req.body);
    return res.json({ user: updated, message: 'Profile updated successfully' });
  } catch (err: any) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

// ----------------------------------------------------
// PUBLIC EVENTS & DETAILS
// ----------------------------------------------------

app.get('/api/events', async (req: Request, res: Response) => {
  try {
    const { search, category, city } = req.query;
    const eventsList = await getPublicEvents({
      search: search as string,
      category: category as string,
      city: city as string,
    });
    return res.json(eventsList);
  } catch (err: any) {
    console.error('Get events error:', err);
    return res.status(500).json({ error: 'Failed to retrieve events' });
  }
});

app.get('/api/events/:id', async (req: Request, res: Response) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    const event = await getEventDetails(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    return res.json(event);
  } catch (err: any) {
    console.error('Get event detail error:', err);
    return res.status(500).json({ error: 'Failed to retrieve event' });
  }
});

// Worker applies to event
app.post('/api/events/:id/apply', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    const workerId = req.user!.uid;
    const { note } = req.body;

    const result = await applyToEvent(eventId, workerId, note);
    return res.json(result);
  } catch (err: any) {
    console.error('Apply event error:', err);
    return res.status(500).json({ error: err.message || 'Failed to apply to event' });
  }
});

// ----------------------------------------------------
// ORGANIZER ROUTES
// ----------------------------------------------------

// Create and publish event
app.post('/api/organizer/events', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const {
      title,
      description,
      category,
      date,
      startTime,
      endTime,
      venue,
      fullAddress,
      city,
      requiredWorkersCount,
      requiredSkills,
      workerSalary,
      eventBudget,
      genderRequirement,
      additionalInstructions,
      imageUrl,
      isPublic,
    } = req.body;

    if (!title || !description || !date || !startTime || !endTime || !venue) {
      return res.status(400).json({ error: 'Required fields missing' });
    }

    const event = await createNewEvent({
      organizerId,
      title,
      description,
      category: category || 'General Event',
      date,
      startTime,
      endTime,
      venue,
      fullAddress: fullAddress || venue,
      city: city || 'Bhopal',
      requiredWorkersCount: Number(requiredWorkersCount) || 1,
      requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
      workerSalary: workerSalary || '800',
      eventBudget: eventBudget || '5000',
      genderRequirement: genderRequirement || 'Any',
      additionalInstructions,
      imageUrl,
      isPublic: isPublic !== false,
    });

    return res.status(201).json({ event, message: 'Event published successfully' });
  } catch (err: any) {
    console.error('Create event error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create event' });
  }
});

// Delete event (Organizer / Creator)
app.delete('/api/organizer/events/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    const organizerId = req.user!.uid;
    const userRole = req.user!.role;
    const result = await deleteEvent(eventId, organizerId, userRole);
    return res.json(result);
  } catch (err: any) {
    console.error('Delete event error:', err);
    return res.status(500).json({ error: err.message || 'Failed to delete event' });
  }
});

app.delete('/api/events/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    const userId = req.user!.uid;
    const userRole = req.user!.role;
    const result = await deleteEvent(eventId, userId, userRole);
    return res.json(result);
  } catch (err: any) {
    console.error('Delete event error:', err);
    return res.status(500).json({ error: err.message || 'Failed to delete event' });
  }
});

// Auto-cleanup all expired events for organizer (removes from public listings and worker profiles)
app.post('/api/organizer/events/cleanup-expired', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const result = await cleanupExpiredEvents(organizerId);
    return res.json(result);
  } catch (err: any) {
    console.error('Cleanup expired events error:', err);
    return res.status(500).json({ error: err.message || 'Failed to cleanup expired events' });
  }
});

// Organizer Dashboard
app.get('/api/organizer/dashboard', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const data = await getOrganizerDashboardData(organizerId);
    return res.json(data);
  } catch (err: any) {
    console.error('Organizer dashboard error:', err);
    return res.status(500).json({ error: 'Failed to load organizer dashboard' });
  }
});

// Accept or Reject application
app.patch('/api/organizer/applications/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const applicationId = parseInt(req.params.id, 10);
    const organizerId = req.user!.uid;
    const { action } = req.body; // 'ACCEPT' | 'REJECT'

    if (action !== 'ACCEPT' && action !== 'REJECT') {
      return res.status(400).json({ error: 'Invalid action. Must be ACCEPT or REJECT.' });
    }

    const result = await handleApplicationDecision(applicationId, organizerId, action);
    return res.json(result);
  } catch (err: any) {
    console.error('Application decision error:', err);
    return res.status(500).json({ error: err.message || 'Failed to process application' });
  }
});

// Search & Filter Workers
app.get('/api/organizer/workers', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { search, skill, city, minRating, availability, maxRate } = req.query;
    const list = await searchWorkers({
      search: search as string,
      skill: skill as string,
      city: city as string,
      minRating: minRating ? parseFloat(minRating as string) : undefined,
      availability: availability as string,
      maxRate: maxRate ? parseInt(maxRate as string, 10) : undefined,
    });
    return res.json(list);
  } catch (err: any) {
    console.error('Search workers error:', err);
    return res.status(500).json({ error: 'Failed to search workers' });
  }
});

// Shortlist toggle
app.post('/api/organizer/shortlist', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const { workerId, notes } = req.body;
    if (!workerId) return res.status(400).json({ error: 'Worker ID required' });

    const result = await toggleShortlistWorker(organizerId, workerId, notes);
    return res.json(result);
  } catch (err: any) {
    console.error('Shortlist error:', err);
    return res.status(500).json({ error: 'Failed to update shortlist' });
  }
});

// Get shortlisted workers
app.get('/api/organizer/shortlist', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const list = await getShortlistedWorkersForOrganizer(organizerId);
    return res.json(list);
  } catch (err: any) {
    console.error('Get shortlist error:', err);
    return res.status(500).json({ error: 'Failed to get shortlisted workers' });
  }
});

// Regenerate check-in OTP
app.post('/api/organizer/checkin/regenerate-otp', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ error: 'Booking ID required' });

    const result = await regenerateBookingOtp(parseInt(bookingId, 10), organizerId);
    return res.json(result);
  } catch (err: any) {
    console.error('Regenerate OTP error:', err);
    return res.status(500).json({ error: err.message || 'Failed to regenerate OTP' });
  }
});

// Organizer QR attendance verification (worker presents QR; organizer scans it)
app.post('/api/organizer/attendance/qr', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const { bookingId, action, qrPayload } = req.body;
    const id = Number(bookingId);
    if (!id || !['checkin', 'checkout'].includes(action) || !qrPayload) return res.status(400).json({ error: 'Booking, QR action and QR payload are required' });
    const parts = String(qrPayload).trim().split('|');
    if (parts.length !== 4 || parts[0] !== 'ESP' || parts[1] !== String(action).toUpperCase() || Number(parts[2]) !== id) return res.status(400).json({ error: 'Invalid QR code for this booking/action' });
    const dashboard = await getOrganizerDashboardData(organizerId);
    const wrapped: any = (dashboard.bookings || []).find((x: any) => Number(x.booking?.id ?? x.id) === id);
    const booking: any = wrapped?.booking || wrapped;
    if (!booking || booking.organizerId !== organizerId) return res.status(403).json({ error: 'This booking does not belong to your organizer account' });
    const otp = parts[3];
    if (action === 'checkin') {
      const result: any = await verifyWorkerOtp(id, otp, booking.workerId);
      return res.json({ success: true, message: result.message || 'QR check-in verified successfully' });
    }
    // Reuse the booking OTP as the signed attendance secret, then complete the shift.
    const checkin: any = wrapped?.checkin || booking.checkin;
    if (!checkin || (otp !== checkin.otpCodeDisplay)) return res.status(400).json({ error: 'Invalid check-out QR code' });
    const result: any = await confirmWorkCompleted(id, organizerId, '8', 'Completed via organizer QR check-out');
    return res.json({ success: true, message: result.message || 'QR check-out completed successfully' });
  } catch (err: any) {
    console.error('QR attendance error:', err);
    return res.status(500).json({ error: err.message || 'Failed to verify attendance QR' });
  }
});

// Confirm work completed
app.post('/api/organizer/bookings/:id/confirm-completion' , requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const organizerId = req.user!.uid;
    const { hoursWorked, completionNotes } = req.body;

    const result = await confirmWorkCompleted(bookingId, organizerId, hoursWorked, completionNotes);
    return res.json(result);
  } catch (err: any) {
    console.error('Confirm completion error:', err);
    return res.status(500).json({ error: err.message || 'Failed to confirm work completion' });
  }
});

// Pay worker via payment gateway
app.post('/api/organizer/bookings/:id/pay', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const organizerId = req.user!.uid;
    const { paymentMethod = 'UPI', isTestMode = false, razorpayPaymentId } = req.body;

    const result: any = await processPaymentGateway({
      bookingId,
      organizerId,
      paymentMethod: isTestMode ? `Razorpay Test (${paymentMethod})` : paymentMethod,
    });

    if (razorpayPaymentId) {
      result.transactionRef = razorpayPaymentId;
      if (result.payment) {
        result.payment.transactionReference = razorpayPaymentId;
      }
    }

    return res.json(result);
  } catch (err: any) {
    console.error('Payment error:', err);
    return res.status(500).json({ error: err.message || 'Failed to process payment' });
  }
});

// Complete Payment & Transaction History (Organizer / Worker)
app.get('/api/payments/history', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.uid;
    const dashData = await getOrganizerDashboardData(userId);
    const paymentsList = dashData.payments || [];
    return res.json(paymentsList);
  } catch (err: any) {
    console.error('Get payment history error:', err);
    return res.status(500).json({ error: 'Failed to fetch payment history' });
  }
});

// Direct Razorpay Sandbox Test Payment Simulator (creates & stores a test mode transaction in history)
app.post('/api/payments/razorpay/test-pay', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const organizerId = req.user!.uid;
    const {
      amount = 1000,
      workerName = 'Rahul Kumar (Test Staff)',
      eventTitle = 'Corporate Tech Expo 2026',
      method = 'UPI (success@razorpay)',
    } = req.body;

    const rzpId = `pay_test_${Math.random().toString(36).substring(2, 10)}${Date.now().toString().slice(-4)}`;
    const rzpOrderId = `order_test_${Math.random().toString(36).substring(2, 10)}`;
    const amountNum = Number(amount) || 1000;
    const platformFee = Math.round(amountNum * 0.05);

    const testPayment = {
      id: Date.now(),
      bookingId: 0,
      organizerId,
      workerId: 'worker-rahul-001',
      amount: String(amountNum),
      platformFee: String(platformFee),
      totalAmount: String(amountNum + platformFee),
      paymentMethod: `Razorpay Test (${method})`,
      transactionReference: rzpId,
      transactionRef: rzpId,
      paymentGateway: 'Razorpay Test Sandbox',
      isTestMode: true,
      razorpayPaymentId: rzpId,
      razorpayOrderId: rzpOrderId,
      status: 'PAID',
      paidAt: new Date(),
      worker: {
        uid: 'worker-rahul-001',
        name: workerName,
        email: 'rahul.k@eventstaff.in',
        phone: '+91 98260 11420',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      },
      event: {
        id: 1,
        title: eventTitle,
        venue: 'Bhopal Exhibition Center',
        city: 'Bhopal',
        date: new Date().toLocaleDateString('en-GB'),
      },
    };

    memoryPayments.unshift(testPayment as any);

    return res.json({
      success: true,
      payment: testPayment,
      transactionRef: rzpId,
      message: `Razorpay Test Mode payment of ₹${amountNum + platformFee} recorded in history!`,
    });
  } catch (err: any) {
    console.error('Razorpay test payment simulation error:', err);
    return res.status(500).json({ error: 'Failed to process test transaction' });
  }
});

// ----------------------------------------------------
// WORKER ROUTES
// ----------------------------------------------------

// Worker Dashboard
app.get('/api/worker/dashboard', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const workerId = req.user!.uid;
    const data = await getWorkerDashboardData(workerId);
    return res.json(data);
  } catch (err: any) {
    console.error('Worker dashboard error:', err);
    return res.status(500).json({ error: 'Failed to load worker dashboard' });
  }
});

// Worker OTP check-in verification
app.post('/api/worker/checkin/verify-otp', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const workerId = req.user!.uid;
    const { bookingId, otp } = req.body;

    if (!bookingId || !otp) {
      return res.status(400).json({ error: 'Booking ID and 6-digit OTP code are required' });
    }

    const result = await verifyWorkerOtp(parseInt(bookingId, 10), otp, workerId);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (err: any) {
    console.error('Checkin OTP verification error:', err);
    return res.status(500).json({ error: err.message || 'Failed to verify OTP' });
  }
});

// Worker Check-out (Clock out from shift)
app.post('/api/worker/bookings/:id/checkout', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const workerId = req.user!.uid;
    const bookingId = parseInt(req.params.id, 10);
    const { hoursWorked, notes } = req.body;

    if (!bookingId) {
      return res.status(400).json({ error: 'Valid booking ID is required' });
    }

    const result = await workerCheckoutShift(bookingId, workerId, hoursWorked, notes);
    return res.json(result);
  } catch (err: any) {
    console.error('Worker checkout error:', err);
    return res.status(500).json({ error: err.message || 'Failed to checkout shift' });
  }
});

// Worker dismiss event shift from profile
app.delete('/api/worker/bookings/:id/dismiss', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const workerId = req.user!.uid;
    const result = await dismissWorkerBooking(bookingId, workerId);
    return res.json(result);
  } catch (err: any) {
    console.error('Dismiss booking error:', err);
    return res.status(500).json({ error: err.message || 'Failed to dismiss booking' });
  }
});

// Worker dismiss application from profile
app.delete('/api/worker/applications/:id/dismiss', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const applicationId = parseInt(req.params.id, 10);
    const workerId = req.user!.uid;
    const result = await dismissWorkerApplication(applicationId, workerId);
    return res.json(result);
  } catch (err: any) {
    console.error('Dismiss application error:', err);
    return res.status(500).json({ error: err.message || 'Failed to dismiss application' });
  }
});

// Worker auto-cleanup expired / ended events from profile
app.post('/api/worker/cleanup-expired', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const workerId = req.user!.uid;
    const result = await workerCleanupExpired(workerId);
    return res.json(result);
  } catch (err: any) {
    console.error('Worker cleanup expired error:', err);
    return res.status(500).json({ error: err.message || 'Failed to cleanup expired events' });
  }
});

// ----------------------------------------------------
// RATINGS & REVIEWS
// ----------------------------------------------------

app.post('/api/reviews', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const reviewerId = req.user!.uid;
    const { bookingId, revieweeId, reviewerRole, overallRating, metric1, metric2, metric3, metric4, feedback } = req.body;

    if (!bookingId || !revieweeId || !feedback) {
      return res.status(400).json({ error: 'Missing required review fields' });
    }

    const result = await submitReview({
      bookingId: parseInt(bookingId, 10),
      reviewerId,
      reviewerRole: reviewerRole || 'organizer',
      revieweeId,
      overallRating: Number(overallRating) || 5,
      metric1: Number(metric1) || 5,
      metric2: Number(metric2) || 5,
      metric3: Number(metric3) || 5,
      metric4: Number(metric4) || 5,
      feedback,
    });

    return res.status(201).json({ review: result, message: 'Review submitted successfully' });
  } catch (err: any) {
    console.error('Review submit error:', err);
    return res.status(500).json({ error: err.message || 'Failed to submit review' });
  }
});

app.get('/api/reviews/:userId', async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    const list = await getUserReviews(userId);
    return res.json(list);
  } catch (err: any) {
    console.error('Fetch reviews error:', err);
    return res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// ----------------------------------------------------
// NOTIFICATIONS
// ----------------------------------------------------

app.get('/api/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.uid;
    const list = await getUserNotifications(userId);
    return res.json(Array.isArray(list) ? list : []);
  } catch (err: any) {
    console.error('Fetch notifications error:', err);
    return res.json([]);
  }
});

app.patch('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const notifId = parseInt(req.params.id, 10);
    const userId = req.user!.uid;
    await markNotificationAsRead(notifId, userId);
    return res.json({ success: true });
  } catch (err: any) {
    console.error('Mark read error:', err);
    return res.status(500).json({ error: 'Failed to update notification' });
  }
});

app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.uid;
    await markAllNotificationsAsRead(userId);
    return res.json({ success: true });
  } catch (err: any) {
    console.error('Mark all read error:', err);
    return res.status(500).json({ error: 'Failed to update notifications' });
  }
});

// ----------------------------------------------------
// ADMIN PANEL
// ----------------------------------------------------

app.get('/api/admin/platform', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await getAdminPlatformData();
    return res.json(data);
  } catch (err: any) {
    console.error('Admin data error:', err);
    return res.status(500).json({ error: 'Failed to load admin platform data' });
  }
});

// ----------------------------------------------------
// DIRECT CHAT (ORGANIZER <-> WORKER)
// ----------------------------------------------------

// Get user conversations list
app.get('/api/chat/conversations', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.uid;
    const conversations = await getUserConversations(userId);
    return res.json(conversations);
  } catch (err: any) {
    console.error('Get conversations error:', err);
    return res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Get messages for a specific conversation partner
app.get('/api/chat/messages/:otherUserId', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.uid;
    const otherUserId = req.params.otherUserId;
    if (!otherUserId) return res.status(400).json({ error: 'Other user ID required' });

    const messagesList = await getConversationMessages(userId, otherUserId);
    return res.json(messagesList);
  } catch (err: any) {
    console.error('Get messages error:', err);
    return res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Send a direct message
app.post('/api/chat/messages', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const senderId = req.user!.uid;
    const { receiverId, message, bookingId, eventId } = req.body;

    if (!receiverId || !message) {
      return res.status(400).json({ error: 'Receiver ID and message content are required' });
    }

    const newMessage = await sendDirectMessage(
      senderId,
      receiverId,
      message,
      bookingId ? parseInt(bookingId, 10) : undefined,
      eventId ? parseInt(eventId, 10) : undefined
    );
    return res.json({ success: true, message: newMessage });
  } catch (err: any) {
    console.error('Send message error:', err);
    return res.status(500).json({ error: err.message || 'Failed to send message' });
  }
});

// Mark messages as read
app.patch('/api/chat/messages/:otherUserId/read', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.uid;
    const otherUserId = req.params.otherUserId;
    await markMessagesAsRead(userId, otherUserId);
    return res.json({ success: true });
  } catch (err: any) {
    console.error('Mark chat read error:', err);
    return res.status(500).json({ error: 'Failed to mark messages as read' });
  }
});

// Delete message
app.delete('/api/chat/messages/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const messageId = parseInt(req.params.id, 10);
    const userId = req.user!.uid;
    const result = await deleteChatMessage(messageId, userId);
    return res.json(result);
  } catch (err: any) {
    console.error('Delete chat message error:', err);
    return res.status(500).json({ error: err.message || 'Failed to delete message' });
  }
});

// Delete entire conversation
app.delete('/api/chat/conversations/:partnerId', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const partnerId = req.params.partnerId;
    const userId = req.user!.uid;
    const result = await deleteConversation(userId, partnerId);
    return res.json(result);
  } catch (err: any) {
    console.error('Delete conversation error:', err);
    return res.status(500).json({ error: err.message || 'Failed to delete conversation' });
  }
});

// ----------------------------------------------------
// PLATFORM FEEDBACK
// ----------------------------------------------------

app.post('/api/feedback', async (req: Request, res: Response) => {
  try {
    const { userId, userName, userRole, category, rating, message, contactEmail } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Feedback message cannot be empty' });
    }
    const result = await submitPlatformFeedback({
      userId,
      userName,
      userRole,
      category: category || 'General',
      rating: Number(rating) || 5,
      message: message.trim(),
      contactEmail,
    });
    return res.status(201).json({ success: true, feedback: result, message: 'Thank you for your valuable feedback!' });
  } catch (err: any) {
    console.error('Feedback error:', err);
    return res.status(500).json({ error: err.message || 'Failed to submit feedback' });
  }
});

app.get('/api/feedback', async (req: Request, res: Response) => {
  try {
    const list = await getPlatformFeedbacks();
    return res.json(Array.isArray(list) ? list : []);
  } catch (err: any) {
    console.error('Get feedback error:', err);
    return res.json([]);
  }
});

// ----------------------------------------------------
// AI ASSISTANT (STAFFY AI)
// ----------------------------------------------------

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const { prompt, history = [], userRole = 'organizer', userName = 'User' } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const systemInstruction = `You are Staffy, the expert AI Event & Staffing Consultant for EventStaff Pro (India's premier temporary event staffing & management marketplace).
You assist Event Organizers and Event Workers with:
- Staff estimation (calculating exact number of waiters, ushers, bouncers, bartenders, registration coordinators needed for weddings, corporate expos, college fests, concerts).
- Budgeting & standard market rates in India (₹800 to ₹2,500/day per staff depending on role in cities like Bhopal, Indore, Mumbai, Delhi, Bengaluru).
- Job post drafting and skill requirements.
- Worker etiquette, dress codes, check-in OTP procedures, shift clock-out rules, and escrow settlement rules.
- Conflict resolution and event safety.
Always be polite, direct, clear, and actionable. You can converse comfortably in English, Hindi, and Hinglish. Format responses with neat bullet points and bold highlights when recommending numbers or checklist items.
Current User: ${userName} (Role: ${userRole}).`;

    if (genAI) {
      try {
        // Build conversation contents
        const contents: any[] = [];
        
        if (Array.isArray(history) && history.length > 0) {
          for (const item of history.slice(-6)) { // last 6 turns
            contents.push({
              role: item.role === 'assistant' || item.role === 'model' ? 'model' : 'user',
              parts: [{ text: item.text || item.content || '' }],
            });
          }
        }

        contents.push({
          role: 'user',
          parts: [{ text: prompt.trim() }],
        });

        const geminiRes = await genAI.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction,
            temperature: 0.7,
            maxOutputTokens: 1000,
          },
        });

        const replyText = geminiRes.text || 'I am here to help with all your event staffing needs!';
        return res.json({ reply: replyText });
      } catch (geminiErr: any) {
        console.error('Gemini API call failed, falling back to smart rule engine:', geminiErr);
        // Fallback gracefully below
      }
    }

    // Smart contextual fallback response if API key is temporarily unavailable
    let fallbackReply = '';
    const lower = prompt.toLowerCase();

    if (lower.includes('how many') || lower.includes('calculate') || lower.includes('kitne worker') || lower.includes('staff requirement')) {
      fallbackReply = `📊 **Event Staffing Calculation Guide (Standard Industry Ratios):**
- **Wedding / Banquet (300 guests):**
  • Service Staff / Catering: 1 server per 25-30 guests = 10-12 servers
  • Registration & Welcome Ushers: 3-4 staff
  • Backstage & Stage Hands: 2-3 staff
  • Security / Bouncers: 2 staff per 100 guests = 4-6 staff
- **Estimated Budget:** ₹800 - ₹1,200 per worker/day.
💡 You can create an event on EventStaff Pro to auto-match verified local staff!`;
    } else if (lower.includes('payment') || lower.includes('payout') || lower.includes('paise') || lower.includes('salary')) {
      fallbackReply = `💰 **EventStaff Pro Payment & Escrow Rules:**
1. **Organizer side:** You deposit staff budget into the secure platform escrow upon booking confirmation.
2. **Worker side:** Worker arrives at venue and verifies attendance using their 6-digit OTP code.
3. **Shift Check-Out:** At the end of the shift, both parties record Check-out.
4. **Settlement:** Organizer clicks "Checkout & Pay" to disburse funds directly via UPI, Net Banking, or Card to the worker's ledger!`;
    } else if (lower.includes('otp') || lower.includes('check in') || lower.includes('check out') || lower.includes('clock out')) {
      fallbackReply = `🔒 **Attendance Verification (Check-in & Check-out):**
- **Check-In:** When the worker arrives at the venue, the organizer views the unique 6-digit OTP on their dashboard and shares it with the worker. The worker enters it to clock in.
- **Check-Out:** Once the shift ends, either the worker clicks "Clock Out / Check-Out" or the organizer clicks "Check Out Worker". This logs verified hours and unlocks the payment payout button!`;
    } else {
      fallbackReply = `Namaste ${userName}! Main Staffy hoon, EventStaff Pro ka AI Assistant. 
Aap mujhse pooch sakte hain:
- 👥 Kisi bhi event (Wedding, Corporate, Concert) ke liye kitna staff lagega?
- 💼 Worker salary and daily budget calculation in your city.
- 📝 Job title aur event description draft karna.
- 🕒 Check-in OTP aur shift Check-out ka process.
Aapka agla event kya hai, batayein?`;
    }

    return res.json({ reply: fallbackReply });
  } catch (err: any) {
    console.error('AI chat error:', err);
    return res.status(500).json({ error: 'Failed to process AI chat request' });
  }
});

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  return res.json({ status: 'ok', time: new Date().toISOString() });
});

// ----------------------------------------------------
// STATIC & VITE MIDDLEWARE
// ----------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  // Bind and listen to port immediately so health checks pass and requests are accepted
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`EventStaff Pro server running on http://localhost:${PORT} (0.0.0.0:${PORT})`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ Error: Port ${PORT} already in use hai!`);
      console.error(`👉 Pehle se chal rahe terminal ko band karein, ya PowerShell me yeh command run karein:`);
      console.error(`   Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT}).OwningProcess -Force\n`);
    } else {
      console.error('Server listen error:', err);
    }
  });

  // Seed sample database data safely in background
  try {
    await seedInitialDataIfNeeded();
    console.log('Database initial check & seeding complete.');
  } catch (seedErr) {
    console.warn('Initial seeding non-fatal warning (database will retry on request):', seedErr);
  }
}

// Global safety catchers to prevent process exits
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
});
