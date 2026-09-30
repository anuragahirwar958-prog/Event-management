import React, { useState } from 'react';
import { Sparkles, Calendar, Users, QrCode, CreditCard, LogOut, User as UserIcon, Plus, ShieldCheck, ArrowRightLeft, Menu, X, ShieldAlert, KeyRound, UserPlus, LogIn, MessageSquare, Briefcase, Sun, Moon, MessageSquarePlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { NotificationDropdown } from './NotificationDropdown.tsx';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenCreateEvent: () => void;
  onOpenAuth: (mode?: 'login' | 'register', role?: 'organizer' | 'worker') => void;
  onOpenFeedback?: () => void;
  onOpenPaymentHistory?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenCreateEvent,
  onOpenAuth,
  onOpenFeedback,
  onOpenPaymentHistory,
}) => {
  const { user, logout, demoSwitch } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = user?.role || 'guest';

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-2.5 cursor-pointer select-none" onClick={() => setActiveTab('events')}>
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-100 dark:shadow-none">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white">
            EventStaff <span className="text-indigo-600 dark:text-indigo-400 font-semibold text-xs px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-100/60 dark:border-indigo-800/80 ml-0.5">PRO</span>
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center space-x-1 text-xs">
          <button
            onClick={() => setActiveTab('events')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'events' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            Public Events
          </button>

          {role === 'organizer' && (
            <>
              <button
                onClick={() => setActiveTab('organizer-dashboard')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  activeTab === 'organizer-dashboard' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab('find-workers')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  activeTab === 'find-workers' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                Find Staff
              </button>
              <button
                onClick={() => setActiveTab('checkin')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  activeTab === 'checkin' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                Attendance
              </button>
            </>
          )}

          {role === 'worker' && (
            <>
              <button
                onClick={() => setActiveTab('worker-dashboard')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  activeTab === 'worker-dashboard' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                My Dashboard
              </button>
              <button
                onClick={() => setActiveTab('bookings')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  activeTab === 'bookings' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                My Shifts
              </button>
              <button
                onClick={() => setActiveTab('earnings')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  activeTab === 'earnings' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                Earnings
              </button>
            </>
          )}


        </nav>

        {/* Right Action buttons */}
        <div className="flex items-center space-x-2">
          {/* Light / Dark Mode Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 hover:rotate-90 transition-transform duration-300" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600 hover:-rotate-12 transition-transform duration-300" />
            )}
          </button>

          {/* Feedback Button */}
          <button
            type="button"
            onClick={onOpenFeedback}
            title="Give Platform Feedback & Suggestions"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold transition"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-500" />
            <span>Feedback</span>
          </button>

          {role === 'organizer' && (
            <button
              onClick={onOpenCreateEvent}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create Event</span>
            </button>
          )}

          {user && <NotificationDropdown onNavigate={(tab) => setActiveTab(tab)} />}

          {/* User Profile / Auth Actions */}
          {user ? (
            <div className="flex items-center space-x-2">
              {/* Profile Avatar & Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center space-x-2 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-slate-200/80 dark:border-slate-700/80"
                >
                  <img
                    src={user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                    alt={user.name}
                    className="w-8 h-8 rounded-lg object-cover"
                  />
                  <div className="text-left hidden lg:block pr-1">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate max-w-[120px]">{user.name}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{user.role}</span>
                  </div>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-800 shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{user.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-100 dark:border-indigo-800">
                          {user.role}
                        </span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">• Active</span>
                      </div>
                    </div>

                    <button
                      onClick={() => { setActiveTab('profile'); setProfileOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center space-x-2"
                    >
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      <span>My Profile & Settings</span>
                    </button>

                    {role === 'organizer' && (
                      <button
                        onClick={() => { setActiveTab('organizer-dashboard'); setProfileOpen(false); }}
                        className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center space-x-2"
                      >
                        <Calendar className="w-4 h-4 text-indigo-500" />
                        <span>Organizer Dashboard</span>
                      </button>
                    )}

                    {role === 'worker' && (
                      <button
                        onClick={() => { setActiveTab('worker-dashboard'); setProfileOpen(false); }}
                        className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center space-x-2"
                      >
                        <Briefcase className="w-4 h-4 text-indigo-500" />
                        <span>Worker Dashboard</span>
                      </button>
                    )}

                    <button
                      onClick={() => { onOpenPaymentHistory?.(); setProfileOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center space-x-2"
                    >
                      <CreditCard className="w-4 h-4 text-emerald-500" />
                      <span>Payment History & Razorpay</span>
                    </button>

                    <button
                      onClick={() => { onOpenFeedback?.(); setProfileOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center space-x-2"
                    >
                      <MessageSquarePlus className="w-4 h-4 text-indigo-500" />
                      <span>Share Platform Feedback</span>
                    </button>

                    <button
                      onClick={() => { logout(); setProfileOpen(false); }}
                      className="w-full text-left px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center space-x-2 border-t border-slate-100 dark:border-slate-700 mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 rounded-xl transition flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log In</span>
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm shadow-indigo-200 dark:shadow-none transition flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            aria-label="Open mobile menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 pt-2 pb-5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-1 transition-colors">
          {/* Mobile Theme Toggle Row */}
          <div className="py-2.5 px-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 mb-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              {theme === 'dark' ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span>Appearance: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
            <button
              onClick={toggleTheme}
              className="text-xs font-bold px-3 py-1 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-600 shadow-sm"
            >
              Switch to {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <button
            onClick={() => { setActiveTab('events'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
          >
            Public Events
          </button>
          {role === 'organizer' && (
            <>
              <button
                onClick={() => { setActiveTab('organizer-dashboard'); setMobileMenuOpen(false); }}
                className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
              >
                Organizer Dashboard
              </button>
              <button
                onClick={() => { setActiveTab('find-workers'); setMobileMenuOpen(false); }}
                className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
              >
                Find Staff
              </button>
              <button
                onClick={() => { setActiveTab('checkin'); setMobileMenuOpen(false); }}
                className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
              >
                Staff Attendance (Check-in & Check-out)
              </button>
              <button
                onClick={() => { onOpenCreateEvent(); setMobileMenuOpen(false); }}
                className="w-full text-left py-2 px-3 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg"
              >
                + Create & Publish Event
              </button>
            </>
          )}
          {role === 'worker' && (
            <>
              <button
                onClick={() => { setActiveTab('worker-dashboard'); setMobileMenuOpen(false); }}
                className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
              >
                Worker Dashboard
              </button>
              <button
                onClick={() => { setActiveTab('bookings'); setMobileMenuOpen(false); }}
                className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
              >
                My Bookings & Check-out
              </button>
              <button
                onClick={() => { setActiveTab('earnings'); setMobileMenuOpen(false); }}
                className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
              >
                Earnings & Payouts
              </button>
            </>
          )}

          <button
            onClick={() => { setActiveTab('profile'); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
          >
            My Profile
          </button>
          <button
            onClick={() => { onOpenFeedback?.(); setMobileMenuOpen(false); }}
            className="w-full text-left py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-500" />
            <span>Give Feedback</span>
          </button>

          {/* Explicit Mobile Authentication Section */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 mt-2 space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Account / Login & Registration
            </p>

            {user ? (
              <>
                <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <img
                      src={user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                      alt={user.name}
                      className="w-7 h-7 rounded-lg object-cover"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">{user.name}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{user.role}</p>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 font-bold uppercase bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-md">
                    Logged In
                  </span>
                </div>

                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="w-full py-2.5 px-3 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center justify-center gap-2 border border-rose-100 dark:border-rose-900/50"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out ({user.name})</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => { onOpenAuth('login'); setMobileMenuOpen(false); }}
                  className="w-full py-2.5 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-center flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Log In</span>
                </button>
                <button
                  onClick={() => { onOpenAuth('register'); setMobileMenuOpen(false); }}
                  className="w-full py-2.5 px-3 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl text-center shadow-md flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
