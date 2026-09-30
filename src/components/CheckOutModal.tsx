import React, { useState } from 'react';
import { LogOut, Clock, CheckCircle2, AlertCircle, IndianRupee, ShieldCheck, CreditCard, Sparkles, X, Loader2, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api.ts';
import { Booking } from '../types/index.ts';

interface CheckOutModalProps {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
  userRole: 'organizer' | 'worker';
  onSuccess: () => void;
  onProceedToPayment?: (booking: Booking) => void;
}

export const CheckOutModal: React.FC<CheckOutModalProps> = ({
  booking,
  isOpen,
  onClose,
  userRole,
  onSuccess,
  onProceedToPayment,
}) => {
  const [hoursWorked, setHoursWorked] = useState('8');
  const [shiftNotes, setShiftNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedSuccess, setCompletedSuccess] = useState(false);

  if (!isOpen) return null;

  const workerPay = Number(booking.paymentAmount || 800);
  const platformFee = Number(booking.platformFee || 40);
  const totalAmount = Number(booking.totalAmount || (workerPay + platformFee));

  const handleWorkerCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.workerCheckout(booking.id, {
        hoursWorked,
        notes: shiftNotes.trim() || 'Worker clocked out and completed shift.',
      });
      if (res.success) {
        setCompletedSuccess(true);
        try {
          confetti({
            particleCount: 90,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {}
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || 'Check-out failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrganizerConfirmCheckout = async (proceedToPay: boolean) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.confirmWorkCompleted(booking.id, {
        hoursWorked,
        completionNotes: shiftNotes.trim() || 'Shift completed satisfactorily and confirmed by Organizer.',
      });
      if (res.success) {
        setCompletedSuccess(true);
        try {
          confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {}

        setTimeout(() => {
          onSuccess();
          onClose();
          if (proceedToPay && onProceedToPayment) {
            // Update booking status in local copy
            const updatedBooking: Booking = {
              ...booking,
              bookingStatus: 'PAYMENT_PENDING',
              workStatus: 'COMPLETED',
              paymentStatus: 'PENDING',
            };
            onProceedToPayment(updatedBooking);
          }
        }, proceedToPay ? 600 : 1800);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to complete check-out.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-indigo-700 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-md">
              <LogOut className="w-6 h-6 text-rose-100" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">
                {userRole === 'worker' ? 'Shift Check-Out (Clock Out)' : 'Worker Shift Check-Out & Sign-off'}
              </h3>
              <p className="text-xs text-rose-100 mt-0.5">
                Booking #{booking.bookingCode} • {booking.event?.title || 'Event Shift'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {completedSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-2xl font-black text-slate-900 dark:text-white">
                {userRole === 'worker' ? 'Shift Check-Out Successful!' : 'Check-Out Verified!'}
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
                {userRole === 'worker'
                  ? `Your shift has officially ended. Remuneration of ₹${workerPay} is queued for organizer settlement.`
                  : `Worker shift marked as completed (${hoursWorked} hrs). Ready for payment release.`}
              </p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-full text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Attendance Logged & Ledger Updated</span>
              </div>
            </div>
          ) : userRole === 'worker' ? (
            /* WORKER CHECK-OUT FORM */
            <form onSubmit={handleWorkerCheckout} className="space-y-4">
              {/* Event & Shift Summary */}
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Shift Overview</span>
                  <span className="inline-flex items-center text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1.5"></span>
                    Currently Working
                  </span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">{booking.event?.title}</div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-700/80">
                  <div>Date: <strong className="text-slate-800 dark:text-slate-200">{booking.workDate}</strong></div>
                  <div>Scheduled: <strong className="text-slate-800 dark:text-slate-200">{booking.workTiming}</strong></div>
                  <div>Organizer: <strong className="text-slate-800 dark:text-slate-200">{booking.organizer?.name}</strong></div>
                  <div>Venue: <strong className="text-slate-800 dark:text-slate-200 truncate block">{booking.event?.venue}</strong></div>
                </div>
              </div>

              {/* Pay Preview Card */}
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 block">Your Day Salary / Remuneration</span>
                  <span className="text-2xl font-black text-emerald-900 dark:text-white">₹{workerPay.toLocaleString('en-IN')}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold block uppercase tracking-wider">Payment Mode</span>
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/60 px-2 py-0.5 rounded-lg">
                    Direct Bank / UPI
                  </span>
                </div>
              </div>

              {/* Shift Hours Worked */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Hours Worked on Shift
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {['4', '6', '8', '10'].map((hrs) => (
                    <button
                      type="button"
                      key={hrs}
                      onClick={() => setHoursWorked(hrs)}
                      className={`py-2 text-xs font-bold rounded-xl border transition ${
                        hoursWorked === hrs
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
                      }`}
                    >
                      {hrs} Hours
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="24"
                  value={hoursWorked}
                  onChange={(e) => setHoursWorked(e.target.value)}
                  placeholder="Or enter custom hours"
                  className="w-full text-xs py-2 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>

              {/* Shift Work Summary Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Shift Work Summary / Handover Note (Optional)
                </label>
                <textarea
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Stage setup and crowd coordination completed smoothly. Left venue with organizer sign-off."
                  className="w-full text-xs p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-rose-500 outline-none resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 disabled:opacity-50 rounded-xl shadow-md shadow-rose-200 dark:shadow-none transition flex items-center justify-center space-x-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Clocking Out...</span>
                    </>
                  ) : (
                    <>
                      <LogOut className="w-4 h-4" />
                      <span>Confirm Shift Check-Out</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* ORGANIZER CHECK-OUT & PAY FORM */
            <div className="space-y-4">
              {/* Worker Profile Summary */}
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex items-center space-x-3.5">
                <img
                  src={booking.worker?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                  alt={booking.worker?.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate">{booking.worker?.name || 'Staff Member'}</h4>
                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">#{booking.bookingCode}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{booking.event?.title}</p>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-0.5">
                    Timing: {booking.workTiming} • Shift Date: {booking.workDate}
                  </div>
                </div>
              </div>

              {/* Settlement Calculation Breakdown */}
              <div className="bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-indigo-900 dark:text-indigo-200">
                  <span>Worker Daily Remuneration ({hoursWorked} hrs)</span>
                  <span className="font-bold">₹{workerPay.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-indigo-700 dark:text-indigo-300">
                  <span>Platform Protection & Escrow Fee</span>
                  <span>₹{platformFee}</span>
                </div>
                <div className="pt-2 border-t border-indigo-200/80 dark:border-indigo-800 flex items-center justify-between text-sm font-bold text-indigo-950 dark:text-white">
                  <span>Total Payout Settlement</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-black text-base">₹{totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Shift Hours Confirm */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Confirmed Shift Hours</label>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">Standard: 8 hours</span>
                </div>
                <div className="flex gap-2">
                  {['4', '6', '8', '10'].map((hrs) => (
                    <button
                      type="button"
                      key={hrs}
                      onClick={() => setHoursWorked(hrs)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-xl border transition ${
                        hoursWorked === hrs
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
                      }`}
                    >
                      {hrs}h
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Organizer Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Organizer Feedback / Sign-off Notes (Optional)
                </label>
                <textarea
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Excellent punctuality, handled backstage coordination properly."
                  className="w-full text-xs p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Dual Organizer Actions */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleOrganizerConfirmCheckout(true)}
                  className="w-full py-3 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 disabled:opacity-50 rounded-xl shadow-lg shadow-emerald-200 dark:shadow-none transition flex items-center justify-center space-x-2"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>Check Out & Pay Now (₹{totalAmount.toLocaleString('en-IN')})</span>
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </>
                  )}
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleOrganizerConfirmCheckout(false)}
                    className="flex-1 py-2.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition flex items-center justify-center space-x-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Check Out Only (Pay Later)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
