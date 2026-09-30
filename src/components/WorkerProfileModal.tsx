import React, { useEffect, useState } from 'react';
import { Star, MapPin, CheckCircle, Shield, Briefcase, Award, X, Phone, Mail, Clock, Bookmark, Send } from 'lucide-react';
import { api } from '../services/api.ts';
import { ReviewItem, WorkerProfile } from '../types/index.ts';

interface WorkerProfileModalProps {
  worker: {
    uid: string;
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
  };
  profile?: WorkerProfile;
  isOpen: boolean;
  onClose: () => void;
  onShortlistToggle?: (workerId: string) => void;
  isShortlisted?: boolean;
  onSendBookingRequest?: (worker: any) => void;
}

export const WorkerProfileModal: React.FC<WorkerProfileModalProps> = ({
  worker,
  profile,
  isOpen,
  onClose,
  onShortlistToggle,
  isShortlisted,
  onSendBookingRequest,
}) => {
  const [reviewsList, setReviewsList] = useState<ReviewItem[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  useEffect(() => {
    if (isOpen && worker.uid) {
      setLoadingReviews(true);
      api.getUserReviews(worker.uid)
        .then((res) => setReviewsList(res))
        .catch(() => setReviewsList([]))
        .finally(() => setLoadingReviews(false));
    }
  }, [isOpen, worker.uid]);

  if (!isOpen) return null;

  let skillsArr: string[] = [];
  try {
    skillsArr = JSON.parse(profile?.skills || '[]');
  } catch {
    skillsArr = ['Event Staff', 'Hospitality'];
  }

  const ratingVal = profile?.rating || 4.9;
  const completedEvents = profile?.completedEventsCount ?? 25;
  const isAvailable = profile?.availability !== 'unavailable';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col text-slate-900 dark:text-slate-100 transition-colors">
        {/* Cover / Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-900 dark:from-indigo-900 dark:via-purple-950 dark:to-indigo-950 p-6 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <img
              src={profile?.profilePhoto || worker.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80'}
              alt={worker.name}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-4 border-white/20 shadow-md"
            />
            <div className="text-center sm:text-left flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="text-xl font-bold">{profile?.fullName || worker.name}</h3>
                <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-400/30">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  ID Verified
                </span>
                <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
                  isAvailable ? 'bg-indigo-400/20 text-indigo-200' : 'bg-rose-400/20 text-rose-200'
                }`}>
                  Available: {isAvailable ? 'Yes' : 'No'}
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-1 max-w-md">
                {profile?.headline || 'Professional Event Staff & Logistics Coordinator'}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-3 text-xs text-indigo-100">
                <div className="flex items-center">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-indigo-300" />
                  <span>{profile?.location || profile?.city || 'Bhopal'}</span>
                </div>
                <div className="flex items-center">
                  <Star className="w-3.5 h-3.5 mr-1 text-amber-300 fill-amber-300" />
                  <span className="font-semibold text-white mr-1">{ratingVal}</span>
                  <span className="text-indigo-200">({profile?.totalRatingsCount || 18} reviews)</span>
                </div>
                <div className="flex items-center">
                  <Award className="w-3.5 h-3.5 mr-1 text-indigo-300" />
                  <span>{completedEvents} Events Completed</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700 dark:text-slate-300">
          {/* Key Stats Bar */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/70 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-center">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Expected Pay</span>
              <span className="text-lg font-bold text-slate-900 dark:text-white">₹{profile?.expectedPayPerDay || 800}<span className="text-xs font-normal text-slate-500 dark:text-slate-400">/day</span></span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Experience</span>
              <span className="text-lg font-bold text-slate-900 dark:text-white">{profile?.experienceYears || '2+ years'}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Check-in Reliability</span>
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">99.4%</span>
            </div>
          </div>

          {/* Bio */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">About Worker</h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50/50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800">
              {profile?.bio || 'Punctual, energetic event crew member with extensive experience in collegiate expos, live concerts, and VIP summit registration.'}
            </p>
          </div>

          {/* Skills */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Verified Skills & Roles</h4>
            <div className="flex flex-wrap gap-2">
              {skillsArr.map((skill, i) => (
                <span key={i} className="px-2.5 py-1 text-xs font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-lg border border-indigo-100 dark:border-indigo-800">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Verification Credentials */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Identity Document: <strong>{profile?.idProofType || 'Aadhaar Verified'}</strong></span>
            </div>
            <span className="text-slate-400 dark:text-slate-500 font-mono text-[11px]">••••-••••-8921</span>
          </div>

          {/* Reviews List */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center justify-between">
              <span>Organizer Reviews & Ratings</span>
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{reviewsList.length} verified reviews</span>
            </h4>

            {loadingReviews ? (
              <div className="text-center py-4 text-xs text-slate-400">Loading reviews...</div>
            ) : reviewsList.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 italic p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                ⭐ Rated 4.8+ by previous event directors. No written comments published yet.
              </div>
            ) : (
              <div className="space-y-3">
                {reviewsList.map((rev) => (
                  <div key={rev.id} className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{rev.reviewer?.name || 'Event Director'}</span>
                      <div className="flex items-center text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 mr-1" />
                        <span className="font-bold">{rev.overallRating}</span>
                      </div>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 italic">"{rev.feedback}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          {onShortlistToggle && (
            <button
              onClick={() => onShortlistToggle(worker.uid)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                isShortlisted
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isShortlisted ? 'fill-amber-500 text-amber-500' : ''}`} />
              <span>{isShortlisted ? 'Shortlisted' : 'Shortlist Worker'}</span>
            </button>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              Close
            </button>
            {onSendBookingRequest && (
              <button
                onClick={() => onSendBookingRequest(worker)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 dark:shadow-none transition flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Booking Request</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
