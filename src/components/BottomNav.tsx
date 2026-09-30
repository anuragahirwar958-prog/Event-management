import React from 'react';
import { Calendar, Users, QrCode, CreditCard, LayoutDashboard, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab }) => {
  const { user } = useAuth();
  const role = user?.role || 'guest';

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around text-[10px] transition-colors">
      <button
        onClick={() => setActiveTab('events')}
        className={`flex flex-col items-center p-1 rounded-lg transition ${
          activeTab === 'events' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <Calendar className="w-5 h-5 mb-0.5" />
        <span>Events</span>
      </button>

      {role === 'organizer' ? (
        <>
          <button
            onClick={() => setActiveTab('organizer-dashboard')}
            className={`flex flex-col items-center p-1 rounded-lg transition ${
              activeTab === 'organizer-dashboard' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span>Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab('find-workers')}
            className={`flex flex-col items-center p-1 rounded-lg transition ${
              activeTab === 'find-workers' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Users className="w-5 h-5 mb-0.5" />
            <span>Find Staff</span>
          </button>
          <button
            onClick={() => setActiveTab('checkin')}
            className={`flex flex-col items-center p-1 rounded-lg transition ${
              activeTab === 'checkin' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <QrCode className="w-5 h-5 mb-0.5" />
            <span>Check-in</span>
          </button>
        </>
      ) : role === 'worker' ? (
        <>
          <button
            onClick={() => setActiveTab('worker-dashboard')}
            className={`flex flex-col items-center p-1 rounded-lg transition ${
              activeTab === 'worker-dashboard' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span>Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`flex flex-col items-center p-1 rounded-lg transition ${
              activeTab === 'bookings' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <QrCode className="w-5 h-5 mb-0.5" />
            <span>Bookings/OTP</span>
          </button>
          <button
            onClick={() => setActiveTab('earnings')}
            className={`flex flex-col items-center p-1 rounded-lg transition ${
              activeTab === 'earnings' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <CreditCard className="w-5 h-5 mb-0.5" />
            <span>Earnings</span>
          </button>
        </>
      ) : null}



      <button
        onClick={() => setActiveTab('profile')}
        className={`flex flex-col items-center p-1 rounded-lg transition ${
          activeTab === 'profile' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <User className="w-5 h-5 mb-0.5" />
        <span>Profile</span>
      </button>
    </nav>
  );
};
