import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  IndianRupee,
  CheckCircle2,
  KeyRound,
  CreditCard,
  Star,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  Landmark,
  ArrowUpRight,
  LogOut,
  MessageSquare,
  Globe,
  ExternalLink,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Booking, TransactionItem } from '../types/index.ts';
import { OtpCheckinModal } from '../components/OtpCheckinModal.tsx';
import { CheckOutModal } from '../components/CheckOutModal.tsx';
import { ReviewModal } from '../components/ReviewModal.tsx';
import { BankTransferModal } from '../components/BankTransferModal.tsx';
import { AttendanceQrModal } from '../components/AttendanceQrModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface WorkerDashboardProps {
  onNavigateToEvents: () => void;
  initialSubTab?: string;
  onOpenChat?: (partnerId?: string) => void;
}

export const WorkerDashboard: React.FC<WorkerDashboardProps> = ({
  onNavigateToEvents,
  initialSubTab = 'overview',
  onOpenChat,
}) => {
  const { user } = useAuth();
  const [subTab, setSubTab] = useState<'overview' | 'bookings' | 'applications' | 'earnings'>(
    initialSubTab as any
  );
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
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
  } | null>(null);

  // Modals
  const [activeCheckinBooking, setActiveCheckinBooking] = useState<Booking | null>(null);
  const [activeCheckoutBooking, setActiveCheckoutBooking] = useState<Booking | null>(null);
  const [activeQr, setActiveQr] = useState<{ booking: Booking; mode: 'checkin' | 'checkout' } | null>(null);
  const [activeReviewBooking, setActiveReviewBooking] = useState<Booking | null>(null);
  const [bankTransferModalOpen, setBankTransferModalOpen] = useState(false);
  const [transferToast, setTransferToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getWorkerDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load worker dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading && !data) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
        <p className="text-xs text-slate-500 font-medium">Loading Worker Dashboard & Earnings...</p>
      </div>
    );
  }

  const stats = data?.stats || {
    totalEarnings: 0,
    thisMonth: 0,
    pendingPayments: 0,
    completedPaymentsCount: 0,
    activeBookingsCount: 0,
    applicationsCount: 0,
  };

  const handleBankTransferSuccess = (transferredAmount: number) => {
    setTransferToast(`₹${transferredAmount} successfully transferred to your Bank/UPI account!`);
    loadData();
    setTimeout(() => {
      setTransferToast(null);
    }, 5000);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Transfer success toast banner */}
      {transferToast && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-2xl flex items-center justify-between shadow-sm animate-in fade-in">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{transferToast}</span>
          </div>
          <button onClick={() => setTransferToast(null)} className="text-emerald-700 dark:text-emerald-300 font-bold text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-colors">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-md">
            Staff Portal & Earnings Hub
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">My Shifts, Check-in & Earnings</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Verify attendance with your 6-digit OTP upon venue arrival, track live shifts, and receive direct bank payouts.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setBankTransferModalOpen(true)}
            className="flex-1 md:flex-none px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 shadow-md shadow-emerald-900/20 rounded-xl transition flex items-center justify-center gap-1.5"
          >
            <Landmark className="w-4 h-4" />
            <span>Withdraw to Bank</span>
          </button>

          <button
            onClick={onNavigateToEvents}
            className="flex-1 md:flex-none px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Browse Available Gigs</span>
          </button>
        </div>
      </div>

      {/* Earnings Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
              <span className="text-xs font-bold uppercase tracking-wider">Total Earnings</span>
              <IndianRupee className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-2xl font-black text-slate-900 dark:text-white mt-2 block">
              ₹{stats.totalEarnings.toLocaleString('en-IN')}
            </span>
          </div>

          <button
            onClick={() => setBankTransferModalOpen(true)}
            className="mt-3 text-left text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 flex items-center gap-1 group"
          >
            <span>Transfer to Bank / UPI</span>
            <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">This Month</span>
            <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <span className="text-2xl font-black text-slate-900 dark:text-white mt-2 block">
            ₹{stats.thisMonth.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">Current billing period</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Pending Payout</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2 block">
            ₹{stats.pendingPayments.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">Awaiting organizer release</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Active Shifts</span>
            <CheckCircle2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <span className="text-2xl font-black text-purple-700 dark:text-purple-400 mt-2 block">
            {stats.activeBookingsCount}
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">Confirmed bookings</span>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto scrollbar-none text-xs font-semibold">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'bookings', label: 'My Bookings & Check-in', badge: data?.bookings.length },
          { id: 'applications', label: 'My Applications', badge: data?.applications.length },
          { id: 'earnings', label: 'Payout History & Ledger' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id as any)}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
            }`}
          >
            <span>{tab.label}</span>
            {!!tab.badge && tab.badge > 0 && (
              <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                subTab === tab.id ? 'bg-white text-indigo-700' : 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300'
              }`}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 1. MY BOOKINGS & SHIFTS */}
      {(subTab === 'bookings' || subTab === 'overview') && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Confirmed Event Bookings & Shift Check-in</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                When you arrive at the venue, get the 6-digit OTP code from your event organizer to clock in.
              </p>
            </div>
          </div>

          {data?.bookings.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 space-y-3">
              <Calendar className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">You don't have any event bookings yet.</p>
              <button
                onClick={onNavigateToEvents}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition"
              >
                Apply to Public Events
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {data?.bookings.map((rawB, idx) => {
                const b = (rawB as any).booking ? {
                  ...(rawB as any).booking,
                  event: (rawB as any).event,
                  organizer: (rawB as any).organizer,
                  checkin: (rawB as any).checkin,
                } : rawB;

                const isCheckedIn = b.checkInStatus === 'VERIFIED';
                const isWorking = b.workStatus === 'WORKING';
                const isCompleted = b.workStatus === 'COMPLETED' || b.bookingStatus === 'COMPLETED';
                const isPaid = b.paymentStatus === 'PAID';

                // If event was deleted by organizer, do not display in worker profile
                if (!b.event || !b.event.title) return null;

                return (
                  <div
                    key={b.id || b.bookingCode || `worker-booking-${idx}`}
                    className="p-5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-base text-slate-900 dark:text-white">{b.event?.title}</h4>
                        <span className="text-xs font-mono text-slate-400 dark:text-slate-500">#{b.bookingCode}</span>

                        {isPaid ? (
                          <div className="flex items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                              💰 ₹{b.paymentAmount} Paid
                            </span>
                            <a
                              href="https://dashboard.razorpay.com/app/payments"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 border border-blue-200 dark:border-blue-800 flex items-center gap-1 transition"
                              title="Verified on Razorpay.com Official Website"
                            >
                              <Globe className="w-2.5 h-2.5 text-blue-600 dark:text-blue-400" />
                              <span>Razorpay Website</span>
                              <ExternalLink className="w-2 h-2" />
                            </a>
                          </div>
                        ) : isCompleted ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                            Shift Finished • Payout Pending
                          </span>
                        ) : isWorking ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-1"></span>
                            🟢 Clocked In & Working
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                            Arrival OTP Verification Needed
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <div>Date: <strong className="text-slate-800 dark:text-slate-200">{b.workDate}</strong></div>
                        <div>Timing: <strong className="text-slate-800 dark:text-slate-200">{b.workTiming}</strong></div>
                        <div>Remuneration: <strong className="text-emerald-700 dark:text-emerald-400 font-bold">₹{b.paymentAmount}/day</strong></div>
                        <div className="sm:col-span-2 truncate text-slate-500 dark:text-slate-400">
                          Venue: {b.event?.venue}, {b.event?.city}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          Organizer: <strong className="text-slate-700 dark:text-slate-300">{b.organizer?.name}</strong>
                        </div>
                      </div>

                      {/* Working Status Highlight */}
                      {isWorking && (
                        <div className="p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-900 dark:text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center space-x-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                            <span>
                              <strong>Shift in Progress:</strong> You are clocked in. When your work is done, click Check-Out.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveCheckoutBooking(b)}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 shrink-0"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Check Out Shift</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end md:self-center">
                      {!isCheckedIn ? (
                        <button
                          onClick={() => setActiveCheckinBooking(b)}
                          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-200 dark:shadow-none transition flex items-center gap-2 animate-pulse"
                        >
                          <KeyRound className="w-4 h-4" />
                          <span>Enter Check-in OTP</span>
                        </button>
                      ) : isPaid ? (
                        <div className="flex items-center gap-1.5">
                          <a
                            href="https://dashboard.razorpay.com/app/payments"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm"
                            title="Inspect payment receipt on Razorpay.com Official Website"
                          >
                            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span>Razorpay Website</span>
                            <ExternalLink className="w-3 h-3 text-blue-500" />
                          </a>

                          <button
                            onClick={() => setActiveReviewBooking(b)}
                            className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-bold text-xs rounded-xl transition flex items-center gap-1"
                          >
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            <span>Rate</span>
                          </button>
                        </div>
                      ) : isWorking ? (
                        <button
                          onClick={() => setActiveCheckoutBooking(b)}
                          className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-200 dark:shadow-none transition flex items-center gap-2 animate-pulse"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Clock Out (Check-out)</span>
                        </button>
                      ) : (
                        <div className="text-xs text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>Checked Out • Awaiting Pay</span>
                        </div>
                      )}

                      <button
                        onClick={() => setActiveQr({ booking: b, mode: isWorking ? 'checkout' : 'checkin' })}
                        className="px-3 py-2 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 rounded-xl text-xs font-bold flex items-center gap-1.5"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>{isWorking ? 'Show Check-Out QR' : 'Show Check-In QR'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 2. MY APPLICATIONS */}
      {(subTab === 'applications' || subTab === 'overview') && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Submitted Event Applications ({data?.applications.length || 0})</h3>

          {data?.applications.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
              You haven't submitted any event applications yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
              {data?.applications.map((rawApp, idx) => {
                const item = rawApp as any;
                const application = item.application || item;
                const event = item.event || {};
                const organizer = item.organizer || {};

                // If event was deleted by organizer, do not display in worker applications
                if (!event || !event.title) return null;

                return (
                  <div key={application?.id || `app-${idx}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">{event.title}</h4>
                      <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span>{event.date}</span>
                        <span>•</span>
                        <span>{event.venue}, {event.city}</span>
                        <span>•</span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">₹{event.workerSalary}/day</span>
                      </div>
                      {application.note && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 italic">"{application.note}"</p>
                      )}
                    </div>

                    <span className={`self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold ${
                      application.status === 'ACCEPTED'
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                        : application.status === 'REJECTED'
                        ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                        : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                    }`}>
                      {application.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. PAYOUT HISTORY & TRANSACTION LEDGER */}
      {(subTab === 'earnings' || subTab === 'overview') && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Payout History & Ledger</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Transparent double-entry ledger of all shift earnings and direct bank payouts.
              </p>
            </div>
            <button
              onClick={() => setBankTransferModalOpen(true)}
              className="self-start sm:self-auto px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Initiate Bank Transfer</span>
            </button>
          </div>

          {data?.transactions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
              No transactions yet. Complete shifts and receive payouts directly from event organizers.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
              {data?.transactions.map((t, idx) => (
                <div key={t.id || `trans-${idx}`} className="p-4 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 transition">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-800 dark:text-slate-200 text-sm">{t.description}</div>
                    <div className="text-slate-400 dark:text-slate-500 text-[10px]">{new Date(t.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-emerald-600 dark:text-emerald-400 text-base block">+₹{t.amount}</span>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                        {t.status}
                      </span>
                      <a
                        href="https://dashboard.razorpay.com/app/payments"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                        title="View on Razorpay.com Official Website"
                      >
                        <Globe className="w-2.5 h-2.5" />
                        <span>Razorpay.com</span>
                        <ExternalLink className="w-2 h-2" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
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
          userRole="worker"
          onSuccess={() => {
            loadData();
            setActiveCheckinBooking(null);
          }}
        />
      )}

      {activeCheckoutBooking && (
        <CheckOutModal
          booking={activeCheckoutBooking}
          isOpen={!!activeCheckoutBooking}
          onClose={() => setActiveCheckoutBooking(null)}
          userRole="worker"
          onSuccess={() => {
            loadData();
            setActiveCheckoutBooking(null);
          }}
        />
      )}

      {activeReviewBooking && (
        <ReviewModal
          booking={activeReviewBooking}
          isOpen={!!activeReviewBooking}
          onClose={() => setActiveReviewBooking(null)}
          reviewerRole="worker"
          onSuccess={() => {
            loadData();
            setActiveReviewBooking(null);
          }}
        />
      )}

      {activeQr && (
        <AttendanceQrModal booking={activeQr.booking} mode={activeQr.mode} role="worker" isOpen={!!activeQr} onClose={() => setActiveQr(null)} onSuccess={loadData} />
      )}

      {/* Bank Transfer Modal */}
      <BankTransferModal
        isOpen={bankTransferModalOpen}
        onClose={() => setBankTransferModalOpen(false)}
        availableBalance={stats.totalEarnings > 0 ? stats.totalEarnings : 1200}
        workerName={user?.name || 'Rahul Kumar'}
        onSuccess={handleBankTransferSuccess}
      />
    </div>
  );
};
