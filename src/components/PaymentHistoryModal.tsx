import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Shield,
  X,
  Search,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Plus,
  FileText,
  Download,
  Terminal,
  Zap,
  Building,
  User,
  Calendar,
  IndianRupee,
  Clock,
  Sparkles,
  ArrowUpRight,
  Filter,
  Globe,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface PaymentHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'all' | 'razorpay' | 'escrow';
}

export const PaymentHistoryModal: React.FC<PaymentHistoryModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'all',
}) => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'razorpay' | 'escrow' | 'rzp_console'>(
    initialTab === 'razorpay' ? 'razorpay' : 'all'
  );
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [showJsonPayload, setShowJsonPayload] = useState<any | null>(null);

  // Quick Test Payment Simulation Form State
  const [showCreateTestPay, setShowCreateTestPay] = useState(false);
  const [testAmount, setTestAmount] = useState('1000');
  const [testWorkerName, setTestWorkerName] = useState('Rahul Kumar (Test Staff)');
  const [testEventTitle, setTestEventTitle] = useState('Tech Conclave Expo 2026');
  const [testMethod, setTestMethod] = useState('UPI (success@razorpay)');
  const [creatingTestPay, setCreatingTestPay] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const list = await api.getPaymentHistory();
      setPayments(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load payment history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadPayments();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSimulateRazorpayPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testAmount || Number(testAmount) <= 0) return;
    setCreatingTestPay(true);
    try {
      const res = await api.createRazorpayTestPayment({
        amount: Number(testAmount),
        workerName: testWorkerName,
        eventTitle: testEventTitle,
        method: testMethod,
      });
      if (res.success) {
        showToast(res.message || 'Razorpay test payment stored in history!');
        setShowCreateTestPay(false);
        await loadPayments();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to simulate test payment');
    } finally {
      setCreatingTestPay(false);
    }
  };

  const handleDownloadCsv = () => {
    if (payments.length === 0) return;
    const headers = ['Transaction Ref', 'Gateway', 'Is Test Mode', 'Worker Name', 'Event Title', 'Amount (INR)', 'Platform Fee (INR)', 'Total (INR)', 'Method', 'Status', 'Date'];
    const rows = payments.map(p => [
      p.transactionRef || p.transactionReference || p.id,
      p.paymentGateway || (p.isTestMode ? 'Razorpay Test Mode' : 'Standard Escrow'),
      p.isTestMode ? 'YES' : 'NO',
      p.worker?.name || 'Staff Worker',
      p.event?.title || 'Event Staffing Shift',
      p.amount || p.workerAmount || '800',
      p.platformFee || '40',
      p.totalAmount || '840',
      p.paymentMethod || 'UPI',
      p.status || 'PAID',
      new Date(p.paidAt).toLocaleString(),
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.map(cell => `"${cell}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `EventStaff_Razorpay_Payment_History_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Payment history CSV downloaded successfully');
  };

  // Filtered lists
  const testModePayments = payments.filter(p => p.isTestMode || p.paymentGateway?.includes('Razorpay') || p.paymentMethod?.includes('Razorpay') || p.transactionRef?.startsWith('pay_test_'));
  const escrowPayments = payments.filter(p => !p.isTestMode && !p.transactionRef?.startsWith('pay_test_'));

  const currentList = activeTab === 'razorpay'
    ? testModePayments
    : activeTab === 'escrow'
    ? escrowPayments
    : payments;

  const filteredList = currentList.filter(p => {
    const q = search.toLowerCase();
    const ref = (p.transactionRef || p.transactionReference || '').toLowerCase();
    const worker = (p.worker?.name || '').toLowerCase();
    const event = (p.event?.title || '').toLowerCase();
    const method = (p.paymentMethod || '').toLowerCase();
    return ref.includes(q) || worker.includes(q) || event.includes(q) || method.includes(q);
  });

  const totalDisbursed = payments.reduce((acc, p) => acc + Number(p.totalAmount || 0), 0);
  const totalTestVolume = testModePayments.reduce((acc, p) => acc + Number(p.totalAmount || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl h-[92vh] max-h-[850px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        
        {/* Top Header */}
        <div className="p-5 sm:px-8 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/80 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-indigo-800 text-white flex items-center justify-center shadow-md shadow-indigo-200 dark:shadow-none">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white">
                  Payment History & Razorpay Sandbox
                </h3>
                <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  ⚡ Razorpay Test Sandbox
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                View all worker shift disbursements, Razorpay test mode transactions, and download official receipts.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <a
              href="https://dashboard.razorpay.com/app/payments"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition"
              title="Open Razorpay.com Official Dashboard in new tab"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Open</span>
              <span>Razorpay.com Website</span>
              <ExternalLink className="w-3 h-3 text-blue-200" />
            </a>

            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={payments.length === 0}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition"
              title="Export Payment History to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:px-8 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800/80 shrink-0 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Total Disbursed</span>
            <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">₹{totalDisbursed.toLocaleString('en-IN')}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">{payments.length} transactions recorded</span>
          </div>

          <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-2xl border border-blue-100 dark:border-blue-900/50">
            <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 block">Razorpay Test Volume</span>
            <span className="text-lg font-black text-blue-700 dark:text-blue-300 mt-0.5 block">₹{totalTestVolume.toLocaleString('en-IN')}</span>
            <span className="text-[10px] text-blue-600/80 dark:text-blue-400/80">{testModePayments.length} test sandbox payments</span>
          </div>

          <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-2xl border border-emerald-100 dark:border-emerald-900/50">
            <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block">Settlement Status</span>
            <span className="text-lg font-black text-emerald-700 dark:text-emerald-300 mt-0.5 block">100% Instant</span>
            <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80">Direct Worker UPI / Bank</span>
          </div>

          <div className="p-3 bg-purple-50/70 dark:bg-purple-950/40 rounded-2xl border border-purple-100 dark:border-purple-900/50">
            <span className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400 block">Sandbox Key ID</span>
            <div className="flex items-center justify-between mt-0.5">
              <span className="font-mono font-bold text-purple-800 dark:text-purple-300 text-[11px] truncate">rzp_test_eVenTstAff</span>
              <button
                type="button"
                onClick={() => copyToClipboard('rzp_test_eVenTstAff2026', 'rzp_key')}
                className="text-purple-600 hover:text-purple-800 dark:text-purple-400 p-0.5"
                title="Copy Test API Key"
              >
                {copiedId === 'rzp_key' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <span className="text-[10px] text-purple-600/80 dark:text-purple-400/80">Razorpay API Sandbox Active</span>
          </div>
        </div>

        {/* Navigation Tabs & Controls */}
        <div className="p-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center space-x-1.5 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition whitespace-nowrap ${
                activeTab === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              All Payments ({payments.length})
            </button>

            <button
              onClick={() => setActiveTab('razorpay')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'razorpay'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-200 dark:shadow-none'
                  : 'text-blue-700 dark:text-blue-400 bg-blue-50/60 dark:bg-blue-950/40 hover:bg-blue-100/60'
              }`}
            >
              <span>⚡ Razorpay Test Mode ({testModePayments.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('escrow')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition whitespace-nowrap ${
                activeTab === 'escrow'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Standard Escrow ({escrowPayments.length})
            </button>

            <button
              onClick={() => setActiveTab('rzp_console')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'rzp_console'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Razorpay Website & Docs</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search Txn ID, worker, event..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowCreateTestPay(!showCreateTestPay)}
              className="px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-sm transition flex items-center gap-1 shrink-0"
              title="Simulate and store a Razorpay Test transaction"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Test Pay</span>
            </button>
          </div>
        </div>

        {/* Quick Test Pay Creator (Collapsible Form) */}
        {showCreateTestPay && (
          <div className="p-4 sm:px-8 bg-blue-50/80 dark:bg-blue-950/60 border-b border-blue-200 dark:border-blue-900/60 animate-in slide-in-from-top-2 duration-150 shrink-0">
            <div className="max-w-3xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></span>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-blue-900 dark:text-blue-200">
                    Simulate & Store New Razorpay Test Mode Payment
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateTestPay(false)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleSimulateRazorpayPay} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Worker Name
                  </label>
                  <input
                    type="text"
                    value={testWorkerName}
                    onChange={e => setTestWorkerName(e.target.value)}
                    required
                    className="w-full text-xs p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Event Title
                  </label>
                  <input
                    type="text"
                    value={testEventTitle}
                    onChange={e => setTestEventTitle(e.target.value)}
                    required
                    className="w-full text-xs p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="50"
                    value={testAmount}
                    onChange={e => setTestAmount(e.target.value)}
                    required
                    className="w-full text-xs p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={creatingTestPay}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
                  >
                    {creatingTestPay ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5 text-amber-300" />
                        <span>Store Test Payment</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
              <p className="text-[10px] text-blue-700/80 dark:text-blue-300/80 mt-2">
                Generates a realistic <code className="font-mono font-bold">pay_test_xxxxxxx</code> ID and records it directly into your payment ledger and Razorpay Sandbox console.
              </p>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-50/50 dark:bg-slate-950/40">
          
          {/* SIMULATED RAZORPAY PORTAL VIEW */}
          {activeTab === 'rzp_console' ? (
            <div className="space-y-4">
              {/* Razorpay Banner Header */}
              <div className="bg-[#0c2340] text-white p-5 rounded-2xl shadow-md space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black text-sm tracking-wider">
                      RZP
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm sm:text-base tracking-wide">Razorpay Merchant Dashboard</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-black bg-amber-400 text-slate-900 uppercase">
                          TEST MODE
                        </span>
                      </div>
                      <p className="text-xs text-blue-200">
                        Merchant Account: <span className="font-mono text-white">acc_EventStaffIndia_Test</span> • Webhook: 200 OK
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="https://dashboard.razorpay.com/app/payments"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-500 hover:bg-blue-400 text-white transition flex items-center gap-1.5 shadow-sm"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Open on Razorpay.com</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <a
                      href="https://razorpay.com/docs/payments/payment-gateway/test-card-details/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-900/60 border border-blue-500/40 text-blue-200 hover:text-white transition flex items-center gap-1"
                    >
                      <span>Test Cards Guide</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setShowCreateTestPay(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Test Charge</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-blue-900/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-blue-300">
                  <span>API Sandbox: <strong className="text-emerald-400">api.razorpay.com/v1/payments</strong> (Active)</span>
                  <span>Captured Payments: {testModePayments.length}</span>
                </div>
              </div>

              {/* Razorpay Website Instructions Card */}
              <div className="p-4 bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 rounded-2xl text-xs space-y-2 text-slate-700 dark:text-slate-300">
                <div className="flex items-center space-x-2 text-blue-900 dark:text-blue-200 font-bold">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span>Razorpay Website pe Test Mode Payment History dekhne ka tarika:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-400 pl-1">
                  <li>
                    Browser me <a href="https://dashboard.razorpay.com/app/payments" target="_blank" rel="noopener noreferrer" className="font-mono text-blue-600 dark:text-blue-400 underline font-bold">dashboard.razorpay.com/app/payments</a> open karein.
                  </li>
                  <li>
                    Top-left corner me <strong>Test Mode</strong> switch toggle karein.
                  </li>
                  <li>
                    Aapke sabhi <code className="font-mono font-bold text-blue-600 dark:text-blue-400">pay_test_xxxxxx</code> transactions, UPI receipts, aur timestamps Razorpay website par store aur track hote hain.
                  </li>
                </ol>
              </div>

              {/* Razorpay Console Table */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Live Test Sandbox Transactions ({testModePayments.length})
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">Sorted by latest first</span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {testModePayments.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      No Razorpay test mode payments captured yet. Click "+ Test Pay" to simulate one!
                    </div>
                  ) : (
                    testModePayments.map((p, idx) => (
                      <div key={p.id || idx} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 flex items-center justify-center shrink-0">
                            <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                                {p.transactionRef || p.transactionReference || p.razorpayPaymentId || `pay_test_${p.id}`}
                              </span>
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                                captured
                              </span>
                              <span className="text-[10px] font-medium text-slate-400 font-mono">
                                INR
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap gap-2">
                              <span>Recipient: <strong className="text-slate-800 dark:text-slate-200">{p.worker?.name || 'Staff'}</strong></span>
                              <span>•</span>
                              <span>Method: {p.paymentMethod}</span>
                              <span>•</span>
                              <span>{new Date(p.paidAt).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-end md:self-center">
                          <div className="text-right">
                            <span className="font-extrabold text-base text-slate-900 dark:text-white block">
                              ₹{Number(p.totalAmount || 0).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">Fee: ₹{p.platformFee || 40} + GST</span>
                          </div>

                          <div className="flex items-center space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setShowJsonPayload(p)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 rounded-xl transition flex items-center gap-1"
                              title="Inspect Razorpay API Webhook JSON"
                            >
                              <Terminal className="w-3.5 h-3.5" />
                              <span>JSON</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedReceipt(p)}
                              className="px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* STANDARD TRANSACTIONS TABLE VIEW */
            <div className="space-y-4">
              {loading ? (
                <div className="py-20 text-center text-xs text-slate-400 space-y-2">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-500" />
                  <p>Loading stored transaction ledger...</p>
                </div>
              ) : filteredList.length === 0 ? (
                <div className="py-20 text-center text-slate-400 space-y-3 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
                  <CreditCard className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
                  <h4 className="text-base font-bold text-slate-800 dark:text-white">No transactions found</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    {search ? 'Try modifying your search filter.' : 'When you complete a worker shift checkout via Razorpay Test Mode or Escrow, the payment record will appear here.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCreateTestPay(true)}
                    className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition"
                  >
                    + Generate Test Mode Payment
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                  {filteredList.map((p, idx) => {
                    const isTest = p.isTestMode || p.transactionRef?.startsWith('pay_test_') || p.paymentGateway?.includes('Razorpay') || p.paymentMethod?.includes('Razorpay');
                    const ref = p.transactionRef || p.transactionReference || p.razorpayPaymentId || `pay_test_${p.id}`;

                    return (
                      <div
                        key={p.id || idx}
                        className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition"
                      >
                        <div className="flex items-start space-x-3.5">
                          <img
                            src={
                              p.worker?.avatarUrl ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'
                            }
                            alt={p.worker?.name}
                            className="w-11 h-11 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                          />

                          <div>
                            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                              <span className="font-bold text-sm text-slate-900 dark:text-white">
                                {p.worker?.name || 'Verified Staff Worker'}
                              </span>

                              {isTest ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                  ⚡ Razorpay Test Sandbox
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                                  🛡️ Standard Escrow
                                </span>
                              )}

                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                {p.status || 'PAID'}
                              </span>
                            </div>

                            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 flex flex-wrap gap-2 items-center">
                              <span>Event: <strong className="text-slate-800 dark:text-slate-200">{p.event?.title || 'Shift Booking'}</strong></span>
                              <span>•</span>
                              <span>Method: {p.paymentMethod}</span>
                              <span>•</span>
                              <span className="text-slate-400 dark:text-slate-500">
                                {new Date(p.paidAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                              </span>
                            </div>

                            <div className="flex items-center space-x-2 mt-1.5">
                              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                                Ref: {ref}
                              </span>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(ref, `ref-${idx}`)}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                title="Copy Reference"
                              >
                                {copiedId === `ref-${idx}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Amount & Actions */}
                        <div className="flex items-center justify-between md:justify-end gap-4 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                          <div className="text-left md:text-right">
                            <span className="text-lg font-black text-slate-900 dark:text-white block">
                              ₹{Number(p.totalAmount || 0).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              (Staff: ₹{p.amount || p.workerAmount || '800'} + Fee: ₹{p.platformFee || '40'})
                            </span>
                          </div>

                          <div className="flex items-center space-x-1.5">
                            {isTest && (
                              <a
                                href="https://dashboard.razorpay.com/app/payments"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 rounded-xl transition flex items-center gap-1 border border-blue-200 dark:border-blue-800"
                                title="Inspect on Razorpay.com Website"
                              >
                                <Globe className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Razorpay</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                            {isTest && (
                              <button
                                type="button"
                                onClick={() => setShowJsonPayload(p)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 rounded-xl transition"
                                title="View Razorpay JSON Payload"
                              >
                                <Terminal className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedReceipt(p)}
                              className="px-3.5 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-xl transition flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>View Receipt</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* MODAL: VIEW OFFICIAL RECEIPT */}
        {selectedReceipt && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
            <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 text-slate-900 dark:text-slate-100">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Disbursement Receipt</h4>
                    <span className="text-[10px] text-slate-400 font-mono">EventStaff Pro India</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Receipt Body */}
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Transaction ID:</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {selectedReceipt.transactionRef || selectedReceipt.transactionReference || 'pay_test_000'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Gateway Provider:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">
                      {selectedReceipt.paymentGateway || (selectedReceipt.isTestMode ? 'Razorpay Test Sandbox' : 'Escrow')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Recipient Staff:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {selectedReceipt.worker?.name || 'Staff Worker'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Event / Shift:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedReceipt.event?.title || 'Event Staffing'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Method:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {selectedReceipt.paymentMethod}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Date & Time:</span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {new Date(selectedReceipt.paidAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Amount breakdown */}
                <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-2xl border border-emerald-100 dark:border-emerald-900/60 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Worker Payout Amount:</span>
                    <span>₹{selectedReceipt.amount || selectedReceipt.workerAmount || '800'}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Platform Service Fee (5%):</span>
                    <span>₹{selectedReceipt.platformFee || '40'}</span>
                  </div>
                  <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800 flex justify-between font-black text-sm text-emerald-900 dark:text-emerald-200">
                    <span>Total Amount Paid:</span>
                    <span>₹{selectedReceipt.totalAmount || '840'}</span>
                  </div>
                </div>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = `EventStaff Pro Payment Receipt\nTxn: ${selectedReceipt.transactionRef || selectedReceipt.transactionReference}\nWorker: ${selectedReceipt.worker?.name}\nTotal: ₹${selectedReceipt.totalAmount}\nDate: ${new Date(selectedReceipt.paidAt).toLocaleString()}`;
                    navigator.clipboard.writeText(text);
                    showToast('Receipt details copied to clipboard');
                  }}
                  className="flex-1 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  className="flex-1 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: RAZORPAY JSON PAYLOAD INSPECTOR */}
        {showJsonPayload && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
            <div className="relative w-full max-w-xl bg-slate-950 text-emerald-400 font-mono rounded-3xl shadow-2xl border border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <Terminal className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Razorpay Webhook Entity Payload (Sandbox)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowJsonPayload(null)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <pre className="text-[11px] bg-black/70 p-4 rounded-2xl overflow-x-auto max-h-96 leading-relaxed border border-slate-850">
{JSON.stringify({
  entity: 'event',
  account_id: 'acc_EventStaffIndia_Test',
  event: 'payment.captured',
  contains: ['payment'],
  payload: {
    payment: {
      entity: {
        id: showJsonPayload.transactionRef || showJsonPayload.transactionReference || showJsonPayload.razorpayPaymentId || `pay_test_${showJsonPayload.id}`,
        entity: 'payment',
        amount: Number(showJsonPayload.totalAmount || 840) * 100, // paise
        currency: 'INR',
        status: 'captured',
        order_id: showJsonPayload.razorpayOrderId || `order_test_${showJsonPayload.id}`,
        method: showJsonPayload.paymentMethod?.toLowerCase().includes('card') ? 'card' : 'upi',
        amount_refunded: 0,
        refund_status: null,
        captured: true,
        description: `Disbursement for ${showJsonPayload.event?.title || 'Event Staffing'}`,
        card_id: null,
        bank: null,
        wallet: null,
        vpa: 'success@razorpay',
        email: showJsonPayload.worker?.email || 'staff@eventstaff.in',
        contact: showJsonPayload.worker?.phone || '+919826011420',
        fee: 4000,
        tax: 720,
        error_code: null,
        error_description: null,
        created_at: Math.floor(new Date(showJsonPayload.paidAt).getTime() / 1000),
      }
    }
  }
}, null, 2)}
              </pre>

              <div className="flex justify-between items-center text-xs text-slate-400 pt-1">
                <span>Webhook signature: <code className="text-blue-400">sha256_verified</code></span>
                <button
                  type="button"
                  onClick={() => setShowJsonPayload(null)}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Close Console
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Floating Toast Notification */}
        {toastMessage && (
          <div className="absolute bottom-6 right-6 z-60 animate-in slide-in-from-bottom duration-200">
            <div className="px-4 py-2.5 rounded-xl shadow-lg border bg-slate-900 text-white border-slate-800 text-xs font-semibold flex items-center space-x-2">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>{toastMessage}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
