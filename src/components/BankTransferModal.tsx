import React, { useState } from 'react';
import { Building2, QrCode, CheckCircle2, ShieldCheck, X, Loader2, ArrowRight, IndianRupee, Sparkles, Smartphone, Landmark, Download } from 'lucide-react';
import confetti from 'canvas-confetti';

interface BankTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableBalance: number;
  workerName: string;
  onSuccess: (amount: number) => void;
}

export const BankTransferModal: React.FC<BankTransferModalProps> = ({
  isOpen,
  onClose,
  availableBalance,
  workerName,
  onSuccess,
}) => {
  const [transferType, setTransferType] = useState<'UPI' | 'BANK'>('UPI');
  const [amount, setAmount] = useState<string>(availableBalance > 0 ? availableBalance.toString() : '800');

  // Form states
  const [upiId, setUpiId] = useState('rahul.kumar@okaxis');
  const [accountNumber, setAccountNumber] = useState('50100492817291');
  const [confirmAccount, setConfirmAccount] = useState('50100492817291');
  const [ifscCode, setIfscCode] = useState('HDFC0001024');
  const [bankName, setBankName] = useState('HDFC Bank - Arera Colony Branch');
  const [accountHolderName, setAccountHolderName] = useState(workerName || 'Rahul Kumar');

  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [transferredAmount, setTransferredAmount] = useState(0);

  if (!isOpen) return null;

  const numAmount = parseFloat(amount) || 0;

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numAmount <= 0) return;

    setProcessing(true);
    try {
      // Simulate real bank IMPS/UPI clearance (1.5 seconds)
      await new Promise(r => setTimeout(r, 1400));

      const generatedUtr = `UTR${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;
      setUtrNumber(generatedUtr);
      setTransferredAmount(numAmount);
      setSuccess(true);

      try {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
        });
      } catch {}

      onSuccess(numAmount);
    } catch {
      // ignore
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center space-x-2">
              <Landmark className="w-5 h-5 text-emerald-200" />
              <h3 className="font-bold text-base sm:text-lg">Worker Payout Withdrawal</h3>
            </div>
            <p className="text-xs text-emerald-100 mt-0.5">
              Direct Bank IMPS / UPI Instant Settlement
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {success ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-xl font-extrabold text-slate-800 dark:text-white">Transfer Successful!</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  ₹{transferredAmount.toLocaleString('en-IN')} has been sent directly to your account.
                </p>
              </div>

              {/* Receipt Box */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 text-left space-y-2.5 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Transaction Status:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                    CREDITED (INSTANT)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Bank UTR / Ref No:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{utrNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Transfer Mode:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {transferType === 'UPI' ? `UPI (${upiId})` : `IMPS (${bankName})`}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Beneficiary:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{accountHolderName}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Amount Transferred:</span>
                  <span className="font-black text-emerald-700 dark:text-emerald-400 text-sm">₹{transferredAmount}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition"
              >
                Done / Close Receipt
              </button>
            </div>
          ) : (
            <form onSubmit={handleTransfer} className="space-y-4">
              {/* Balance Card */}
              <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">
                    Available For Withdrawal
                  </span>
                  <span className="text-2xl font-black text-emerald-900 dark:text-white">
                    ₹{availableBalance.toLocaleString('en-IN')}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-700">
                  Instant Transfer ⚡
                </span>
              </div>

              {/* Mode Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Select Payout Destination:
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTransferType('UPI')}
                    className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                      transferType === 'UPI'
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-600'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <div>
                      <span className="font-bold text-xs block">Instant UPI</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">GPay, PhonePe, Paytm</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTransferType('BANK')}
                    className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                      transferType === 'BANK'
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-600'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800'
                    }`}
                  >
                    <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <div>
                      <span className="font-bold text-xs block">Bank Account</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">IMPS / NEFT 24x7</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Withdrawal Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400 dark:text-slate-500">₹</span>
                  <input
                    type="number"
                    required
                    min={100}
                    max={availableBalance > 0 ? availableBalance : 10000}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full text-sm font-bold pl-8 pr-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="flex gap-2 mt-1.5">
                  {[500, 800, availableBalance].filter(v => v > 0).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAmount(v.toString())}
                      className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md transition"
                    >
                      ₹{v}
                    </button>
                  ))}
                </div>
              </div>

              {/* UPI Fields */}
              {transferType === 'UPI' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your UPI ID / VPA
                  </label>
                  <input
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. yourname@okhdfcbank"
                    className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                    Funds will be credited immediately to your linked UPI bank account.
                  </p>
                </div>
              )}

              {/* Bank Account Fields */}
              {transferType === 'BANK' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Bank Account Number
                    </label>
                    <input
                      type="text"
                      required
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        IFSC Code
                      </label>
                      <input
                        type="text"
                        required
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                        className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Bank Name
                      </label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Fee notice */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Transfer Fee & GST:</span>
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">₹0 (Free Payout)</span>
              </div>

              <button
                type="submit"
                disabled={processing || numAmount <= 0}
                className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-900/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting to Bank Gateway...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm & Transfer ₹{numAmount.toLocaleString('en-IN')} to Bank</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
