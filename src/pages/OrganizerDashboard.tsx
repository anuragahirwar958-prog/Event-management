import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  IndianRupee,
  Plus,
  KeyRound,
  Eye,
  Check,
  X,
  Star,
  Bookmark,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Search,
  Filter,
  LogOut,
  CreditCard,
  Sparkles,
  MessageSquare,
  Trash2,
  AlertTriangle,
  Terminal,
  Zap,
  FileText,
  Copy,
  Globe,
  ExternalLink,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Booking, EventApplication, EventItem, WorkerProfile } from '../types/index.ts';
import { OtpCheckinModal } from '../components/OtpCheckinModal.tsx';
import { CheckOutModal } from '../components/CheckOutModal.tsx';
import { PaymentModal } from '../components/PaymentModal.tsx';
import { ReviewModal } from '../components/ReviewModal.tsx';
import { WorkerProfileModal } from '../components/WorkerProfileModal.tsx';
import { PaymentHistoryModal } from '../components/PaymentHistoryModal.tsx';
import { AttendanceQrModal } from '../components/AttendanceQrModal.tsx';

interface OrganizerDashboardProps {
  onOpenCreateEvent: () => void;
  onNavigateToStaffSearch: () => void;
  initialSubTab?: string;
  onOpenChat?: (partnerId?: string) => void;
}

