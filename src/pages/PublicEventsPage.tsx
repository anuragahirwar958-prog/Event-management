import React, { useState, useEffect } from 'react';
import {
  Calendar, MapPin, IndianRupee, Users, Clock, Search, Filter, Sparkles,
  CheckCircle2, AlertCircle, ArrowRight, ShieldCheck, Tag, X, UserPlus,
  LogIn, KeyRound, Briefcase, Building, ChevronDown, ChevronUp, Star,
  Award, QrCode, Check, Shield, Zap, TrendingUp, HelpCircle,
  Calculator, CheckCheck, RefreshCw, BadgeCheck, PhoneCall, ArrowUpRight,
  ThumbsUp, Layers, Compass, Trash2, AlertTriangle
} from 'lucide-react';
import { api } from '../services/api.ts';
import { PublicEventCard, WorkerProfile } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { OrganizerProfileModal } from '../components/OrganizerProfileModal.tsx';
import { WorkerProfileModal } from '../components/WorkerProfileModal.tsx';

interface PublicEventsPageProps {
  onOpenAuth: (mode?: 'login' | 'register', role?: 'organizer' | 'worker') => void;
  onOpenCreateEvent: () => void;
  onNavigateToTab?: (tab: string) => void;
}

// Event format options for the interactive staffing cost estimator
const ESTIMATOR_FORMATS = [
  { id: 'conclave', name: 'Corporate Conclave / Tech Summit', dailyRate: 1200, badge: 'Popular for Enterprises' },
  { id: 'college', name: 'College Fest / Cultural Summit', dailyRate: 950, badge: 'High Energy Crew' },
  { id: 'hospitality', name: 'VIP Protocol & Executive Hospitality', dailyRate: 1600, badge: 'Premium Protocol' },
  { id: 'concert', name: 'Concert & Crowd Marshals', dailyRate: 1100, badge: 'Safety & Security' },
  { id: 'expo', name: 'Trade Fair & Brand Ambassadors', dailyRate: 1300, badge: 'Client Interaction' },
];

// Fallback curated top verified event specialists if database has few
const CURATED_SPECIALISTS = [
  {
    worker: {
      uid: 'curated-w1',
      name: 'Rahul Kumar',
      email: 'rahul.k@eventstaff.in',
      phone: '+91 98260 11420',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    },
    profile: {
      id: 101,
      userId: 'curated-w1',
      fullName: 'Rahul Kumar',
      headline: 'Senior VIP Hospitality & Protocol Lead',
      city: 'Bhopal',
      location: 'Arera Colony, Bhopal',
      skills: JSON.stringify(['VIP Protocol', 'Guest Escort', 'Badge Desk', 'English Fluent']),
      rating: 4.95,
      completedEventsCount: 38,
      expectedPayPerDay: 1400,
      availability: 'available',
      bio: 'Over 3 years of on-ground experience hosting high-profile summits, state conclaves, and university award galas.',
      verificationStatus: 'verified'
    } as unknown as WorkerProfile
  },
  {
    worker: {
      uid: 'curated-w2',
      name: 'Ananya Deshmukh',
      email: 'ananya.d@eventstaff.in',
      phone: '+91 98930 44210',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    },
    profile: {
      id: 102,
      userId: 'curated-w2',
      fullName: 'Ananya Deshmukh',
      headline: 'Registration Desk & Digital Badging Lead',
      city: 'Indore',
      location: 'Vijay Nagar, Indore',
      skills: JSON.stringify(['QR Badging', 'Fast Check-In', 'Multilingual', 'Helpdesk']),
      rating: 4.9,
      completedEventsCount: 29,
      expectedPayPerDay: 1200,
      availability: 'available',
      bio: 'Managed attendee registration for conventions with 5,000+ delegates. Expert in rapid QR badge printing and attendee assistance.',
      verificationStatus: 'verified'
    } as unknown as WorkerProfile
  },
  {
    worker: {
      uid: 'curated-w3',
      name: 'Vikram Singh Chouhan',
      email: 'vikram.c@eventstaff.in',
      phone: '+91 97550 88290',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    },
    profile: {
      id: 103,
      userId: 'curated-w3',
      fullName: 'Vikram Singh Chouhan',
      headline: 'Crowd Flow & Security Marshal Coordinator',
      city: 'Delhi NCR',
      location: 'Gurugram / South Delhi',
      skills: JSON.stringify(['Crowd Marshaling', 'Emergency Evac', 'First Aid Certified', 'Stage Security']),
      rating: 4.88,
      completedEventsCount: 44,
      expectedPayPerDay: 1100,
      availability: 'available',
      bio: 'Disciplined crowd marshal lead specializing in stadium events, live concerts, and large exhibition perimeters.',
      verificationStatus: 'verified'
    } as unknown as WorkerProfile
  },
  {
    worker: {
      uid: 'curated-w4',
      name: 'Rohan Verma',
      email: 'rohan.v@eventstaff.in',
      phone: '+91 91110 33452',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    },
    profile: {
      id: 104,
      userId: 'curated-w4',
      fullName: 'Rohan Verma',
      headline: 'Stage Production Runner & AV Tech Assistant',
      city: 'Mumbai',
      location: 'Bandra / Andheri, Mumbai',
      skills: JSON.stringify(['Green Room Ops', 'Mic Runner', 'Stage Cueing', 'Vendor Coordination']),
      rating: 4.92,
      completedEventsCount: 31,
      expectedPayPerDay: 1350,
      availability: 'available',
      bio: 'Experienced backstage coordinator. Managed speaker cues and tech logistics at leading TEDx and music festival stages.',
      verificationStatus: 'verified'
    } as unknown as WorkerProfile
  }
];

