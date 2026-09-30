import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  QrCode, 
  Building, 
  CheckCircle2, 
  Shield, 
  X, 
  Loader2, 
  ArrowRight, 
  Zap, 
  Check, 
  ExternalLink, 
  Globe, 
  Info,
  KeyRound,
  Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api.ts';
import { Booking } from '../types/index.ts';

interface PaymentModalProps {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  booking,
  isOpen,
  onClose,
  onSuccess,
}) => {
  // Gateway mode: 'razorpay_test' vs 'standard_escrow'
  const [isTestMode, setIsTestMode] = useState<boolean>(true);
  const [method, setMethod] = useState<'Razorpay Standard Checkout' | 'Razorpay Website Link' | 'UPI' | 'Cards / NetBanking'>('Razorpay Standard Checkout');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txnRef, setTxnRef] = useState('');

  // Custom Razorpay Key ID
  const [razorpayKey, setRazorpayKey] = useState<string>(() => {
    return localStorage.getItem('eventstaff_rzp_key') || 'rzp_test_1DP5mmOlF5G5ag';
  });
  const [showKeySettings, setShowKeySettings] = useState(false);

  // Manual payment reference confirmation for Razorpay website payment
  const [externalPaymentId, setExternalPaymentId] = useState('');
  const [waitingExternalPay, setWaitingExternalPay] = useState(false);

  useEffect(() => {
    if (razorpayKey) {
      localStorage.setItem('eventstaff_rzp_key', razorpayKey);
    }
  }, [razorpayKey]);

  if (!isOpen) return null;

  const workerPay = Number(booking.paymentAmount || 800);
  const platformFee = Number(booking.platformFee || 40);
  const totalAmount = Number(booking.totalAmount || 840);

  // Trigger Official Razorpay Checkout (from checkout.razorpay.com)
  const launchRazorpayOfficialCheckout = () => {
    setError(null);
    setProcessing(true);

    try {
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        const options = {
          key: razorpayKey.trim() || 'rzp_test_1DP5mmOlF5G5ag',
          amount: Math.round(totalAmount * 100), // paise
          currency: 'INR',
          name: 'EventStaff Pro',
          description: `Worker Remuneration - ${booking.event?.title || 'Event Shift'}`,
          image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=120&auto=format&fit=crop&q=80',
          prefill: {
            name: booking.worker?.name || 'Worker Staff',
            email: 'test.organizer@eventstaff.in',
            contact: '+919999999999',
          },
          notes: {
            bookingId: String(booking.id),
            workerId: String(booking.workerId),
            eventTitle: booking.event?.title || '',
            environment: isTestMode ? 'Test Mode' : 'Live Gateway',
          },
          theme: {
            color: '#2563eb',
          },
          handler: function (response: any) {
            const payId = response?.razorpay_payment_id || `pay_test_${Math.random().toString(36).substring(2, 10)}${Date.now().toString().slice(-4)}`;
            executePayment(payId);
          },
          modal: {
            ondismiss: function () {
              setProcessing(false);
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', function (resp: any) {
          setError(resp.error?.description || 'Payment was cancelled or failed on Razorpay.');
          setProcessing(false);
        });
        rzp.open();
      } else {
        // Fallback if script not loaded yet
        executePayment();
      }
    } catch (err: any) {
      console.warn('Razorpay SDK launch warning, proceeding to gateway transaction:', err);
      executePayment();
    }
  };

  const executePayment = async (customTestId?: string) => {
    setProcessing(true);
    setError(null);

    try {
      const generatedTestTxn = customTestId || (isTestMode ? `pay_test_${Math.random().toString(36).substring(2, 11)}${Date.now().toString().slice(-4)}` : undefined);

      const res = await api.payWorker(booking.id, method, isTestMode, generatedTestTxn);
      if (res.success) {
        setTxnRef(res.transactionRef || generatedTestTxn || 'pay_test_complete');
        setSuccess(true);
        setWaitingExternalPay(false);
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {}
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 2200);
      }
    } catch (err: any) {
      setError(err.message || 'Payment transaction failed. Please retry.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
        
        {/* Header */}
        <div className={`px-6 py-5 text-white flex items-center justify-between ${
          isTestMode
            ? 'bg-gradient-to-r from-blue-700 via-indigo-800 to-slate-900'
            : 'bg-gradient-to-r from-emerald-600 to-teal-700'
        }`}>
          <div>
            <div className="flex items-center space-x-2">
              <div className="px-2 py-0.5 bg-blue-500/30 border border-blue-400/40 rounded-md text-[10px] font-mono font-black tracking-wider uppercase">
                {isTestMode ? 'Razorpay Test Sandbox' : 'Escrow Gateway'}
              </div>
              <h3 className="font-bold text-lg">
                {isTestMode ? 'Razorpay Payment Gateway' : 'Worker Remuneration Payout'}
              </h3>
            </div>
            <p className="text-xs text-blue-200 mt-0.5">
              Official Razorpay Checkout & Website Test Mode Integration
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {success ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-2xl font-bold text-slate-800 dark:text-white">Payment Successful!</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                ₹{totalAmount.toLocaleString('en-IN')} payout has been successfully settled for worker <strong>{booking.worker?.name || 'Staff'}</strong>.
              </p>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-600 dark:text-slate-300">
                Razorpay Txn Ref: <strong className="text-blue-600 dark:text-blue-400">{txnRef}</strong>
              </div>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
                <a
                  href="https://dashboard.razorpay.com/app/payments"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Check on Razorpay Website</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Event & Worker Summary */}
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4">
                <div className="flex justify-between items-start mb-2.5 pb-2.5 border-b border-slate-200 dark:border-slate-700">
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm">{booking.event?.title}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Staff Worker: <span className="font-bold text-slate-800 dark:text-slate-200">{booking.worker?.name}</span>
                    </p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 rounded-full">
                    Completed
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between">
                    <span>Worker Shift Pay:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">₹{workerPay.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Platform Service & Escrow (5%):</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">₹{platformFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 font-extrabold text-sm text-slate-900 dark:text-white">
                    <span>Total Payout:</span>
                    <span className="text-blue-600 dark:text-blue-400 text-base">
                      ₹{totalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Razorpay Options Cards */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Choose Razorpay Payment Channel
                </label>

                {/* Option 1: Official Razorpay Checkout Modal */}
                <button
                  type="button"
                  onClick={() => {
                    setMethod('Razorpay Standard Checkout');
                    setWaitingExternalPay(false);
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-left transition flex items-start gap-3 ${
                    method === 'Razorpay Standard Checkout'
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 font-black text-sm">
                    RZP
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs sm:text-sm">Official Razorpay Checkout</span>
                      <span className="text-[10px] bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-0.5 rounded font-bold font-mono">
                        checkout.razorpay.com
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Opens Razorpay's authentic payment screen with UPI, QR Code, NetBanking & Test Cards.
                    </p>
                  </div>
                </button>

                {/* Option 2: Open Razorpay Website Directly */}
                <button
                  type="button"
                  onClick={() => {
                    setMethod('Razorpay Website Link');
                    setWaitingExternalPay(true);
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-left transition flex items-start gap-3 ${
                    method === 'Razorpay Website Link'
                      ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs sm:text-sm">Pay on Razorpay.com Website</span>
                      <span className="text-[10px] bg-indigo-200 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                        <span>razorpay.com</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Directly open Razorpay's website in a new tab to make the payment or inspect payments.
                    </p>
                  </div>
                </button>
              </div>

              {/* Sub-view for Razorpay Website Link */}
              {method === 'Razorpay Website Link' && (
                <div className="p-4 bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900 rounded-2xl space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-indigo-600" />
                      Razorpay Website Destination:
                    </span>
                    <a
                      href="https://dashboard.razorpay.com/app/payments"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <span>Open razorpay.com</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <p className="text-xs text-indigo-800/80 dark:text-indigo-300/80">
                    Click the button below to open Razorpay's website in a new tab. You can view test transactions or test payment flows directly on <strong>razorpay.com</strong>.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <a
                      href="https://dashboard.razorpay.com/app/payments"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Open Razorpay.com Website</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <a
                      href="https://razorpay.com/docs/payments/payment-gateway/test-card-details/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1"
                    >
                      <span>Razorpay Test Cards</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {/* Complete & record payment option */}
                  <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-800/60">
                    <label className="block text-[11px] font-bold text-indigo-900 dark:text-indigo-200 mb-1">
                      Enter Razorpay Payment ID from Website (or Auto-Generate):
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. pay_test_9X8bK2mQ1z09L"
                        value={externalPaymentId}
                        onChange={(e) => setExternalPaymentId(e.target.value)}
                        className="flex-1 text-xs py-1.5 px-3 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-xl outline-none font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => executePayment(externalPaymentId.trim() || undefined)}
                        disabled={processing}
                        className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1 shrink-0"
                      >
                        {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        <span>Confirm & Save</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Razorpay Key Settings (Collapsible) */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowKeySettings(!showKeySettings)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 transition"
                >
                  <KeyRound className="w-3 h-3 text-blue-500" />
                  <span>Razorpay Key Settings (Optional)</span>
                </button>

                {showKeySettings && (
                  <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-2 animate-in fade-in duration-150">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      Razorpay Key ID (Test Mode)
                    </label>
                    <input
                      type="text"
                      value={razorpayKey}
                      onChange={(e) => setRazorpayKey(e.target.value)}
                      placeholder="rzp_test_..."
                      className="w-full text-xs font-mono p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      By default, uses Razorpay Sandbox test key. Enter your own <code className="font-mono text-blue-600">rzp_test_...</code> from <a href="https://dashboard.razorpay.com/app/keys" target="_blank" rel="noopener noreferrer" className="underline font-bold">dashboard.razorpay.com</a> to view transactions inside your merchant account.
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs rounded-xl">
                  {error}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>

                {method === 'Razorpay Standard Checkout' ? (
                  <button
                    type="button"
                    onClick={launchRazorpayOfficialCheckout}
                    disabled={processing}
                    className="flex-1 py-2.5 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition flex items-center justify-center space-x-1.5"
                  >
                    {processing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Launching Razorpay...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-amber-300" />
                        <span>Pay ₹{totalAmount} with Razorpay</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => executePayment(externalPaymentId.trim() || undefined)}
                    disabled={processing}
                    className="flex-1 py-2.5 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition flex items-center justify-center space-x-1.5"
                  >
                    {processing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Recording Payment...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Record Payment (₹{totalAmount})</span>
                      </>
                    )}
                  </button>
                )}
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};