export const OrganizerDashboard: React.FC<OrganizerDashboardProps> = ({
  onOpenCreateEvent,
  onNavigateToStaffSearch,
  initialSubTab = 'overview',
  onOpenChat,
}) => {
  const [subTab, setSubTab] = useState<'overview' | 'events' | 'checkin' | 'applications' | 'hired' | 'payments'>(
    initialSubTab as any
  );
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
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
  } | null>(null);

  // Modals
  const [activeCheckinBooking, setActiveCheckinBooking] = useState<Booking | null>(null);
  const [activeCheckoutBooking, setActiveCheckoutBooking] = useState<Booking | null>(null);
  const [activeQr, setActiveQr] = useState<{ booking: Booking; mode: 'checkin' | 'checkout' } | null>(null);
  const [activePayBooking, setActivePayBooking] = useState<Booking | null>(null);
  const [activeReviewBooking, setActiveReviewBooking] = useState<Booking | null>(null);
  const [inspectWorker, setInspectWorker] = useState<{ worker: any; profile?: WorkerProfile } | null>(null);

  const [decisionLoading, setDecisionLoading] = useState<number | null>(null);
  const [deleteConfirmEvent, setDeleteConfirmEvent] = useState<any | null>(null);
  const [deletingEventId, setDeletingEventId] = useState<number | null>(null);
  const [cleaningUp, setCleaningUp] = useState(false);
  const [deleteToast, setDeleteToast] = useState<string | null>(null);
  const [paymentHistoryModalOpen, setPaymentHistoryModalOpen] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'razorpay' | 'escrow'>('all');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [copiedTxn, setCopiedTxn] = useState<string | null>(null);

  const isEventExpired = (evt: any) => {
    if (!evt) return false;
    if (evt.isExpired || evt.status === 'expired') return true;
    if (!evt.date) return false;
    try {
      const dateStr = String(evt.date).trim();
      let hours = 23;
      let minutes = 59;
      if (evt.endTime) {
        const timeStr = String(evt.endTime).trim().toLowerCase();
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
  };

  const handleDeleteEvent = async (eventId: number) => {
    setDeletingEventId(eventId);
    try {
      const res = await api.deleteEvent(eventId);
      if (res.success) {
        setDeleteToast(res.message || 'Event deleted and removed from all worker profiles!');
        setDeleteConfirmEvent(null);
        await loadDashboard();
        setTimeout(() => setDeleteToast(null), 3500);
      }
    } catch (err: any) {
      setDeleteToast(err.message || 'Failed to delete event');
      setTimeout(() => setDeleteToast(null), 3500);
    } finally {
      setDeletingEventId(null);
    }
  };

  const handleCleanupExpired = async () => {
    setCleaningUp(true);
    try {
      const res = await api.cleanupExpiredEvents();
      setDeleteToast(res.message || 'Expired events cleaned up and removed from all worker profiles!');
      await loadDashboard();
      setTimeout(() => setDeleteToast(null), 3500);
    } catch (err: any) {
      setDeleteToast(err.message || 'Failed to cleanup expired events');
      setTimeout(() => setDeleteToast(null), 3500);
    } finally {
      setCleaningUp(false);
    }
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.getOrganizerDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load organizer dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleApplication = async (appId: number, action: 'ACCEPT' | 'REJECT') => {
    setDecisionLoading(appId);
    try {
      await api.handleApplication(appId, action);
      await loadDashboard();
      setDeleteToast(action === 'ACCEPT' ? 'Applicant accepted & hired!' : 'Application rejected');
      setTimeout(() => setDeleteToast(null), 3000);
    } catch (err: any) {
      setDeleteToast(err.message || 'Action failed');
      setTimeout(() => setDeleteToast(null), 3500);
    } finally {
      setDecisionLoading(null);
    }
  };

  const handleConfirmCompletion = async (bookingId: number) => {
    try {
      await api.confirmWorkCompleted(bookingId);
      await loadDashboard();
      setDeleteToast('Work shift completed! Payout is ready for checkout.');
      setTimeout(() => setDeleteToast(null), 3500);
    } catch (err: any) {
      setDeleteToast(err.message || 'Failed to complete work');
      setTimeout(() => setDeleteToast(null), 3500);
    }
  };

  if (loading && !data) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
        <p className="text-xs text-slate-500 font-medium">Loading Organizer Control Deck...</p>
      </div>
    );
  }

  const stats = data?.stats || {
    totalEvents: 0,
    activeEvents: 0,
    completedEvents: 0,
    totalWorkersHired: 0,
    pendingApplications: 0,
    totalPayments: 0,
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Delete Event Toast Banner */}
      {deleteToast && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-2xl flex items-center justify-between shadow-sm animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-xs font-semibold">{deleteToast}</span>
          </div>
          <button onClick={() => setDeleteToast(null)}>
            <X className="w-4 h-4 text-emerald-700 hover:text-emerald-900" />
          </button>
        </div>
      )}

      {/* Top Banner & Quick Actions */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-colors">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/70 px-2.5 py-1 rounded-md">
            Organizer Command Center
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">Event Staffing & Operations Deck</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage public events, verify worker arrivals via secure OTP, approve applications, and disburse payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onNavigateToStaffSearch}
            className="px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition flex items-center gap-1.5"
          >
            <Users className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Search & Shortlist Staff</span>
          </button>
          <button
            onClick={onOpenCreateEvent}
            className="px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 dark:shadow-none rounded-xl transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Publish New Event</span>
          </button>
        </div>
      </div>

      {/* 6 Key Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Total Events</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 block">{stats.totalEvents}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <span className="text-[11px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider block">Active Events</span>
          <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1 block">{stats.activeEvents}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">Completed</span>
          <span className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 block">{stats.completedEvents}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Staff Hired</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 block">{stats.totalWorkersHired}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <span className="text-[11px] font-bold text-amber-500 dark:text-amber-400 uppercase tracking-wider block">Pending Apps</span>
          <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 block">{stats.pendingApplications}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Disbursed Pay</span>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 block">₹{stats.totalPayments}</span>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto scrollbar-none text-xs font-semibold">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'checkin', label: 'Worker Check-in (QR / OTP)', badge: data?.bookings.filter((b: any) => ((b.checkInStatus || b.booking?.checkInStatus) === 'PENDING')).length },
          { id: 'applications', label: 'Applications', badge: data?.pendingApplications.length },
          { id: 'hired', label: 'Hired Workers & Shifts', badge: data?.bookings.length },
          { id: 'events', label: 'My Events', badge: data?.events.length },
          { id: 'payments', label: 'Payment History' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id as any)}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <span>{tab.label}</span>
            {!!tab.badge && tab.badge > 0 && (
              <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                subTab === tab.id ? 'bg-white text-indigo-700' : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
              }`}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}

      {/* 1. WORKER CHECK-IN (OTP VERIFICATION) & HIRED WORKERS */}
      {(subTab === 'checkin' || subTab === 'hired' || subTab === 'overview') && (
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center space-x-2">
                <KeyRound className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-base text-slate-900">Worker Attendance, Check-In & Check-Out</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Scan worker QR for arrival check-in and end-of-shift check-out, then rate completed work and release payment.
              </p>
            </div>
          </div>

          {/* Quick Staff Check-Out & Payout Banner */}
          {data && data.bookings.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <LogOut className="w-5 h-5 text-rose-300" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-200">
                    Shift Check-Out
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {data.bookings.filter(b => (b as any).booking?.workStatus === 'WORKING' || (b as any).workStatus === 'WORKING').length} Staff Working • Click "Check Out Worker" to end shift
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3 sm:border-l sm:border-white/10 sm:pl-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                    Payment Checkout
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {data.bookings.filter(b => (b as any).booking?.bookingStatus === 'PAYMENT_PENDING' || (b as any).bookingStatus === 'PAYMENT_PENDING').length} Shifts Ready for Checkout & Payout
                  </div>
                </div>
              </div>
            </div>
          )}

          {data?.bookings.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
              No hired staff scheduled yet. Accept applicant workers to generate check-in codes.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
              {data?.bookings.map((rawB, idx) => {
                const b = (rawB as any).booking ? {
                  ...(rawB as any).booking,
                  worker: (rawB as any).worker,
                  workerProfile: (rawB as any).workerProfile,
                  event: (rawB as any).event,
                  checkin: (rawB as any).checkin,
                } : rawB;

                const isCheckedIn = b.checkInStatus === 'VERIFIED';
                const isWorking = b.workStatus === 'WORKING';
                const isCompleted = b.bookingStatus === 'COMPLETED' || b.bookingStatus === 'PAID';

                return (
                  <div key={b.id || b.bookingCode || `booking-${idx}`} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition">
                    <div className="flex items-center space-x-3">
                      <img
                        src={b.worker?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                        alt={b.worker?.name}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 dark:text-white text-sm">{b.worker?.name}</span>
                          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">#{b.bookingCode}</span>
                          {b.bookingStatus === 'PAID' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                              💰 Paid (₹{b.totalAmount})
                            </span>
                          ) : b.bookingStatus === 'PAYMENT_PENDING' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300">
                              🏁 Checked Out • Pay Pending
                            </span>
                          ) : isCheckedIn ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Checked In & Working
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                              <Clock className="w-3 h-3 mr-1" />
                              Check-in Pending
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 flex flex-wrap gap-2">
                          <span>Event: <strong className="text-slate-900 dark:text-slate-200">{b.event?.title}</strong></span>
                          <span>•</span>
                          <span>Shift: {b.workTiming}</span>
                          <span>•</span>
                          <span className="text-indigo-600 dark:text-indigo-400 font-medium">₹{b.paymentAmount}/day</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      {!isCheckedIn ? (
                        <button
                          onClick={() => setActiveCheckinBooking(b)}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition flex items-center gap-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Worker Check-in (Show OTP)</span>
                        </button>
                      ) : isWorking ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800/80">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-1.5"></span>
                            Working Active
                          </span>
                          <button
                            onClick={() => setActiveCheckoutBooking(b)}
                            className="px-3.5 py-1.5 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 animate-pulse"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Check Out Worker</span>
                          </button>
                        </div>
                      ) : null}

                      {b.bookingStatus === 'PAYMENT_PENDING' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            onClick={() => setActivePayBooking(b)}
                            className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-200 dark:shadow-none transition flex items-center gap-1.5 animate-pulse"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Checkout & Pay (₹{b.totalAmount})</span>
                          </button>

                          <a
                            href="https://dashboard.razorpay.com/app/payments"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm"
                            title={`Pay ${b.worker?.name || 'Worker'} on Razorpay.com Official Website`}
                          >
                            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span>Pay on Razorpay.com</span>
                            <ExternalLink className="w-3 h-3 text-blue-500" />
                          </a>
                        </div>
                      )}

                      {(b.workStatus === 'COMPLETED' || ['COMPLETED', 'PAYMENT_PENDING', 'PAID', 'WORK_COMPLETED'].includes(b.bookingStatus as any)) && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setActiveReviewBooking(b)}
                            className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-semibold text-xs rounded-xl transition flex items-center gap-1"
                          >
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            <span>Rate Worker</span>
                          </button>
                        </div>
                      )}

                      <button
                        onClick={() => setActiveQr({ booking: b, mode: isCheckedIn ? 'checkout' : 'checkin' })}
                        className="p-2 text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 rounded-xl transition flex items-center gap-1 text-xs font-semibold"
                        title="Scan worker attendance QR"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Scan {isCheckedIn ? 'Check-Out' : 'Check-In'} QR</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 2. PENDING APPLICATIONS */}
      {(subTab === 'applications' || subTab === 'overview') && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Worker Applications ({data?.pendingApplications.length || 0})</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Review candidate profiles, shortlist or hire workers directly for your events.</p>
            </div>
          </div>

          {data?.pendingApplications.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
              No pending applications. Public events broadcast automatically to eligible city workers.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data?.pendingApplications.map((rawApp, idx) => {
                const item = rawApp as any;
                const application = item.application || item;
                const worker = item.worker || {};
                const workerProfile = item.workerProfile;
                const event = item.event || {};

                let skills: string[] = [];
                try {
                  skills = JSON.parse(workerProfile?.skills || '[]');
                } catch {
                  skills = ['Event Staff'];
                }

                return (
                  <div key={application?.id || `app-${idx}`} className="bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <img
                            src={workerProfile?.profilePhoto || worker.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                            alt={worker.name}
                            className="w-12 h-12 rounded-xl object-cover"
                          />
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm">{worker.name}</h4>
                            <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="flex items-center text-amber-500 font-semibold">
                                <Star className="w-3.5 h-3.5 fill-amber-400 mr-0.5" />
                                {workerProfile?.rating || 4.9}
                              </span>
                              <span>•</span>
                              <span>{workerProfile?.completedEventsCount || 20}+ Events</span>
                              <span>•</span>
                              <span>{workerProfile?.city || 'Bhopal'}</span>
                            </div>
                          </div>
                        </div>

                        <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 rounded-md">
                          For: {event.title}
                        </span>
                      </div>

                      {/* Note */}
                      <p className="text-xs text-slate-600 dark:text-slate-300 italic bg-white dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 mt-3">
                        "{application.note || 'Ready to support on shift.'}"
                      </p>

                      {/* Skills */}
                      <div className="flex flex-wrap gap-1 mt-2.5">
                        {skills.slice(0, 3).map((sk: string, i: number) => (
                          <span key={`${sk}-${i}`} className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
                      <button
                        onClick={() => setInspectWorker({ worker, profile: workerProfile })}
                        className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Profile</span>
                      </button>

                      <div className="flex items-center space-x-1.5">
                        <button
                          disabled={decisionLoading === application.id}
                          onClick={() => handleApplication(application.id, 'REJECT')}
                          className="px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-xl transition"
                        >
                          Reject
                        </button>
                        <button
                          disabled={decisionLoading === application.id}
                          onClick={() => handleApplication(application.id, 'ACCEPT')}
                          className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Accept & Hire</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. MY EVENTS LIST */}
      {(subTab === 'events' || subTab === 'overview') && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">My Published Events ({data?.events.length || 0})</h3>
            <button
              onClick={onOpenCreateEvent}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Publish Event</span>
            </button>
          </div>

          {/* Expired Events Banner */}
          {(() => {
            const expiredList = data?.events.filter(e => isEventExpired(e)) || [];
            if (expiredList.length === 0) return null;
            return (
              <div className="p-4 bg-amber-50/80 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in duration-200">
                <div className="flex items-center space-x-2.5 text-amber-900 dark:text-amber-200">
                  <div className="w-8 h-8 rounded-xl bg-amber-200/80 dark:bg-amber-900/60 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-amber-700 dark:text-amber-300" />
                  </div>
                  <div>
                    <span className="font-bold block text-sm">
                      {expiredList.length} Event{expiredList.length > 1 ? 's' : ''} have ended (Time Over)
                    </span>
                    <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                      Delete expired events to automatically clear them from public listings and all worker profiles.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCleanupExpired}
                  disabled={cleaningUp}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold rounded-xl shadow-sm transition flex items-center gap-1.5 shrink-0 self-end sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{cleaningUp ? 'Cleaning...' : `Auto-Delete Expired (${expiredList.length})`}</span>
                </button>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data?.events.map((evt, idx) => {
              const expired = isEventExpired(evt);
              return (
                <div key={evt.id || `evt-${idx}`} className={`border rounded-2xl overflow-hidden flex flex-col justify-between transition ${
                  expired
                    ? 'border-amber-300 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'
                }`}>
                  <div className="h-32 relative overflow-hidden">
                    <img src={evt.imageUrl || 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=500&auto=format&fit=crop&q=80'} alt={evt.title} className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold rounded">
                      {evt.category}
                    </span>
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      {expired ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-600 text-white shadow-sm flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>Time Over</span>
                        </span>
                      ) : (
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          evt.isPublic ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-white'
                        }`}>
                          {evt.isPublic ? 'Public' : 'Private'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{evt.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{evt.venue}, {evt.city}</p>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-2 space-y-1">
                        <div>Date: <strong className="text-slate-800 dark:text-slate-200">{evt.date}</strong> {evt.startTime && `(${evt.startTime} - ${evt.endTime})`}</div>
                        <div>Staff Hired: <strong className="text-indigo-600 dark:text-indigo-400">{evt.hiredWorkersCount}</strong> / {evt.requiredWorkersCount}</div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">₹{evt.workerSalary}/day</span>
                        <span className={`font-semibold capitalize block text-[10px] ${expired ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
                          {expired ? '⏰ Time Over (Expired)' : evt.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmEvent(evt)}
                        className={`px-2.5 py-1.5 rounded-xl transition flex items-center gap-1 text-[11px] font-semibold ${
                          expired
                            ? 'text-white bg-rose-600 hover:bg-rose-700 shadow-sm'
                            : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60'
                        }`}
                        title="Delete this event and remove from worker profiles"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{expired ? 'Delete Expired' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. PAYMENT & TRANSACTION LEDGER */}
      {subTab === 'payments' && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                  Disbursed Payments & Razorpay Sandbox Ledger
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300">
                  ⚡ Test Sandbox
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Complete record of worker shift payments processed via Razorpay Test Mode and standard escrow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://dashboard.razorpay.com/app/payments"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl shadow-sm transition flex items-center gap-1.5"
                title="Open Razorpay.com Official Website in new tab"
              >
                <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Razorpay.com Website</span>
                <ExternalLink className="w-3 h-3 text-blue-400" />
              </a>

              <button
                type="button"
                onClick={() => setPaymentHistoryModalOpen(true)}
                className="px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-sm transition flex items-center gap-1.5"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Payment History & Console</span>
              </button>
            </div>
          </div>

          {/* Filter Pills & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-1.5 overflow-x-auto scrollbar-none">
              <button
                type="button"
                onClick={() => setPaymentFilter('all')}
                className={`px-3 py-1.5 rounded-xl font-bold transition ${
                  paymentFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                All Records ({data?.payments.length || 0})
              </button>

              <button
                type="button"
                onClick={() => setPaymentFilter('razorpay')}
                className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1 ${
                  paymentFilter === 'razorpay'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-blue-700 dark:text-blue-400 bg-blue-50/60 dark:bg-blue-950/40 hover:bg-blue-100'
                }`}
              >
                <span>⚡ Razorpay Test Sandbox ({data?.payments.filter(p => p.isTestMode || p.transactionRef?.startsWith('pay_test_') || p.paymentGateway?.includes('Razorpay') || p.paymentMethod?.includes('Razorpay')).length || 0})</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentFilter('escrow')}
                className={`px-3 py-1.5 rounded-xl font-bold transition ${
                  paymentFilter === 'escrow'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Standard Escrow ({data?.payments.filter(p => !p.isTestMode && !p.transactionRef?.startsWith('pay_test_') && !p.paymentGateway?.includes('Razorpay') && !p.paymentMethod?.includes('Razorpay')).length || 0})
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search Txn ID, staff..."
                value={paymentSearch}
                onChange={e => setPaymentSearch(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {data?.payments.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-2xl space-y-2">
              <CreditCard className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">No payment disbursements yet</p>
              <p className="text-[11px] text-slate-400">
                Staff payments are processed after completing shift checkout.
              </p>
              <button
                type="button"
                onClick={() => setPaymentHistoryModalOpen(true)}
                className="mt-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition"
              >
                Open Razorpay Sandbox Console
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
              {data?.payments
                .filter(p => {
                  const isTest = p.isTestMode || p.transactionRef?.startsWith('pay_test_') || p.paymentGateway?.includes('Razorpay') || p.paymentMethod?.includes('Razorpay');
                  if (paymentFilter === 'razorpay' && !isTest) return false;
                  if (paymentFilter === 'escrow' && isTest) return false;
                  if (paymentSearch) {
                    const q = paymentSearch.toLowerCase();
                    const ref = (p.transactionRef || p.transactionReference || '').toLowerCase();
                    const worker = (p.worker?.name || '').toLowerCase();
                    const method = (p.paymentMethod || '').toLowerCase();
                    return ref.includes(q) || worker.includes(q) || method.includes(q);
                  }
                  return true;
                })
                .map((p, idx) => {
                  const isTest = p.isTestMode || p.transactionRef?.startsWith('pay_test_') || p.paymentGateway?.includes('Razorpay') || p.paymentMethod?.includes('Razorpay');
                  const ref = p.transactionRef || p.transactionReference || `pay_test_${p.id}`;

                  return (
                    <div key={p.id || ref || `payment-${idx}`} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition">
                      <div className="flex items-start space-x-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isTest ? 'bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400' : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {isTest ? <Zap className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                        </div>

                        <div>
                          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                            <span className="font-mono font-bold text-slate-900 dark:text-white text-xs">
                              Ref #{ref}
                            </span>
                            {isTest ? (
                              <span className="inline-flex items-center px-2 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                ⚡ Razorpay Test Sandbox
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                                Escrow Settlement
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(ref);
                                setCopiedTxn(ref);
                                setTimeout(() => setCopiedTxn(null), 2000);
                              }}
                              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-0.5"
                              title="Copy transaction ID"
                            >
                              {copiedTxn === ref ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>

                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap gap-2">
                            <span>Recipient: <strong className="text-slate-800 dark:text-slate-200">{p.worker?.name || 'Staff Member'}</strong></span>
                            <span>•</span>
                            <span>Method: {p.paymentMethod}</span>
                            <span>•</span>
                            <span className="text-slate-400 dark:text-slate-500 text-[11px]">{new Date(p.paidAt).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-3 self-end md:self-center">
                        <div className="text-left md:text-right">
                          <span className="font-extrabold text-base text-slate-900 dark:text-white block">
                            ₹{p.totalAmount}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Status: {p.status || 'PAID'}
                          </span>
                        </div>

                        {isTest && (
                          <a
                            href="https://dashboard.razorpay.com/app/payments"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 rounded-xl transition flex items-center gap-1 border border-blue-200 dark:border-blue-800/80"
                            title="Inspect on Razorpay.com Website"
                          >
                            <Globe className="w-3 h-3" />
                            <span className="hidden sm:inline">Razorpay</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => setPaymentHistoryModalOpen(true)}
                          className="px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-xl transition flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {/* MODALS */}
      {activeCheckinBooking && (
        <OtpCheckinModal
          booking={activeCheckinBooking}
          isOpen={!!activeCheckinBooking}
          onClose={() => setActiveCheckinBooking(null)}
          userRole="organizer"
          onSuccess={() => {
            loadDashboard();
            setActiveCheckinBooking(null);
          }}
        />
      )}

      {activeCheckoutBooking && (
        <CheckOutModal
          booking={activeCheckoutBooking}
          isOpen={!!activeCheckoutBooking}
          onClose={() => setActiveCheckoutBooking(null)}
          userRole="organizer"
          onSuccess={() => {
            loadDashboard();
            setActiveCheckoutBooking(null);
          }}
          onProceedToPayment={(b) => {
            setActiveCheckoutBooking(null);
            setActivePayBooking(b);
          }}
        />
      )}

      {activePayBooking && (
        <PaymentModal
          booking={activePayBooking}
          isOpen={!!activePayBooking}
          onClose={() => setActivePayBooking(null)}
          onSuccess={() => {
            loadDashboard();
            setActivePayBooking(null);
          }}
        />
      )}

      {activeQr && (
        <AttendanceQrModal booking={activeQr.booking} mode={activeQr.mode} role="organizer" isOpen={!!activeQr} onClose={() => setActiveQr(null)} onSuccess={() => { loadDashboard(); setActiveQr(null); }} />
      )}

      {activeReviewBooking && (
        <ReviewModal
          booking={activeReviewBooking}
          isOpen={!!activeReviewBooking}
          onClose={() => setActiveReviewBooking(null)}
          reviewerRole="organizer"
          onSuccess={() => {
            loadDashboard();
            setActiveReviewBooking(null);
          }}
        />
      )}

      {inspectWorker && (
        <WorkerProfileModal
          worker={inspectWorker.worker}
          profile={inspectWorker.profile}
          isOpen={!!inspectWorker}
          onClose={() => setInspectWorker(null)}
        />
      )}

      {/* Delete Event Confirmation Modal */}
      {deleteConfirmEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-slate-900 dark:text-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">Delete Event?</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-800 dark:text-slate-200">"{deleteConfirmEvent.title}"</strong>?
                This will delete the event and automatically remove it from public listings, staff rosters, and all worker profiles and applications.
              </p>
            </div>
            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmEvent(null)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingEventId === deleteConfirmEvent.id}
                onClick={() => handleDeleteEvent(deleteConfirmEvent.id)}
                className="flex-1 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
              >
                {deletingEventId === deleteConfirmEvent.id ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment History & Razorpay Sandbox Modal */}
      {paymentHistoryModalOpen && (
        <PaymentHistoryModal
          isOpen={paymentHistoryModalOpen}
          onClose={() => {
            setPaymentHistoryModalOpen(false);
            loadDashboard();
          }}
          initialTab={paymentFilter === 'razorpay' ? 'razorpay' : 'all'}
        />
      )}
    </div>
  );
};