export const PublicEventsPage: React.FC<PublicEventsPageProps> = ({ onOpenAuth, onOpenCreateEvent, onNavigateToTab }) => {
  const { user } = useAuth();
  const [events, setEvents] = useState<PublicEventCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [city, setCity] = useState('All');

  // Interactive Estimator States
  const [estFormat, setEstFormat] = useState(ESTIMATOR_FORMATS[0].id);
  const [estCrewCount, setEstCrewCount] = useState(15);
  const [estDurationDays, setEstDurationDays] = useState(2);

  // Top Specialists
  const [topSpecialists, setTopSpecialists] = useState<any[]>(CURATED_SPECIALISTS);

  // Interactive Section States
  const [workflowRole, setWorkflowRole] = useState<'organizer' | 'worker'>('organizer');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Selected Event Modal
  const [selectedEvent, setSelectedEvent] = useState<PublicEventCard | null>(null);
  const [applyNote, setApplyNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  // Dedicated Modals
  const [inspectOrganizer, setInspectOrganizer] = useState<{ organizer: any; profile?: any } | null>(null);
  const [inspectWorker, setInspectWorker] = useState<{ worker: any; profile?: WorkerProfile } | null>(null);

  // Event Deletion state
  const [deleteConfirmEvent, setDeleteConfirmEvent] = useState<any | null>(null);
  const [deletingEventId, setDeletingEventId] = useState<number | null>(null);
  const [eventToast, setEventToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleDeleteEvent = async (eventId: number) => {
    setDeletingEventId(eventId);
    try {
      const res = await api.deleteEvent(eventId);
      if (res.success) {
        setEvents((prev) => prev.filter((e) => e.event.id !== eventId));
        if (selectedEvent?.event.id === eventId) {
          setSelectedEvent(null);
        }
        setDeleteConfirmEvent(null);
        setEventToast({ type: 'success', message: res.message || 'Event deleted successfully' });
        setTimeout(() => setEventToast(null), 3500);
        fetchEvents();
      } else {
        setEventToast({ type: 'error', message: res.message || 'Failed to delete event' });
        setTimeout(() => setEventToast(null), 3500);
      }
    } catch (err: any) {
      setEventToast({ type: 'error', message: err.message || 'Failed to delete event' });
      setTimeout(() => setEventToast(null), 3500);
    } finally {
      setDeletingEventId(null);
    }
  };

  const fetchEvents = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const data = await api.getPublicEvents({
        search: search.trim() || undefined,
        category: category !== 'All' ? category : undefined,
        city: city !== 'All' ? city : undefined,
      });
      setEvents(data || []);
    } catch (err: any) {
      console.warn('Failed to fetch events:', err);
      setFetchError(err.message || 'Unable to connect to server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [category, city]);

  // Load specialists from backend if available
  useEffect(() => {
    api.searchWorkers({ minRating: 4.5 })
      .then((workers) => {
        if (workers && workers.length >= 2) {
          // Merge or prioritize backend workers
          setTopSpecialists(workers.slice(0, 4));
        }
      })
      .catch(() => {
        // Fallback already set
      });
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents();
  };

  const handleApply = async () => {
    if (!user) {
      onOpenAuth('login', 'worker');
      return;
    }
    if (user.role !== 'worker') {
      setApplyError('Only registered worker accounts can apply for event shifts.');
      return;
    }
    if (!selectedEvent) return;

    setApplying(true);
    setApplyError(null);
    setApplySuccess(null);
    try {
      const res = await api.applyToEvent(selectedEvent.event.id, applyNote);
      if (res.success) {
        setApplySuccess('Application submitted successfully! The organizer will review your profile.');
        setTimeout(() => {
          setSelectedEvent(null);
          setApplySuccess(null);
          setApplyNote('');
        }, 2200);
      } else {
        setApplyError(res.message || 'Already applied or shift slots are full.');
      }
    } catch (err: any) {
      setApplyError(err.message || 'Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  // Estimator Calculations
  const activeFormatObj = ESTIMATOR_FORMATS.find(f => f.id === estFormat) || ESTIMATOR_FORMATS[0];
  const calculatedBudget = estCrewCount * activeFormatObj.dailyRate * estDurationDays;
  const standbyCrewReserve = Math.max(2, Math.round(estCrewCount * 0.15));
  const otpStations = Math.max(1, Math.ceil(estCrewCount / 10));

  return (
    <div className="space-y-12 pb-20">
      {/* 1. EDITORIAL HERO SECTION */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 text-white shadow-2xl border border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/50 via-slate-900 to-slate-950"></div>
        <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]"></div>

        <div className="relative max-w-5xl mx-auto px-6 py-14 sm:py-20 text-center space-y-6">
          {/* Live Platform Status Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 text-indigo-200 border border-white/15 backdrop-blur-md shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>180+ Active Shifts Across 8 Metro Cities · Real-time OTP Attendance</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight" style={{ textWrap: 'balance' }}>
            Powering Flawless Events with Verified On-Demand Crew
          </h1>

          <p className="text-sm sm:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed" style={{ textWrap: 'balance' }}>
            India’s dedicated workforce network connecting conclaves, tech fests, VIP summits, and live concerts with background-screened coordinators, crowd marshals, and hospitality staff in minutes.
          </p>

          {/* Unified Search & Multi-Parameter Filter Console */}
          <form
            onSubmit={handleSearchSubmit}
            className="pt-2 max-w-4xl mx-auto flex flex-col sm:flex-row gap-2 bg-slate-800/90 p-2.5 rounded-2xl border border-slate-700/80 shadow-2xl backdrop-blur-lg"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shifts (e.g. VIP Protocol, Stage Tech, IIT Conclave)..."
                className="w-full text-xs sm:text-sm pl-10 pr-3 py-3 bg-slate-900/90 text-white rounded-xl outline-none placeholder:text-slate-400 border border-slate-700/60 focus:border-indigo-500 transition"
              />
            </div>

            <div className="relative sm:w-44">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full text-xs sm:text-sm pl-10 pr-4 py-3 bg-slate-900/90 text-white rounded-xl outline-none border border-slate-700/60 focus:border-indigo-500 appearance-none cursor-pointer transition"
              >
                <option value="All">All Cities</option>
                <option value="Bhopal">Bhopal</option>
                <option value="Indore">Indore</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Pune">Pune</option>
                <option value="Jaipur">Jaipur</option>
              </select>
            </div>

            <div className="relative sm:w-48">
              <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs sm:text-sm pl-10 pr-4 py-3 bg-slate-900/90 text-white rounded-xl outline-none border border-slate-700/60 focus:border-indigo-500 appearance-none cursor-pointer transition"
              >
                <option value="All">All Categories</option>
                <option value="Corporate Conclave">Corporate Conclave</option>
                <option value="College Festival">College Festival</option>
                <option value="Wedding & Social">Wedding & Social</option>
                <option value="Sports & Marathon">Sports & Marathon</option>
              </select>
            </div>

            <button
              type="submit"
              className="px-7 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold rounded-xl transition shadow-lg shadow-indigo-900/50 flex items-center justify-center gap-2 shrink-0"
            >
              <span>Search Shifts</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quiet Trust Proof Adjacency */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>100% Aadhaar & KYC Verified</span>
            </span>
            <span className="hidden sm:inline text-slate-700">·</span>
            <span className="flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Tamper-Proof 6-Digit OTP Arrival</span>
            </span>
            <span className="hidden sm:inline text-slate-700">·</span>
            <span className="flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-amber-400 shrink-0" />
              <span>2-Hour Guaranteed Escrow Disbursal</span>
            </span>
            <span className="hidden sm:inline text-slate-700">·</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-400 shrink-0" />
              <span>45-Min Standby Replacement Guarantee</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. TRUSTED BY CLIENT MARQUEE / EVENT BRANDS */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm text-center space-y-3 transition-colors">
        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
          Trusted by 450+ Event Production Houses, University Fest Committees & Brand Agencies
        </p>
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-12 opacity-80 pt-1">
          <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm tracking-tight">
            <div className="w-6 h-6 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-[11px] font-black">TC</div>
            <span>TechFest National Conclave</span>
          </div>
          <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm tracking-tight">
            <div className="w-6 h-6 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center text-[11px] font-black">RH</div>
            <span>Royal Heritage Events & Galas</span>
          </div>
          <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm tracking-tight">
            <div className="w-6 h-6 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-[11px] font-black">SF</div>
            <span>Sunwave Music Festival</span>
          </div>
          <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm tracking-tight">
            <div className="w-6 h-6 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center text-[11px] font-black">AS</div>
            <span>Apex Corporate Summit India</span>
          </div>
          <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm tracking-tight">
            <div className="w-6 h-6 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 flex items-center justify-center text-[11px] font-black">MF</div>
            <span>City Marathon Federation</span>
          </div>
        </div>
      </div>

      {/* 3. PLATFORM ENTERPRISE KPI GRID */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Verified Crew</span>
            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">4,850+</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Background & ID-verified specialists</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Events Managed</span>
            <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">320+</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Conclaves, expos & live concerts</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">On-Time Check-In</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">99.4%</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">OTP-verified venue reporting</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Escrow Disbursed</span>
            <IndianRupee className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">₹2.4 Cr+</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Direct daily bank / UPI transfers</p>
        </div>
      </div>

      {/* 4. INTERACTIVE EVENT STAFFING BUDGET & CREW ESTIMATOR */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 text-white rounded-3xl p-6 sm:p-10 border border-indigo-900/60 shadow-xl space-y-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            <Calculator className="w-3.5 h-3.5 text-indigo-400" />
            <span>Interactive Crew Planner</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-2">
            Event Staffing Budget & Crew Estimator
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
            Planning an upcoming fest, conclave or corporate gala? Configure your requirements below for transparent cost projection and attendance guarantee details.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Controls Column (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Format Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                1. Select Event Format & Workforce Specialization
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ESTIMATOR_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setEstFormat(fmt.id)}
                    className={`p-3 rounded-xl text-left border transition ${
                      estFormat === fmt.id
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-950'
                        : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border-slate-700/80'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{fmt.name}</div>
                    <div className="flex items-center justify-between text-[11px] mt-1.5 opacity-90">
                      <span>Avg. ₹{fmt.dailyRate}/day</span>
                      <span className="text-[10px] font-semibold bg-black/20 px-1.5 py-0.5 rounded">{fmt.badge}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Crew Count Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span className="uppercase tracking-wider">2. Required Crew Headcount</span>
                <span className="text-indigo-400 font-mono text-base">{estCrewCount} Event Staff</span>
              </div>
              <input
                type="range"
                min={5}
                max={80}
                step={5}
                value={estCrewCount}
                onChange={(e) => setEstCrewCount(parseInt(e.target.value, 10))}
                className="w-full accent-indigo-500 bg-slate-800 rounded-lg cursor-pointer h-2"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>5 (Mini Conclave)</span>
                <span>25 (Standard Expo)</span>
                <span>50 (Grand Fest)</span>
                <span>80+ (Mass Festival)</span>
              </div>
            </div>

            {/* Duration Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                3. Event Duration (Days)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 5].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setEstDurationDays(d)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                      estDurationDays === d
                        ? 'bg-indigo-600 text-white border-indigo-400'
                        : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border-slate-700/80'
                    }`}
                  >
                    {d} {d === 1 ? 'Day' : 'Days'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Cost Summary Card (5 cols) */}
          <div className="lg:col-span-5 bg-slate-800/90 rounded-2xl p-6 border border-indigo-500/30 space-y-5 backdrop-blur-md shadow-2xl">
            <div className="border-b border-slate-700 pb-4">
              <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-widest block">
                Estimated Staffing Budget
              </span>
              <div className="text-3xl sm:text-4xl font-black text-white mt-1 tracking-tight tabular-nums">
                ₹{calculatedBudget.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Based on {estCrewCount} crew × ₹{activeFormatObj.dailyRate}/day × {estDurationDays} {estDurationDays === 1 ? 'day' : 'days'}.
              </p>
            </div>

            {/* Included Value Additions */}
            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Escrow Budget Vault</span>
                </span>
                <span className="font-semibold text-emerald-400">Included Free</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>OTP Attendance Terminals</span>
                </span>
                <span className="font-semibold text-indigo-300">{otpStations} Stations Included</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Standby Buffer Pool</span>
                </span>
                <span className="font-semibold text-amber-300">+{standbyCrewReserve} Staff on Standby</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2">
              {user?.role === 'organizer' ? (
                <button
                  type="button"
                  onClick={onOpenCreateEvent}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-indigo-950 flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Publish Shift with this Estimate</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'organizer')}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-indigo-950 flex items-center justify-center gap-2"
                >
                  <Building className="w-4 h-4" />
                  <span>Register Organizer & Hire Crew</span>
                </button>
              )}
              <p className="text-[11px] text-center text-slate-400 mt-2">
                Zero advance commitment. You only fund escrow when you confirm staff shortlists.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5. SPECIALIZED STAFFING ROLES DIRECTORY */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Event Workforce Directory</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Specialized Staffing for Every Event Format
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Hire pre-screened talent equipped with specialized training for your specific event environment.
            </p>
          </div>
          <button
            onClick={() => setCategory('All')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 shrink-0"
          >
            <span>View All Shifts</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: 'VIP Hospitality & Protocol',
              desc: 'Guest reception, dignitary escorting, speaker liaison, and executive lounge coordination.',
              avgPay: '₹1,200 - ₹2,000/day',
              categoryFilter: 'Corporate Conclave',
              icon: Award,
              badge: 'Premium Protocol'
            },
            {
              title: 'Registration & Badge Desk',
              desc: 'QR badge scanning, attendee credential kit distribution, and digital check-in desks.',
              avgPay: '₹900 - ₹1,400/day',
              categoryFilter: 'Corporate Conclave',
              icon: CheckCircle2,
              badge: 'Fast Turnaround'
            },
            {
              title: 'Crowd & Queue Marshals',
              desc: 'Auditorium flow, main gate entry management, barrier coordination, and perimeter safety.',
              avgPay: '₹800 - ₹1,200/day',
              categoryFilter: 'College Festival',
              icon: Users,
              badge: 'High Demand'
            },
            {
              title: 'Stage Production & Tech Crew',
              desc: 'Microphone runs, green room management, backstage cueing, and live console assistance.',
              avgPay: '₹1,000 - ₹1,800/day',
              categoryFilter: 'College Festival',
              icon: Zap,
              badge: 'Technical'
            },
            {
              title: 'Exhibition & Brand Ambassadors',
              desc: 'Product demonstration, brochure distribution, lead retrieval, and booth interaction.',
              avgPay: '₹1,100 - ₹1,600/day',
              categoryFilter: 'Corporate Conclave',
              icon: TrendingUp,
              badge: 'Client Facing'
            },
            {
              title: 'Logistics, Runner & Backstage Ops',
              desc: 'Material handling, catering coordination, vendor dispatch, and dynamic floor management.',
              avgPay: '₹800 - ₹1,200/day',
              categoryFilter: 'Wedding & Social',
              icon: Briefcase,
              badge: 'Ops Critical'
            },
          ].map((roleItem, idx) => {
            const Icon = roleItem.icon;
            return (
              <div
                key={idx}
                onClick={() => setCategory(roleItem.categoryFilter)}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition duration-200">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      {roleItem.badge}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition text-sm">
                    {roleItem.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed line-clamp-2">
                    {roleItem.desc}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{roleItem.avgPay}</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition">
                    Explore Shifts →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. LIVE EVENT SHIFTS FEED */}
      <div className="pt-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Real-Time Hiring Openings</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Featured Event Shifts Across India
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Instant shift applications with transparent day rates, verified organizers, and on-venue OTP check-in.
            </p>
          </div>
        </div>

        {/* Filter Tabs & Counter */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 w-full sm:w-auto scrollbar-none">
            {['All', 'College Festival', 'Corporate Conclave', 'Wedding & Social', 'Sports & Marathon'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  category === cat
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap px-2">
            Showing <strong className="text-slate-800 dark:text-slate-200">{events.length}</strong> available event listings
          </div>
        </div>

        {/* Event Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 animate-pulse space-y-3">
                <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 p-8 space-y-3 max-w-lg mx-auto shadow-sm">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Unable to connect to events database</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {fetchError}. The server is connected to Cloud SQL. Please click below to refresh.
            </p>
            <button
              onClick={() => fetchEvents()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-200 dark:shadow-none transition"
            >
              Retry Loading Events
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
            <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
            <h3 className="font-bold text-slate-700 dark:text-slate-200 text-base">No Public Events Found</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Try adjusting your search terms or filters. Organizers post new shifts daily!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map(({ event, organizer, organizerProfile }) => {
              const openSlots = Math.max(0, event.requiredWorkersCount - (event.hiredWorkersCount || 0));

              return (
                <div
                  key={event.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col group cursor-pointer text-slate-900 dark:text-slate-100"
                  onClick={() => setSelectedEvent({ event, organizer, organizerProfile })}
                >
                  {/* Event Image */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={event.imageUrl || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1000&auto=format&fit=crop&q=80'}
                      alt={event.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                    <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-[11px] font-medium px-2.5 py-1 rounded-md">
                      {event.category}
                    </div>
                    <div className="absolute bottom-3 right-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-900 dark:text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-sm border border-slate-200 dark:border-slate-700">
                      <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">₹{event.workerSalary}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal"> /day</span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition line-clamp-1">
                        {event.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {event.description}
                      </p>

                      {/* Metadata items */}
                      <div className="mt-3.5 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                        <div className="flex items-center text-slate-700 dark:text-slate-300">
                          <Calendar className="w-3.5 h-3.5 mr-1.5 text-indigo-500 shrink-0" />
                          <span className="font-medium">{event.date}</span>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
                          <Clock className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                          <span className="text-slate-500 dark:text-slate-400">{event.startTime} - {event.endTime}</span>
                        </div>
                        <div className="flex items-center text-slate-600 dark:text-slate-400">
                          <MapPin className="w-3.5 h-3.5 mr-1.5 text-slate-400 shrink-0" />
                          <span className="truncate">{event.venue}, {event.city}</span>
                        </div>

                        {/* Staff slot meter */}
                        <div className="pt-1.5">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">Crew Requirement</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{openSlots} slots left</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.max(15, ((event.hiredWorkersCount || 0) / (event.requiredWorkersCount || 1)) * 100))}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Organizer info + CTA */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <div
                        className="flex items-center space-x-2 group/org"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectOrganizer({ organizer, profile: organizerProfile });
                        }}
                        title="Click to view Organizer Profile"
                      >
                        <img
                          src={organizer.avatarUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80'}
                          alt={organizer.name}
                          className="w-6 h-6 rounded-full object-cover group-hover/org:ring-2 group-hover/org:ring-indigo-500 transition"
                        />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover/org:text-indigo-600 dark:group-hover/org:text-indigo-400 truncate max-w-[120px] transition">
                          {organizerProfile?.organizationName || organizer.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {user && (user.uid === organizer.uid || user.role === 'organizer') && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmEvent(event);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition"
                            title="Delete this event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent({ event, organizer, organizerProfile });
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/60 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/60 rounded-lg transition flex items-center gap-1"
                        >
                          <span>View Shift</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 7. FEATURED VERIFIED EVENT SPECIALISTS SHOWCASE */}
      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-10 space-y-6 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
              <BadgeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Verified Talent Showcase</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Meet Top-Rated Event Specialists in Your City
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Every staff member holds 100% verified credentials, positive director reviews, and emergency backup readiness.
            </p>
          </div>

          {onNavigateToTab && (
            <button
              onClick={() => onNavigateToTab('find-workers')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2.5 rounded-xl shadow-sm hover:shadow transition shrink-0"
            >
              <span>Explore All 4,850+ Crew</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {topSpecialists.map((spItem, idx) => {
            const w = spItem.worker || spItem;
            const p = spItem.profile || spItem;
            let skillsList: string[] = [];
            try {
              skillsList = JSON.parse(p?.skills || '[]');
            } catch {
              skillsList = ['Event Staff', 'Hospitality'];
            }

            return (
              <div
                key={w.uid || idx}
                onClick={() => setInspectWorker({ worker: w, profile: p })}
                className="bg-white dark:bg-slate-800/80 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4 group cursor-pointer text-slate-900 dark:text-slate-100"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="relative">
                      <img
                        src={w.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                        alt={w.name}
                        className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-100 dark:border-indigo-900 group-hover:border-indigo-500 transition"
                      />
                      <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-0.5 rounded-full ring-2 ring-white dark:ring-slate-800">
                        <Check className="w-3 h-3" />
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-lg">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span>{p?.rating || 4.9}</span>
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition text-sm mt-3">
                    {w.name}
                  </h3>
                  <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 truncate mt-0.5">
                    {p?.headline || 'Certified Event Coordinator'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>{p?.city || 'Bhopal'}, India</span>
                  </p>

                  {/* Skills Pills */}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {skillsList.slice(0, 2).map((sk: string, sIdx: number) => (
                      <span key={sIdx} className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Expected</span>
                    <span className="font-extrabold text-slate-900 dark:text-white">₹{p?.expectedPayPerDay || 1200}/day</span>
                  </div>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold text-xs group-hover:underline flex items-center gap-0.5">
                    View Profile →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 8. COMPARISON TABLE: EventStaff Pro vs Traditional Agencies vs WhatsApp Groups */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-10 shadow-sm space-y-6 transition-colors">
        <div className="max-w-3xl mx-auto text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800">
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Operational Quality Benchmark</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Why Modern Event Directors Choose EventStaff Pro
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            See how our tech-enabled staffing infrastructure compares with traditional agencies and unregulated WhatsApp groups.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-bold">Feature / Operational Metric</th>
                <th className="py-3 px-4 font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/60 rounded-t-xl">EventStaff Pro Platform</th>
                <th className="py-3 px-4 font-bold">Traditional Staffing Agency</th>
                <th className="py-3 px-4 font-bold">Informal WhatsApp Groups</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">Aadhaar & Background KYC</td>
                <td className="py-3.5 px-4 font-bold text-emerald-700 dark:text-emerald-400 bg-indigo-50/30 dark:bg-indigo-950/30 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>100% Digital KYC Verified</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">Manual / Inconsistent</td>
                <td className="py-3.5 px-4 text-rose-500 dark:text-rose-400">Zero Verification / Risky</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">On-Site Attendance Fraud Prevention</td>
                <td className="py-3.5 px-4 font-bold text-emerald-700 dark:text-emerald-400 bg-indigo-50/30 dark:bg-indigo-950/30">
                  <span className="flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Dynamic 6-Digit OTP Arrival</span>
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">Paper signatures (Ghost shifts common)</td>
                <td className="py-3.5 px-4 text-rose-500 dark:text-rose-400">No tracking / Frequent no-shows</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">Payment Security & Timelines</td>
                <td className="py-3.5 px-4 font-bold text-emerald-700 dark:text-emerald-400 bg-indigo-50/30 dark:bg-indigo-950/30 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Escrow Settlement in 2 Hours</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">30 - 60 Days delayed invoicing</td>
                <td className="py-3.5 px-4 text-rose-500 dark:text-rose-400">Disputed pay & non-payment risks</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">Emergency Standby Replacement</td>
                <td className="py-3.5 px-4 font-bold text-emerald-700 dark:text-emerald-400 bg-indigo-50/30 dark:bg-indigo-950/30 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>45-Min Automated Standby Pool</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">2 - 4 hours with 50% markup</td>
                <td className="py-3.5 px-4 text-rose-500 dark:text-rose-400">No replacement available</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">In-App Shift Chat & GPS Location</td>
                <td className="py-3.5 px-4 font-bold text-emerald-700 dark:text-emerald-400 bg-indigo-50/30 dark:bg-indigo-950/30 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Dedicated Live Event Chat</span>
                </td>
                <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">Phone calls & middleman friction</td>
                <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">Chaotic 500-member group spam</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 9. SECTION: HOW IT WORKS (DUAL TRACK WORKFLOW) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-10 shadow-sm space-y-8 transition-colors">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800">
            <Zap className="w-3.5 h-3.5" />
            <span>End-to-End Operational Workflow</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            How EventStaff Pro Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            A transparent, tech-enabled staffing pipeline designed to eliminate no-shows, streamline attendance, and guarantee fast payouts.
          </p>

          {/* Interactive Role Switcher */}
          <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold pt-1">
            <button
              onClick={() => setWorkflowRole('organizer')}
              className={`px-4 py-2 rounded-lg transition ${
                workflowRole === 'organizer'
                  ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              For Event Organizers & Directors
            </button>
            <button
              onClick={() => setWorkflowRole('worker')}
              className={`px-4 py-2 rounded-lg transition ${
                workflowRole === 'worker'
                  ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              For Event Staff & Freelancers
            </button>
          </div>
        </div>

        {/* Workflow Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {workflowRole === 'organizer' ? (
            <>
              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">01. POST</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Post Shift Requirements</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Specify headcount, event venue, shift timings, uniform guidelines, and daily wage rates in minutes.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">02. HIRE</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Review & Shortlist</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Screen candidates by past event director ratings, verified Aadhaar credentials, and specific event skillsets.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">03. VERIFY</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">On-Site OTP Check-In</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Workers arrive at your venue and present a 6-digit dynamic OTP to confirm check-in with zero attendance fraud.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">04. SETTLE</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Automated Escrow Pay</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Release payments directly to staff bank accounts on shift completion with 1-click escrow settlement.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">01. PROFILE</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">One-Time Digital KYC</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Set up your profile, highlight your event experience, and verify your ID to unlock premium shifts.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">02. APPLY</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Browse & Instant Apply</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Find gigs near you across concerts, expos, and festivals with guaranteed daily wages visible upfront.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">03. WORK</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Report & Verify OTP</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Arrive at the event venue, report to the event director, and verify your attendance with your unique OTP.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">04. EARN</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">Guaranteed Daily Payout</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Receive payment transferred directly to your bank account or UPI within hours of shift checkout.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 10. SECTION: TRUST & OPERATIONAL RIGOR PILLARS */}
      <div className="space-y-6">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Operational Rigor</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Engineered For Zero No-Shows
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Event producers trust EventStaff Pro because our strict operational standards protect your event's reputation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">100% ID Verified</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Every staff member undergoes Aadhaar and government document verification before being approved for shifts.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">Tamper-Proof OTP Check-In</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Dynamic single-use OTP codes ensure only physically present, assigned staff can check in on the event floor.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">Escrow Payment Vault</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Budgets are securely escrowed prior to event day, guaranteeing punctual payment to staff and peace of mind for organizers.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">Emergency Standby Pool</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Automated standby crew buffers ensure replacements can be deployed on-site within 45 minutes in case of emergency.
            </p>
          </div>
        </div>
      </div>

      {/* 11. ACTIVE CITY WORKFORCE HUBS */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-10 shadow-sm space-y-6 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
              <Compass className="w-3.5 h-3.5" />
              <span>National Operations Footprint</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Active Event Staffing Hubs
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Click any city hub to inspect real-time available shifts and venue listings.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { city: 'Bhopal', crew: '620+ Crew', avg: '₹1,000/d', venues: 'IISER, Ravindra Bhavan' },
            { city: 'Indore', crew: '740+ Crew', avg: '₹1,200/d', venues: 'Brilliant Convention, Labh' },
            { city: 'Delhi NCR', crew: '1,450+ Crew', avg: '₹1,500/d', venues: 'Pragati Maidan, Yashobhoomi' },
            { city: 'Mumbai', crew: '1,120+ Crew', avg: '₹1,600/d', venues: 'Jio World, Nesco Goregaon' },
            { city: 'Bengaluru', crew: '980+ Crew', avg: '₹1,400/d', venues: 'BIEC, Manpho Convention' },
            { city: 'Jaipur', crew: '480+ Crew', avg: '₹1,100/d', venues: 'JECC, Diggi Palace' },
          ].map((hub, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setCity(hub.city);
                window.scrollTo({ top: 900, behavior: 'smooth' });
              }}
              className={`p-3.5 rounded-2xl text-left border transition-all ${
                city === hub.city
                  ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-300 dark:border-indigo-600 ring-2 ring-indigo-500 shadow-sm'
                  : 'bg-slate-50/80 dark:bg-slate-800/80 hover:bg-slate-100/80 dark:hover:bg-slate-700/80 border-slate-200/80 dark:border-slate-700'
              }`}
            >
              <div className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-sm">{hub.city}</div>
              <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 mt-1">{hub.crew}</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Avg. {hub.avg}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 12. TESTIMONIALS & CASE STUDIES */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-slate-800 space-y-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-indigo-900/30 via-transparent to-transparent"></div>

        <div className="relative max-w-2xl mx-auto text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-indigo-300 border border-white/10">
            <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
            <span>Client & Crew Success Stories</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Trusted by Event Directors & Active Crew
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Hear from leading event production houses and certified workforce members who rely on EventStaff Pro.
          </p>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex text-amber-400 gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic">
                "We staffed 42 registration executives and VIP hosts across 3 days for the Central India Tech Summit. The OTP check-in saved us hours of manual attendance tracking, and every single worker was punctual."
              </p>
            </div>
            <div className="pt-3 border-t border-slate-700/60 flex items-center space-x-3">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80"
                alt="Priya Sharma"
                className="w-10 h-10 rounded-full object-cover border-2 border-indigo-400"
              />
              <div>
                <h4 className="text-xs font-bold text-white">Priya Sharma</h4>
                <p className="text-[11px] text-slate-400">Director · Central India Tech Conclave</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex text-amber-400 gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic">
                "Managing crowd flow for 12,000 attendees requires disciplined marshals. The EventStaff Pro crew arrived 30 minutes early, wore clean uniforms, and took charge of the main stage barricades professionally."
              </p>
            </div>
            <div className="pt-3 border-t border-slate-700/60 flex items-center space-x-3">
              <img
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
                alt="Vikramaditya Rathore"
                className="w-10 h-10 rounded-full object-cover border-2 border-indigo-400"
              />
              <div>
                <h4 className="text-xs font-bold text-white">Vikramaditya Rathore</h4>
                <p className="text-[11px] text-slate-400">Operations Head · Heritage Cultural Expo</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700/80 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex text-amber-400 gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic">
                "As an event coordinator, I get guaranteed weekend shift bookings with transparent daily pay. The payment arrives directly in my bank account on the same day as soon as the shift completes."
              </p>
            </div>
            <div className="pt-3 border-t border-slate-700/60 flex items-center space-x-3">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                alt="Rahul Kumar"
                className="w-10 h-10 rounded-full object-cover border-2 border-indigo-400"
              />
              <div>
                <h4 className="text-xs font-bold text-white">Rahul Kumar</h4>
                <p className="text-[11px] text-slate-400">Certified Event Coordinator · Bhopal</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 13. FREQUENTLY ASKED QUESTIONS */}
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Got Questions?</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Everything you need to know about hiring staff, OTP check-in, and guaranteed payouts.
          </p>
        </div>

        <div className="space-y-3">
          {[
            {
              q: 'How does the OTP verification system work on-site?',
              a: 'When an event starts, each assigned worker receives a secure, dynamic 6-digit OTP code in their dashboard. Upon reaching the venue, they present this OTP to the Event Director, who verifies it in real-time. This ensures zero proxy attendance and logs the exact check-in timestamp.'
            },
            {
              q: 'How quickly are event workers paid after completing their shift?',
              a: 'Once the shift concludes and the Organizer verifies check-out, payouts are automatically released from escrow directly into the worker’s registered bank account or UPI ID. There are no payment delays or long invoicing cycles.'
            },
            {
              q: 'How does EventStaff Pro verify workers before they apply to shifts?',
              a: 'Every worker must complete digital KYC including government-issued identification (Aadhaar/PAN/Voter ID), emergency contact details, and prior event staffing references. Profiles display badges and completed shift ratings from verified event directors.'
            },
            {
              q: 'What happens if a hired worker cancels or does not arrive?',
              a: 'Our platform maintains active standby pools in every supported city. If an assigned worker cancels or does not check in within 30 minutes of call-time, organizers can dispatch pre-notified standby replacements with a single click.'
            },
            {
              q: 'Can organizers hire multi-day staff teams across different roles?',
              a: 'Yes. Organizers can create single-day or multi-day gigs with custom slot breakdowns (e.g. 5 Hostesses, 10 Security Marshals, 4 Audio/Visual Crew) with customized daily pay rates and individual reporting instructions.'
            },
            {
              q: 'What are the charges or platform fees for event organizers?',
              a: 'Event organizers only deposit the worker wages into the secure escrow vault. Basic job posting, OTP check-in terminals, and candidate screening are included free with no hidden recurring subscription charges.'
            }
          ].map((faq, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden transition"
            >
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-slate-900 dark:text-white text-xs sm:text-sm"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    openFaq === idx ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 14. FINAL DUAL-ACTION CONVERSION BANNER */}
      <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 text-white rounded-3xl p-8 sm:p-14 shadow-2xl border border-indigo-800/60 relative overflow-hidden text-center space-y-6">
        <div className="max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-indigo-200 border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Join 5,000+ Event Professionals</span>
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Ready to Transform Your Event Workforce?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
            Whether you need 50 coordinators for a corporate conclave or you want to earn daily pay at premier festivals, get started in under 2 minutes.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {user?.role === 'organizer' ? (
            <button
              onClick={onOpenCreateEvent}
              className="w-full sm:w-auto px-7 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-950/40 transition flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Publish Event Shift</span>
            </button>
          ) : (
            <button
              onClick={() => onOpenAuth('register', 'organizer')}
              className="w-full sm:w-auto px-7 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-950/40 transition flex items-center justify-center gap-2"
            >
              <Building className="w-4 h-4" />
              <span>Hire Event Staff</span>
            </button>
          )}

          <button
            onClick={() => onOpenAuth('register', 'worker')}
            className="w-full sm:w-auto px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-xl border border-white/20 backdrop-blur-md transition flex items-center justify-center gap-2"
          >
            <Briefcase className="w-4 h-4 text-emerald-400" />
            <span>Apply as Event Staff</span>
          </button>
        </div>
      </div>

      {/* MODAL 1: EVENT DETAIL & APPLY MODAL */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col text-slate-900 dark:text-slate-100 transition-colors">
            {/* Modal Header */}
            <div className="relative h-44 sm:h-52 w-full overflow-hidden shrink-0">
              <img
                src={selectedEvent.event.imageUrl || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1000&auto=format&fit=crop&q=80'}
                alt={selectedEvent.event.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="absolute top-4 right-4 p-2 bg-black/40 hover:bg-black/60 rounded-full text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span className="px-2.5 py-0.5 text-xs font-semibold bg-indigo-600 rounded-md">
                  {selectedEvent.event.category}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold mt-1 leading-tight">
                  {selectedEvent.event.title}
                </h3>
              </div>
            </div>

            {/* Modal Scroll Content */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-700 dark:text-slate-300 text-xs sm:text-sm">
              {/* Payment & Key Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Worker Salary</span>
                  <span className="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400">₹{selectedEvent.event.workerSalary}<span className="text-xs font-normal text-slate-500 dark:text-slate-400">/day</span></span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Date</span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{selectedEvent.event.date}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Shift Timing</span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{selectedEvent.event.startTime} - {selectedEvent.event.endTime}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block">Staff Slots</span>
                  <span className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400">{selectedEvent.event.requiredWorkersCount} Needed</span>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider mb-1.5">Event Overview & Scope</h4>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50/60 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  {selectedEvent.event.description}
                </p>
              </div>

              {/* Location & Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider mb-1.5">Venue & Landmark</h4>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{selectedEvent.event.venue}</div>
                    <div className="text-slate-600 dark:text-slate-400 text-xs">{selectedEvent.event.fullAddress}</div>
                    <div className="text-slate-500 dark:text-slate-400 text-xs">City: {selectedEvent.event.city}</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider mb-1.5">Dress Code & Instructions</h4>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                    <p className="text-slate-600 dark:text-slate-300 text-xs">
                      {selectedEvent.event.additionalInstructions || 'Wear black trousers and comfortable shoes. Reporting details will be provided upon acceptance.'}
                    </p>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Gender Requirement: <strong className="text-slate-700 dark:text-slate-200">{selectedEvent.event.genderRequirement || 'Any'}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Organizer Card */}
              <div
                className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-800 rounded-xl flex items-center justify-between cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-950/70 transition group"
                onClick={() => setInspectOrganizer({ organizer: selectedEvent.organizer, profile: selectedEvent.organizerProfile })}
                title="Click to view verified Organizer details"
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={selectedEvent.organizer.avatarUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80'}
                    alt={selectedEvent.organizer.name}
                    className="w-10 h-10 rounded-xl object-cover group-hover:ring-2 group-hover:ring-indigo-500 transition"
                  />
                  <div>
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                      {selectedEvent.organizerProfile?.organizationName || selectedEvent.organizer.name}
                    </h5>
                    <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">Verified Event Director</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-1 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 text-indigo-800 dark:text-indigo-300 rounded-lg">
                    ⭐ 4.9 Rating
                  </span>
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold hidden sm:inline group-hover:underline">
                    View Profile →
                  </span>
                </div>
              </div>

              {/* Worker Application Section */}
              {user?.role === 'worker' ? (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                    Submit Application for this Shift
                  </h4>
                  <textarea
                    rows={2}
                    value={applyNote}
                    onChange={(e) => setApplyNote(e.target.value)}
                    placeholder="Add a brief note about your experience (e.g. 'I have handled VIP check-in at 5 collegiate festivals and am punctual')..."
                    className="w-full text-xs p-3 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  />

                  {applyError && (
                    <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs rounded-xl flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{applyError}</span>
                    </div>
                  )}

                  {applySuccess && (
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{applySuccess}</span>
                    </div>
                  )}
                </div>
              ) : !user ? (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-center space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    Want to work at this event? Sign in or register as a Worker to apply!
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => { setSelectedEvent(null); onOpenAuth('login', 'worker'); }}
                      className="px-3.5 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl hover:bg-slate-100 dark:hover:bg-slate-600 transition"
                    >
                      Log In as Worker
                    </button>
                    <button
                      onClick={() => { setSelectedEvent(null); onOpenAuth('register', 'worker'); }}
                      className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition shadow-sm"
                    >
                      Register as Worker
                    </button>
                  </div>
                </div>
              ) : (
                /* When logged in as Organizer: Show clean organizer event badge, NO worker prompts */
                <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800 rounded-xl flex items-center justify-between text-xs text-indigo-900 dark:text-indigo-200">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>
                      {selectedEvent.organizer.uid === user.uid
                        ? 'You are the registered Organizer for this event.'
                        : `Hosted by ${selectedEvent.organizerProfile?.organizationName || selectedEvent.organizer.name}.`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectOrganizer({ organizer: selectedEvent.organizer, profile: selectedEvent.organizerProfile })}
                    className="font-semibold text-indigo-700 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-200 underline"
                  >
                    Organization Details
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
                >
                  Close
                </button>
                {user && (user.uid === selectedEvent.organizer.uid || user.role === 'organizer') && (
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmEvent(selectedEvent.event)}
                    className="px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 rounded-xl transition flex items-center gap-1.5"
                    title="Delete this event listing"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Event</span>
                  </button>
                )}
              </div>

              {user?.role === 'worker' && (
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={applying || !!applySuccess}
                  className="px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-md shadow-indigo-200 dark:shadow-none transition flex items-center space-x-1.5"
                >
                  {applying ? (
                    <span>Submitting...</span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Apply Now (₹{selectedEvent.event.workerSalary}/day)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DEDICATED ORGANIZER PROFILE MODAL */}
      {inspectOrganizer && (
        <OrganizerProfileModal
          isOpen={!!inspectOrganizer}
          onClose={() => setInspectOrganizer(null)}
          organizer={inspectOrganizer.organizer}
          profile={inspectOrganizer.profile}
        />
      )}

      {/* MODAL 3: WORKER PROFILE MODAL */}
      {inspectWorker && (
        <WorkerProfileModal
          isOpen={!!inspectWorker}
          onClose={() => setInspectWorker(null)}
          worker={inspectWorker.worker}
          profile={inspectWorker.profile}
        />
      )}

      {/* MODAL 4: DELETE EVENT CONFIRMATION MODAL */}
      {deleteConfirmEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-slate-900 dark:text-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1.5">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">Delete Event?</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-800 dark:text-slate-200">"{deleteConfirmEvent.title}"</strong>?
              </p>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                This will permanently delete the event listing and remove it from all worker profiles, applications, and rosters.
              </p>
            </div>
            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                disabled={deletingEventId === deleteConfirmEvent.id}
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

      {/* Toast Notification */}
      {eventToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom duration-200">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center space-x-2 ${
              eventToast.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            {eventToast.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            )}
            <span>{eventToast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
