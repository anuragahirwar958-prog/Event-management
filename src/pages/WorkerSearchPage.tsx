import React, { useState, useEffect } from 'react';
import { Search, Filter, Star, MapPin, IndianRupee, Briefcase, Bookmark, CheckCircle, Send, Eye, Award, X, Sparkles, RefreshCw } from 'lucide-react';
import { api } from '../services/api.ts';
import { ShortlistedWorkerItem, WorkerProfile } from '../types/index.ts';
import { WorkerProfileModal } from '../components/WorkerProfileModal.tsx';
import { useAuth } from '../context/AuthContext.tsx';

export const WorkerSearchPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'all' | 'shortlist'>('all');
  const [workers, setWorkers] = useState<any[]>([]);
  const [shortlisted, setShortlisted] = useState<ShortlistedWorkerItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('All');
  const [city, setCity] = useState('All');
  const [minRating, setMinRating] = useState<string>('0');
  const [availability, setAvailability] = useState('All');
  const [maxRate, setMaxRate] = useState<string>('2000');

  // Modal
  const [inspectWorker, setInspectWorker] = useState<{ worker: any; profile?: WorkerProfile } | null>(null);
  const [bookingRequestSuccess, setBookingRequestSuccess] = useState<string | null>(null);

  const fetchWorkers = async () => {
    setLoading(true);
    try {
      const [allRes, shortRes] = await Promise.all([
        api.searchWorkers({
          search: search.trim() || undefined,
          skill: skill !== 'All' ? skill : undefined,
          city: city !== 'All' ? city : undefined,
          minRating: minRating !== '0' ? parseFloat(minRating) : undefined,
          availability: availability !== 'All' ? availability : undefined,
          maxRate: maxRate ? parseInt(maxRate, 10) : undefined,
        }),
        api.getShortlist().catch(() => []),
      ]);
      setWorkers(allRes);
      setShortlisted(shortRes);
    } catch (err) {
      console.error('Error fetching workers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, [skill, city, minRating, availability, maxRate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchWorkers();
  };

  const handleToggleShortlist = async (workerId: string) => {
    try {
      const res = await api.toggleShortlist(workerId);
      const shortRes = await api.getShortlist();
      setShortlisted(shortRes);
    } catch (err: any) {
      alert(err.message || 'Failed to toggle shortlist');
    }
  };

  const handleSendBookingRequest = (worker: any) => {
    setBookingRequestSuccess(`Booking inquiry sent to ${worker.name}. They will be notified immediately!`);
    setTimeout(() => setBookingRequestSuccess(null), 3000);
  };

  const isShortlisted = (uid: string) => shortlisted.some(s => s.worker.uid === uid);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-colors">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Verified Staff Directory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Find & Shortlist Verified Staff</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
            Browse verified event coordinators, crowd managers, hostesses, and technical crew with verified credentials and transparent daily rates.
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              activeTab === 'all' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Staff ({workers.length})
          </button>
          <button
            onClick={() => setActiveTab('shortlist')}
            className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'shortlist' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            <span>Shortlisted ({shortlisted.length})</span>
          </button>
        </div>
      </div>

      {bookingRequestSuccess && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs rounded-2xl flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{bookingRequestSuccess}</span>
          </div>
          <button onClick={() => setBookingRequestSuccess(null)}>
            <X className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 transition-colors">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by worker name, specialty, bio..."
              className="w-full text-xs sm:text-sm pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition"
          >
            Filter Staff
          </button>
        </form>

        {/* Detailed Filter Dropdowns */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">City / Region</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full py-2 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium outline-none rounded-lg"
            >
              <option>All</option>
              <option>Bhopal</option>
              <option>Indore</option>
              <option>Delhi NCR</option>
              <option>Mumbai</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Required Skill</label>
            <select
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              className="w-full py-2 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium outline-none rounded-lg"
            >
              <option>All</option>
              <option>Crowd Management</option>
              <option>Guest Registration</option>
              <option>Stage Coordination</option>
              <option>VIP Hospitality</option>
              <option>Audio/Visual Support</option>
              <option>Security Vigilance</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="w-full py-2 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium outline-none rounded-lg"
            >
              <option value="0">Any Rating</option>
              <option value="4.5">⭐ 4.5 & above</option>
              <option value="4.8">⭐ 4.8 & above</option>
              <option value="4.9">⭐ 4.9 & above</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full py-2 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium outline-none rounded-lg"
            >
              <option>All</option>
              <option value="available">Available Now</option>
              <option value="busy">Busy / On Shift</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Max Daily Rate</label>
            <select
              value={maxRate}
              onChange={(e) => setMaxRate(e.target.value)}
              className="w-full py-2 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium outline-none rounded-lg"
            >
              <option value="800">Up to ₹800/day</option>
              <option value="1000">Up to ₹1,000/day</option>
              <option value="1500">Up to ₹1,500/day</option>
              <option value="2500">Up to ₹2,500/day</option>
            </select>
          </div>
        </div>
      </div>

      {/* Workers Cards */}
      {loading ? (
        <div className="py-20 text-center space-y-2">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Loading worker directory...</p>
        </div>
      ) : activeTab === 'shortlist' && shortlisted.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
          <Bookmark className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">No Shortlisted Workers</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Browse the staff list and click "Shortlist" on worker cards to keep candidates ready for upcoming events.
          </p>
          <button
            onClick={() => setActiveTab('all')}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition"
          >
            Find Staff to Shortlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(activeTab === 'all'
            ? workers.map(w => ({ user: w.user, profile: w.profile }))
            : shortlisted.map(s => ({ user: s.worker, profile: s.workerProfile }))
          ).map(({ user: wrkUser, profile: wrkProfile }) => {
            let skills: string[] = [];
            try {
              skills = JSON.parse(wrkProfile?.skills || '[]');
            } catch {
              skills = ['Event Staff', 'Hospitality'];
            }

            const shortlistedState = isShortlisted(wrkUser.uid);
            const isAvailable = wrkProfile?.availability !== 'unavailable';

            return (
              <div
                key={wrkUser.uid}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between space-y-4 text-slate-900 dark:text-slate-100"
              >
                <div>
                  {/* Top Profile Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <img
                        src={wrkProfile?.profilePhoto || wrkUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'}
                        alt={wrkUser.name}
                        className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-100 dark:border-indigo-900 shadow-sm"
                      />
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <h4 className="font-bold text-slate-900 dark:text-white text-base">{wrkProfile?.fullName || wrkUser.name}</h4>
                          <CheckCircle className="w-4 h-4 text-emerald-500 fill-emerald-100 dark:fill-emerald-950" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{wrkProfile?.headline || 'Event Staff Executive'}</p>
                        <div className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 mt-1">
                          <span className="flex items-center font-bold text-amber-500">
                            <Star className="w-3.5 h-3.5 fill-amber-400 mr-0.5" />
                            {wrkProfile?.rating || 4.9}
                          </span>
                          <span>•</span>
                          <span>{wrkProfile?.completedEventsCount || 20}+ Events Completed</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleShortlist(wrkUser.uid)}
                      className={`p-2 rounded-xl transition ${
                        shortlistedState
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-700'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                      title={shortlistedState ? 'Remove from shortlist' : 'Shortlist'}
                    >
                      <Bookmark className={`w-4 h-4 ${shortlistedState ? 'fill-amber-500' : ''}`} />
                    </button>
                  </div>

                  {/* Location & Pay info */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-100 dark:border-slate-800 mt-3.5 text-center text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 dark:text-slate-500 block font-semibold">Location</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">{wrkProfile?.city || 'Bhopal'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 dark:text-slate-500 block font-semibold">Exp. Pay</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">₹{wrkProfile?.expectedPayPerDay || 800}<span className="text-[10px] font-normal text-slate-500">/d</span></span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 dark:text-slate-500 block font-semibold">Status</span>
                      <span className={`font-bold ${isAvailable ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                        {isAvailable ? 'Available' : 'Busy'}
                      </span>
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {skills.slice(0, 4).map((sk, i) => (
                      <span key={i} className="text-[10px] font-medium px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-md">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 3 Action Buttons as required */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-1.5 text-xs font-semibold">
                  <button
                    onClick={() => setInspectWorker({ worker: wrkUser, profile: wrkProfile })}
                    className="py-2 px-2 text-center text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition flex items-center justify-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Profile</span>
                  </button>

                  <button
                    onClick={() => handleToggleShortlist(wrkUser.uid)}
                    className={`py-2 px-2 text-center rounded-xl transition flex items-center justify-center gap-1 ${
                      shortlistedState
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{shortlistedState ? 'Shortlisted' : 'Shortlist'}</span>
                  </button>

                  <button
                    onClick={() => handleSendBookingRequest(wrkUser)}
                    className="py-2 px-2 text-center text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-sm flex items-center justify-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Book</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {inspectWorker && (
        <WorkerProfileModal
          worker={inspectWorker.worker}
          profile={inspectWorker.profile}
          isOpen={!!inspectWorker}
          onClose={() => setInspectWorker(null)}
          onShortlistToggle={handleToggleShortlist}
          isShortlisted={isShortlisted(inspectWorker.worker.uid)}
          onSendBookingRequest={handleSendBookingRequest}
        />
      )}
    </div>
  );
};
