/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { BottomNav } from './components/BottomNav.tsx';
import { PublicEventsPage } from './pages/PublicEventsPage.tsx';
import { OrganizerDashboard } from './pages/OrganizerDashboard.tsx';
import { WorkerDashboard } from './pages/WorkerDashboard.tsx';
import { WorkerSearchPage } from './pages/WorkerSearchPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { CreateEventModal } from './components/CreateEventModal.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { FeedbackModal } from './components/FeedbackModal.tsx';
import { PaymentHistoryModal } from './components/PaymentHistoryModal.tsx';
import { AiAssistantWidget } from './components/AiAssistantWidget.tsx';
import { Sparkles, Shield, Database, CheckCircle2, MessageSquarePlus } from 'lucide-react';

function AppContent() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('events');

  // Modals
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [authModalConfig, setAuthModalConfig] = useState<{
    isOpen: boolean;
    mode: 'login' | 'register';
    role: 'organizer' | 'worker';
  }>({
    isOpen: false,
    mode: 'login',
    role: 'worker',
  });

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [paymentHistoryOpen, setPaymentHistoryOpen] = useState(false);

  const handleOpenAuth = (mode: 'login' | 'register' = 'login', role: 'organizer' | 'worker' = 'worker') => {
    setAuthModalConfig({
      isOpen: true,
      mode,
      role,
    });
  };

  const handleCloseAuth = () => {
    setAuthModalConfig(prev => ({ ...prev, isOpen: false }));
  };



  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans text-slate-900 dark:text-slate-100 selection:bg-indigo-100 selection:text-indigo-900 transition-colors duration-200">
      {/* Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCreateEvent={() => setCreateEventOpen(true)}
        onOpenAuth={handleOpenAuth}
        onOpenFeedback={() => setFeedbackOpen(true)}
        onOpenPaymentHistory={() => setPaymentHistoryOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'events' && (
          <PublicEventsPage
            onOpenAuth={handleOpenAuth}
            onOpenCreateEvent={() => setCreateEventOpen(true)}
            onNavigateToTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {activeTab === 'organizer-dashboard' && (
          <OrganizerDashboard
            onOpenCreateEvent={() => setCreateEventOpen(true)}
            onNavigateToStaffSearch={() => setActiveTab('find-workers')}
            initialSubTab="overview"
          />
        )}

        {activeTab === 'checkin' && (
          <OrganizerDashboard
            onOpenCreateEvent={() => setCreateEventOpen(true)}
            onNavigateToStaffSearch={() => setActiveTab('find-workers')}
            initialSubTab="checkin"
          />
        )}

        {activeTab === 'worker-dashboard' && (
          <WorkerDashboard
            onNavigateToEvents={() => setActiveTab('events')}
            initialSubTab="overview"
          />
        )}

        {activeTab === 'bookings' && (
          <WorkerDashboard
            onNavigateToEvents={() => setActiveTab('events')}
            initialSubTab="bookings"
          />
        )}

        {activeTab === 'earnings' && (
          <WorkerDashboard
            onNavigateToEvents={() => setActiveTab('events')}
            initialSubTab="earnings"
          />
        )}

        {activeTab === 'find-workers' && (
          <WorkerSearchPage />
        )}

        {activeTab === 'profile' && (
          <ProfilePage onOpenAuth={handleOpenAuth} />
        )}

      </main>

      {/* Floating Staffy AI Assistant Widget */}
      <AiAssistantWidget />

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-auto py-8 mb-14 md:mb-0 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center space-x-2.5">
            <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-200">EventStaff Pro</span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-500 dark:text-slate-400">Event Workforce & Temporary Staffing Platform</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <button onClick={() => setActiveTab('events')} className="hover:text-slate-900 dark:hover:text-white transition">
              Explore Events
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button onClick={() => setActiveTab('find-workers')} className="hover:text-slate-900 dark:hover:text-white transition">
              Staff Directory
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button
              onClick={() => setPaymentHistoryOpen(true)}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold transition flex items-center gap-1 text-slate-700 dark:text-slate-300"
            >
              <span>Payment History & Razorpay</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button
              onClick={() => setFeedbackOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold transition flex items-center gap-1 text-slate-700 dark:text-slate-300"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-500" />
              <span>Feedback</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-400 dark:text-slate-500">Escrow Payout Protected</span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-slate-400 dark:text-slate-500">© 2026 EventStaff Pro</span>
          </div>
        </div>
      </footer>

      {/* Floating Quick Feedback Trigger */}
      <button
        onClick={() => setFeedbackOpen(true)}
        className="fixed bottom-20 sm:bottom-6 left-5 z-40 px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 shadow-lg hover:shadow-xl transition-all flex items-center gap-2 text-xs font-semibold hover:border-indigo-300 dark:hover:border-indigo-600 group"
        title="Give platform feedback or feature requests"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform" />
        <span>Feedback</span>
      </button>

      {/* Bottom Nav for Mobile */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Create Event Modal */}
      <CreateEventModal
        isOpen={createEventOpen}
        onClose={() => setCreateEventOpen(false)}
        onEventCreated={() => {
          setActiveTab('organizer-dashboard');
        }}
      />

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />

      {/* Payment History & Razorpay Sandbox Modal */}
      <PaymentHistoryModal
        isOpen={paymentHistoryOpen}
        onClose={() => setPaymentHistoryOpen(false)}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalConfig.isOpen}
        onClose={handleCloseAuth}
        initialMode={authModalConfig.mode}
        initialRole={authModalConfig.role}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
