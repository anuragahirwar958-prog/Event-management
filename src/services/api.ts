import { PublicEventCard, EventItem, EventApplication, Booking, NotificationItem, TransactionItem, ReviewItem, ShortlistedWorkerItem, User, ChatMessage, ConversationItem } from '../types/index.ts';

const TOKEN_KEY = 'eventstaff_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const removeStoredToken = () => localStorage.removeItem(TOKEN_KEY);

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  let lastError: any = null;
  // Retry up to 3 times for transient connection drops or server wakeups
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(endpoint, {
        ...options,
        headers,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || data.message || `Request failed: ${response.status}`);
      }

      return data;
    } catch (err: any) {
      lastError = err;
      // Do not retry 4xx client errors (e.g. 401 unauthenticated, 400 bad input)
      if (err.message && (err.message.includes('400') || err.message.includes('401') || err.message.includes('403') || err.message.includes('404'))) {
        throw err;
      }
      // If network failed (e.g. "Failed to fetch"), wait 300ms before retry
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, (attempt + 1) * 300));
      }
    }
  }

  throw lastError || new Error('Network request failed');
}

export const api = {
  // Auth & Verification
  sendRegistrationOtp: (phone: string) => request<{ success: boolean; message: string; otpPreview?: string }>('/api/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  }),

  verifyRegistrationOtp: (phone: string, otp: string) => request<{ success: boolean; verified: boolean; message: string }>('/api/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, otp }),
  }),

  verifyAadhaar: (aadhaarNumber: string, name?: string) => request<{ success: boolean; verified: boolean; maskedAadhaar: string; verifiedName: string; message: string }>('/api/auth/verify-aadhaar', {
    method: 'POST',
    body: JSON.stringify({ aadhaarNumber, name }),
  }),

  register: (body: any) => request<{ token: string; user: User; message: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  login: (body: any) => request<{ token: string; user: User; message: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  demoSwitch: (role: 'organizer' | 'worker' | 'admin') => request<{ token: string; user: User }>('/api/auth/demo-switch', {
    method: 'POST',
    body: JSON.stringify({ role }),
  }),

  getMe: () => request<{ user: User }>('/api/auth/me'),

  updateProfile: (data: any) => request<{ user: User; message: string }>('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(data),
  }),

  // Events
  getPublicEvents: (params?: { search?: string; category?: string; city?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.category) q.set('category', params.category);
    if (params?.city) q.set('city', params.city);
    return request<PublicEventCard[]>(`/api/events?${q.toString()}`);
  },

  getEventDetails: (id: number) => request<PublicEventCard>(`/api/events/${id}`),

  applyToEvent: (id: number, note?: string) => request<{ success: boolean; application?: EventApplication; message?: string }>(`/api/events/${id}/apply`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  }),

  createEvent: (data: any) => request<{ event: EventItem; message: string }>('/api/organizer/events', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Organizer Dashboard
  getOrganizerDashboard: () => request<{
    stats: {
      totalEvents: number;
      activeEvents: number;
      completedEvents: number;
      totalWorkersHired: number;
      pendingApplications: number;
      totalPayments: number;
    };
    events: EventItem[];
    bookings: Booking[];
    pendingApplications: any[];
    payments: any[];
  }>('/api/organizer/dashboard'),

  handleApplication: (appId: number, action: 'ACCEPT' | 'REJECT') => request<{ success: boolean; status: string; booking?: Booking }>(`/api/organizer/applications/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
  }),

  searchWorkers: (params?: any) => {
    const q = new URLSearchParams();
    if (params) {
      Object.keys(params).forEach(k => {
        if (params[k] !== undefined && params[k] !== '') {
          q.set(k, String(params[k]));
        }
      });
    }
    return request<any[]>(`/api/organizer/workers?${q.toString()}`);
  },

  toggleShortlist: (workerId: string, notes?: string) => request<{ shortlisted: boolean; message: string }>('/api/organizer/shortlist', {
    method: 'POST',
    body: JSON.stringify({ workerId, notes }),
  }),

  getShortlist: () => request<ShortlistedWorkerItem[]>('/api/organizer/shortlist'),

  verifyAttendanceQr: (data: { bookingId: number; action: 'checkin' | 'checkout'; qrPayload: string }) => request<{ success: boolean; message: string }>('/api/organizer/attendance/qr', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  regenerateOtp: (bookingId: number) => request<{ success: boolean; otp: string }>('/api/organizer/checkin/regenerate-otp', {
    method: 'POST',
    body: JSON.stringify({ bookingId }),
  }),

  confirmWorkCompleted: (bookingId: number, data?: { hoursWorked?: string; completionNotes?: string }) => request<{ success: boolean; message: string }>(`/api/organizer/bookings/${bookingId}/confirm-completion`, {
    method: 'POST',
    body: JSON.stringify(data || {}),
  }),

  payWorker: (bookingId: number, paymentMethod: string, isTestMode?: boolean, razorpayPaymentId?: string) => request<{ success: boolean; transactionRef: string; payment: any }>(`/api/organizer/bookings/${bookingId}/pay`, {
    method: 'POST',
    body: JSON.stringify({ paymentMethod, isTestMode, razorpayPaymentId }),
  }),

  getPaymentHistory: () => request<any[]>('/api/payments/history'),

  createRazorpayTestPayment: (data: { amount?: number; workerName?: string; eventTitle?: string; method?: string }) =>
    request<{ success: boolean; payment: any; transactionRef: string; message: string }>('/api/payments/razorpay/test-pay', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteEvent: (eventId: number) => request<{ success: boolean; message: string }>(`/api/organizer/events/${eventId}`, {
    method: 'DELETE',
  }),

  cleanupExpiredEvents: () => request<{ success: boolean; deletedCount: number; message: string }>('/api/organizer/events/cleanup-expired', {
    method: 'POST',
  }),

  // Worker Dashboard
  getWorkerDashboard: () => request<{
    stats: {
      totalEarnings: number;
      thisMonth: number;
      pendingPayments: number;
      completedPaymentsCount: number;
      activeBookingsCount: number;
      applicationsCount: number;
    };
    applications: any[];
    bookings: Booking[];
    transactions: TransactionItem[];
  }>('/api/worker/dashboard'),

  verifyOtp: (bookingId: number, otp: string) => request<{ success: boolean; message: string; checkInTime?: string }>('/api/worker/checkin/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ bookingId, otp }),
  }),

  workerCheckout: (bookingId: number, data?: { hoursWorked?: string; notes?: string }) => request<{ success: boolean; message: string; checkoutTime?: string }>(`/api/worker/bookings/${bookingId}/checkout`, {
    method: 'POST',
    body: JSON.stringify(data || {}),
  }),

  workerDismissBooking: (bookingId: number) => request<{ success: boolean; message: string }>(`/api/worker/bookings/${bookingId}/dismiss`, {
    method: 'DELETE',
  }),

  workerDismissApplication: (applicationId: number) => request<{ success: boolean; message: string }>(`/api/worker/applications/${applicationId}/dismiss`, {
    method: 'DELETE',
  }),

  workerCleanupExpired: () => request<{ success: boolean; removedCount: number; message: string }>('/api/worker/cleanup-expired', {
    method: 'POST',
  }),

  // Reviews
  submitReview: (data: any) => request<{ review: ReviewItem; message: string }>('/api/reviews', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  getUserReviews: (userId: string) => request<ReviewItem[]>(`/api/reviews/${userId}`),

  // Notifications
  getNotifications: () => request<NotificationItem[]>('/api/notifications'),
  markNotificationRead: (id: number) => request<{ success: boolean }>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request<{ success: boolean }>('/api/notifications/read-all', { method: 'POST' }),

  // Admin
  getAdminData: () => request<{
    stats: any;
    users: User[];
    events: EventItem[];
    bookings: Booking[];
    payments: any[];
  }>('/api/admin/platform'),

  // Direct Chat (Organizer <-> Worker)
  getConversations: () => request<ConversationItem[]>('/api/chat/conversations'),
  getMessages: (otherUserId: string) => request<ChatMessage[]>(`/api/chat/messages/${otherUserId}`),
  sendMessage: (receiverId: string, message: string, bookingId?: number, eventId?: number) => request<{ success: boolean; message: ChatMessage }>('/api/chat/messages', {
    method: 'POST',
    body: JSON.stringify({ receiverId, message, bookingId, eventId }),
  }),
  markChatRead: (otherUserId: string) => request<{ success: boolean }>(`/api/chat/messages/${otherUserId}/read`, {
    method: 'PATCH',
  }),
  deleteChatMessage: (messageId: number) => request<{ success: boolean; message: string }>(`/api/chat/messages/${messageId}`, {
    method: 'DELETE',
  }),
  deleteConversation: (partnerId: string) => request<{ success: boolean; message: string }>(`/api/chat/conversations/${partnerId}`, {
    method: 'DELETE',
  }),

  // Platform Feedback
  submitFeedback: (data: {
    category: string;
    rating: number;
    message: string;
    contactEmail?: string;
    userId?: string;
    userName?: string;
    userRole?: string;
  }) => request<{ success: boolean; message: string; feedback?: any }>('/api/feedback', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getFeedbacks: () => request<any[]>('/api/feedback'),

  // Staffy AI Assistant
  askAiAssistant: (prompt: string, history: any[] = [], userRole = 'organizer', userName = 'User') => request<{ reply: string }>('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ prompt, history, userRole, userName }),
  }),
};
