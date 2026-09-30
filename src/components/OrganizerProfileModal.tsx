import React, { useEffect, useState } from 'react';
import { Building2, MapPin, Globe, Star, Calendar, CheckCircle2, ShieldCheck, Mail, Phone, X, MessageSquare, ExternalLink } from 'lucide-react';
import { OrganizerProfile } from '../types/index.ts';

interface OrganizerProfileModalProps {
  organizer: {
    uid: string;
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
  };
  profile?: OrganizerProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenChat?: (partnerId: string) => void;
}

export const OrganizerProfileModal: React.FC<OrganizerProfileModalProps> = ({
  organizer,
  profile,
  isOpen,
  onClose,
  onOpenChat,
}) => {
  if (!isOpen) return null;

  const orgName = profile?.organizationName || organizer.name;
  const rating = profile?.rating || 4.9;
  const totalEvents = profile?.totalEventsCount ?? 12;
  const completedEvents = profile?.completedEventsCount ?? 11;
  const city = profile?.city || profile?.location || 'Bhopal, India';
  const bio = profile?.bio || 'Certified event production agency delivering premium corporate conferences, cultural expos, and hospitality experiences across Central India.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-purple-800 p-6 sm:p-8 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <img
              src={profile?.logoUrl || organizer.avatarUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80'}
              alt={orgName}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-4 border-white/20 shadow-md bg-white shrink-0"
            />
            <div className="text-center sm:text-left flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight truncate">{orgName}</h2>
                <span className="inline-flex items-center text-xs font-semibold px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-400/30">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                  Verified Organizer
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-1">
                Event Director: <strong className="text-white font-medium">{organizer.name}</strong>
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mt-3 text-xs text-indigo-100">
                <div className="flex items-center">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-indigo-300" />
                  <span>{city}</span>
                </div>
                <div className="flex items-center">
                  <Star className="w-3.5 h-3.5 mr-1 text-amber-300 fill-amber-300" />
                  <span className="font-semibold text-white mr-1">{rating}</span>
                  <span className="text-indigo-200">({profile?.totalRatingsCount || 24} ratings)</span>
                </div>
                <div className="flex items-center">
                  <Calendar className="w-3.5 h-3.5 mr-1 text-indigo-300" />
                  <span>{completedEvents} Events Managed</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body - Purely Organizer Information */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700 dark:text-slate-200">
          {/* Key Metrics */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-center">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">Total Hosted</span>
              <span className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">{totalEvents} Events</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">Successfully Completed</span>
              <span className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400">{completedEvents}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">Staff Satisfaction</span>
              <span className="text-lg sm:text-xl font-extrabold text-indigo-600 dark:text-indigo-400">98% Positive</span>
            </div>
          </div>

          {/* About Organization */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">About Organization</h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
              {bio}
            </p>
          </div>

          {/* Organization Verification & Contact Info */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Official Contact & Credentials</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold block">Official Email</span>
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate block">
                    {profile?.contactEmail || organizer.email}
                  </span>
                </div>
              </div>

              {profile?.contactPhone || organizer.phone ? (
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold block">Phone</span>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate block">
                      {profile?.contactPhone || organizer.phone}
                    </span>
                  </div>
                </div>
              ) : null}

              {profile?.website && (
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center space-x-3 sm:col-span-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold block">Website</span>
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 truncate"
                    >
                      <span>{profile.website}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Organizer Trust Badges */}
          <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-800 flex items-center justify-between text-xs text-indigo-900 dark:text-indigo-200">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Prompt Staff Payouts & Timely Check-ins verified by EventStaff Pro</span>
            </div>
            <span className="font-semibold text-indigo-700 dark:text-indigo-400 hidden sm:inline">Certified Host</span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600 transition"
          >
            Close
          </button>

          {onOpenChat && (
            <button
              onClick={() => {
                onClose();
                onOpenChat(organizer.uid);
              }}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 dark:shadow-none transition flex items-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Send Message</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
