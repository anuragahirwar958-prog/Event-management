import React, { useState } from 'react';
import { ShieldCheck, Clock, X, CheckCircle2, AlertCircle, RefreshCw, KeyRound, Copy, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api.ts';
import { Booking } from '../types/index.ts';

interface OtpCheckinModalProps {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
  userRole: 'organizer' | 'worker';
  onSuccess: () => void;
}

export const OtpCheckinModal: React.FC<OtpCheckinModalProps> = ({
  booking,
  isOpen,
  onClose,
  userRole,
  onSuccess,
}) => {
  const [otpInput, setOtpInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const [currentOtp, setCurrentOtp] = useState<string>(
    booking.checkin?.otpCodeDisplay || '583214'
  );

  if (!isOpen) return null;

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim().length !== 6) {
      setError('Please enter a 6-digit OTP code');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.verifyOtp(booking.id, otpInput.trim());
      if (res.success) {
        setVerifiedSuccess(true);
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
        }, 1800);
      }
    } catch (err: any) {
      setError(err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.regenerateOtp(booking.id);
      if (res.success) {
        setCurrentOtp(res.otp);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to regenerate OTP');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(currentOtp);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <KeyRound className="w-6 h-6 text-indigo-200" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">Worker OTP Check-in</h3>
              <p className="text-xs text-indigo-200 mt-0.5">Booking #{booking.bookingCode}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Event Summary Card */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-xl p-3.5 mb-5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <div className="font-semibold text-slate-800 dark:text-white text-sm">{booking.event?.title || 'Event Shift'}</div>
            <div className="flex items-center justify-between">
              <span>Date: <strong className="text-slate-700 dark:text-slate-200">{booking.workDate}</strong></span>
              <span>Timing: <strong className="text-slate-700 dark:text-slate-200">{booking.workTiming}</strong></span>
            </div>
            <div className="text-slate-500 dark:text-slate-400 truncate">Venue: {booking.event?.venue}</div>
          </div>

          {verifiedSuccess ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-emerald-800 dark:text-emerald-300">Check-in Verified!</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                You are now officially clocked in and marked as <strong>WORKING</strong>. Have a great shift!
              </p>
            </div>
          ) : userRole === 'organizer' ? (
            /* ORGANIZER VIEW: Display OTP to give to worker */
            <div className="space-y-5">
              <div className="text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Worker Verification OTP
                </p>
                <div className="bg-indigo-50 dark:bg-slate-800 border-2 border-indigo-200 dark:border-indigo-800 rounded-2xl py-4 px-6 inline-flex items-center justify-center gap-4 mx-auto shadow-inner">
                  <span className="font-mono text-4xl tracking-widest font-extrabold text-indigo-700 dark:text-indigo-400">
                    {currentOtp}
                  </span>
                  <button
                    onClick={copyToClipboard}
                    className="p-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-slate-700 rounded-lg transition"
                    title="Copy OTP"
                  >
                    {copied ? <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start space-x-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <strong className="block font-medium">How check-in works:</strong>
                  When worker <strong>{booking.worker?.name || 'Staff'}</strong> reaches your venue, provide them this 6-digit code. Once entered in their app, their status will immediately change to <strong>Checked In & Working</strong>.
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleRegenerate}
                  disabled={loading}
                  className="inline-flex items-center text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
                  Regenerate New Code
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            /* WORKER VIEW: Enter OTP provided by organizer */
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="text-center">
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
                  Please ask the Event Organizer (<strong>{booking.organizer?.name || 'Organizer'}</strong>) for your 6-digit Check-in OTP code.
                </p>
                <div className="flex justify-center">
                  <input
                    type="text"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="• • • • • •"
                    className="w-48 text-center font-mono text-3xl tracking-widest font-bold py-3 px-4 border-2 border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-indigo-600 dark:focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 rounded-xl outline-none transition"
                    autoFocus
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl flex items-center space-x-2">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Entering OTP verifies physical arrival and enables work timer tracking.</span>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || otpInput.length !== 6}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-md shadow-indigo-200 dark:shadow-none transition flex items-center justify-center space-x-1.5"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verify Check-in</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
