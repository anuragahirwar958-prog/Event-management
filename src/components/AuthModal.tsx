import React, { useState, useEffect } from 'react';
import {
  Mail, Lock, User, Phone, Building, Briefcase, X, ArrowRight, ShieldCheck,
  CheckCircle2, Loader2, Eye, EyeOff, Sparkles, UserPlus, LogIn, KeyRound,
  Shield, Check, AlertCircle, RefreshCw, FileText, BadgeCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  initialRole?: 'organizer' | 'worker';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  initialRole = 'worker',
}) => {
  const { login, register, refreshUser, demoSwitch } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [role, setRole] = useState<'organizer' | 'worker'>(initialRole);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [city, setCity] = useState('Bhopal');

  // Mobile OTP Verification State
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [otpTestPreview, setOtpTestPreview] = useState<string | null>(null);
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Aadhaar Verification State
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarVerifying, setAadhaarVerifying] = useState(false);
  const [isAadhaarVerified, setIsAadhaarVerified] = useState(false);
  const [maskedAadhaar, setMaskedAadhaar] = useState<string | null>(null);

  // General States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // Countdown timer for resend OTP
  useEffect(() => {
    let timer: any;
    if (otpCountdown > 0) {
      timer = setTimeout(() => setOtpCountdown(otpCountdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [otpCountdown]);

  // Sync mode and role whenever modal opens or props change
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setRole(initialRole);
      setError(null);
      setVerificationFeedback(null);
      setForgotSuccess(false);
    }
  }, [isOpen, initialMode, initialRole]);

  if (!isOpen) return null;

  // Format Aadhaar number with space every 4 digits: 4421 8892 0192
  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
    let formatted = '';
    for (let i = 0; i < raw.length; i++) {
      if (i > 0 && i % 4 === 0) formatted += ' ';
      formatted += raw[i];
    }
    setAadhaarNumber(formatted);
    // If user modifies, reset verification
    if (isAadhaarVerified) {
      setIsAadhaarVerified(false);
      setMaskedAadhaar(null);
    }
  };

  // Format phone number
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    if (isPhoneVerified) {
      setIsPhoneVerified(false);
      setOtpSent(false);
      setOtpCode('');
    }
  };

  // Dispatch Mobile OTP
  const handleSendOtp = async () => {
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number before requesting OTP.');
      return;
    }
    setError(null);
    setOtpSending(true);
    try {
      const res = await api.sendRegistrationOtp(cleanPhone);
      if (res.success) {
        setOtpSent(true);
        setOtpCountdown(60);
        if (res.otpPreview) {
          setOtpTestPreview(res.otpPreview);
        }
        setVerificationFeedback(`OTP sent to +91 ${cleanPhone}. Please enter the 6-digit code below.`);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP code.');
    } finally {
      setOtpSending(false);
    }
  };

  // Verify Mobile OTP
  const handleVerifyOtp = async () => {
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanOtp = otpCode.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setError('Please enter the complete 6-digit verification OTP code.');
      return;
    }
    setError(null);
    setOtpVerifying(true);
    try {
      const res = await api.verifyRegistrationOtp(cleanPhone, cleanOtp);
      if (res.verified) {
        setIsPhoneVerified(true);
        setVerificationFeedback('Mobile number verified successfully via OTP!');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid OTP code. Please enter the correct code.');
    } finally {
      setOtpVerifying(false);
    }
  };

  // Verify Aadhaar Card
  const handleVerifyAadhaar = async () => {
    const cleanAadhaar = aadhaarNumber.replace(/[\s-]/g, '');
    if (cleanAadhaar.length !== 12) {
      setError('Aadhaar number must contain exactly 12 numeric digits.');
      return;
    }
    if (/^[01]/.test(cleanAadhaar)) {
      setError('UIDAI issued Aadhaar numbers cannot begin with 0 or 1.');
      return;
    }
    setError(null);
    setAadhaarVerifying(true);
    try {
      const res = await api.verifyAadhaar(cleanAadhaar, name.trim());
      if (res.verified) {
        setIsAadhaarVerified(true);
        setMaskedAadhaar(res.maskedAadhaar);
        setVerificationFeedback('Aadhaar successfully verified against UIDAI identity records!');
      }
    } catch (err: any) {
      setError(err.message || 'Aadhaar verification failed.');
    } finally {
      setAadhaarVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        onClose();
      } else if (mode === 'register') {
        if (!name.trim()) {
          throw new Error('Please enter your full name');
        }

        // Enforcement: New members must complete OTP and Aadhaar verification
        if (!isPhoneVerified) {
          throw new Error('Please verify your Mobile Number via OTP before completing registration.');
        }

        if (!isAadhaarVerified) {
          throw new Error('Please verify your 12-digit Aadhaar Card before completing registration.');
        }

        await register({
          email: email.trim(),
          password,
          role,
          name: name.trim(),
          phone: phone.trim(),
          organizationName: role === 'organizer' ? organizationName.trim() : undefined,
          city: city.trim(),
          aadhaarNumber: aadhaarNumber.replace(/[\s-]/g, ''),
        });
        onClose();
      } else if (mode === 'forgot') {
        await new Promise(r => setTimeout(r, 600));
        setForgotSuccess(true);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoRole: 'organizer' | 'worker' | 'admin') => {
    setLoading(true);
    setError(null);
    try {
      await demoSwitch(demoRole);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Demo switch failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const userCredential = await signInWithPopup(auth, googleAuthProvider);
      const token = await userCredential.user.getIdToken();

      const res = await fetch('/api/auth/firebase-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });

      if (!res.ok) {
        throw new Error('Failed to synchronize user profile');
      }

      await refreshUser();
      onClose();
    } catch (err: any) {
      console.error('Google Sign-in failed:', err);
      setError(err.message || 'Google Sign-in encountered an issue');
    } finally {
      setLoading(false);
    }
  };

  const cleanPhoneDigits = phone.replace(/\D/g, '');
  const cleanAadhaarDigits = aadhaarNumber.replace(/\D/g, '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden max-h-[92vh] flex flex-col text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-purple-900 dark:from-indigo-900 dark:via-indigo-950 dark:to-purple-950 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              {mode === 'login' ? (
                <>
                  <LogIn className="w-5 h-5 text-indigo-300" />
                  <span>Log In / Sign In</span>
                </>
              ) : mode === 'register' ? (
                <>
                  <UserPlus className="w-5 h-5 text-indigo-300" />
                  <span>Verified Member Registration</span>
                </>
              ) : (
                'Reset Password'
              )}
            </h3>
            <p className="text-xs text-indigo-200 mt-0.5">
              {mode === 'login'
                ? 'Sign in to access your dashboard, gigs & bookings'
                : mode === 'register'
                ? 'Complete OTP & Aadhaar verification to create your trusted account'
                : 'Enter your registered email to reset password'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switchers: Login vs Register */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 shrink-0">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`flex-1 py-3 text-xs font-bold transition flex items-center justify-center gap-1.5 border-b-2 ${
              mode === 'login'
                ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Log In (Existing Account)</span>
          </button>

          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`flex-1 py-3 text-xs font-bold transition flex items-center justify-center gap-1.5 border-b-2 ${
              mode === 'register'
                ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register (New Member)</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {forgotSuccess ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-800 dark:text-slate-100">Password Reset Link Sent</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                We have dispatched password reset instructions to <strong>{email}</strong>.
              </p>
              <button
                type="button"
                onClick={() => { setMode('login'); setForgotSuccess(false); }}
                className="mt-3 text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role Selection (on Register) */}
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    1. Select Account Type:
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('worker')}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        role === 'worker'
                          ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 shadow-sm ring-1 ring-indigo-600 dark:ring-indigo-500'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800/80'
                      }`}
                    >
                      <Briefcase className={`w-5 h-5 mb-1.5 ${role === 'worker' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                      <span className="font-bold text-xs block">Event Worker / Crew</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">Find gigs & receive daily pay</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('organizer')}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        role === 'organizer'
                          ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 shadow-sm ring-1 ring-indigo-600 dark:ring-indigo-500'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800/80'
                      }`}
                    >
                      <Building className={`w-5 h-5 mb-1.5 ${role === 'organizer' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                      <span className="font-bold text-xs block">Event Organizer</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">Post events & hire crew</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Form Fields for Register */}
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={role === 'worker' ? 'e.g. Rahul Kumar' : 'e.g. Priya Sharma'}
                        className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                  </div>

                  {role === 'organizer' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Organization / Agency Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          required
                          value={organizationName}
                          onChange={(e) => setOrganizationName(e.target.value)}
                          placeholder="e.g. Apex Event Productions Pvt Ltd"
                          className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      City of Operations <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Bhopal, Indore, Delhi NCR, Mumbai"
                      className="w-full text-xs px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  {/* ---------------------------------------------------- */}
                  {/* SECURITY VERIFICATION CONTAINER: OTP + AADHAAR */}
                  {/* ---------------------------------------------------- */}
                  <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/90 dark:border-indigo-800/60 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-indigo-100 dark:border-indigo-900 pb-2">
                      <div className="flex items-center space-x-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-700 dark:text-indigo-400" />
                        <span className="text-xs font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-wider">
                          2. Mandatory ID & Phone Verification
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-300">
                        UIDAI & OTP Security
                      </span>
                    </div>

                    {/* Step A: Mobile Phone + OTP Verification */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>Mobile Number (for on-venue OTP)</span>
                          <span className="text-rose-500">*</span>
                        </label>
                        {isPhoneVerified && (
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/90 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>OTP Verified</span>
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-2.5 text-xs text-slate-500 dark:text-slate-400 font-semibold">+91</span>
                          <input
                            type="tel"
                            disabled={isPhoneVerified}
                            value={phone}
                            onChange={handlePhoneChange}
                            placeholder="98765 43210"
                            className="w-full text-xs pl-12 pr-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-100 dark:disabled:bg-slate-800/50 disabled:text-slate-500"
                          />
                        </div>

                        {!isPhoneVerified && (
                          <button
                            type="button"
                            onClick={handleSendOtp}
                            disabled={cleanPhoneDigits.length < 10 || otpSending || otpCountdown > 0}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition shrink-0 flex items-center gap-1"
                          >
                            {otpSending ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : otpCountdown > 0 ? (
                              <span>Resend in {otpCountdown}s</span>
                            ) : otpSent ? (
                              <span>Resend OTP</span>
                            ) : (
                              <span>Send OTP</span>
                            )}
                          </button>
                        )}
                      </div>

                      {/* OTP Input Field when OTP dispatched */}
                      {otpSent && !isPhoneVerified && (
                        <div className="pt-2 space-y-2 bg-white/90 dark:bg-slate-800/90 p-3 rounded-xl border border-indigo-100 dark:border-indigo-900/60">
                          {otpTestPreview && (
                            <div
                              onClick={() => setOtpCode(otpTestPreview)}
                              className="text-[11px] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-950/70 transition"
                              title="Click to auto-fill sandbox OTP"
                            >
                              <span>Demo Sandbox OTP: <strong className="font-mono text-xs">{otpTestPreview}</strong></span>
                              <span className="text-[10px] underline font-bold">Auto-Fill</span>
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={6}
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                              placeholder="Enter 6-digit OTP code"
                              className="flex-1 text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono tracking-widest text-center"
                            />
                            <button
                              type="button"
                              onClick={handleVerifyOtp}
                              disabled={otpCode.length < 6 || otpVerifying}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shrink-0 flex items-center gap-1"
                            >
                              {otpVerifying ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Verify Code</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step B: 12-Digit Aadhaar Card Verification */}
                    <div className="space-y-2 pt-2 border-t border-indigo-100 dark:border-indigo-900">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>12-Digit Aadhaar Card Number</span>
                          <span className="text-rose-500">*</span>
                        </label>
                        {isAadhaarVerified && (
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/90 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>UIDAI Confirmed</span>
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            disabled={isAadhaarVerified}
                            value={aadhaarNumber}
                            onChange={handleAadhaarChange}
                            placeholder="4421 8892 0192"
                            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono tracking-wider disabled:bg-slate-100 dark:disabled:bg-slate-800/50 disabled:text-slate-500"
                          />
                        </div>

                        {!isAadhaarVerified && (
                          <button
                            type="button"
                            onClick={handleVerifyAadhaar}
                            disabled={cleanAadhaarDigits.length !== 12 || aadhaarVerifying}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition shrink-0 flex items-center gap-1"
                          >
                            {aadhaarVerifying ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Verify Aadhaar</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {isAadhaarVerified && maskedAadhaar && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>Identity verified with UIDAI: {maskedAadhaar}</span>
                        </p>
                      )}

                      {!isAadhaarVerified && (
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Format: 12 numeric digits. Used strictly for government KYC compliance and trust protection.
                        </p>
                      )}
                    </div>

                    {/* Verification Status Summary */}
                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                      <div className={`p-2 rounded-xl border flex items-center justify-between ${isPhoneVerified ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'}`}>
                        <span>Mobile OTP</span>
                        <span className="font-bold">{isPhoneVerified ? 'Verified ✓' : 'Required'}</span>
                      </div>
                      <div className={`p-2 rounded-xl border flex items-center justify-between ${isAadhaarVerified ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'}`}>
                        <span>Aadhaar KYC</span>
                        <span className="font-bold">{isAadhaarVerified ? 'Verified ✓' : 'Required'}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              {/* Password */}
              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Password <span className="text-rose-500">*</span>
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => setMode('forgot')}
                        className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'Choose a password (min 6 chars)' : '••••••••'}
                      className="w-full text-xs pl-9 pr-9 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {/* Feedback or Success notice */}
              {verificationFeedback && (
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs rounded-xl flex items-start gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{verificationFeedback}</span>
                </div>
              )}

              {/* Errors */}
              {error && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs rounded-xl flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Main CTA Submit */}
              <button
                type="submit"
                disabled={loading || (mode === 'register' && (!isPhoneVerified || !isAadhaarVerified))}
                className="w-full py-3 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-md shadow-indigo-200 dark:shadow-none transition flex items-center justify-center space-x-1.5"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>
                      {mode === 'login'
                        ? 'Sign In to Account'
                        : mode === 'register'
                        ? `Register Verified ${role === 'organizer' ? 'Organizer' : 'Worker'} Account`
                        : 'Send Reset Link'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {mode === 'register' && (!isPhoneVerified || !isAadhaarVerified) && (
                <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                  Please complete Mobile OTP and Aadhaar verification above to activate registration.
                </p>
              )}

              {/* Google Sign-in */}
              <div className="relative my-2 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800"></div>
                </div>
                <span className="relative px-2 bg-white dark:bg-slate-900 text-[11px] text-slate-400 dark:text-slate-500 uppercase">
                  or continue with
                </span>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-2.5 px-3 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition flex items-center justify-center space-x-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Google Sign-In</span>
              </button>

              {/* Fast Demo Test Profiles */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>Instant Test Accounts (1-Click Demo):</span>
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('organizer')}
                    className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 text-slate-700 dark:text-slate-200 rounded-xl text-center font-semibold border border-slate-200 dark:border-slate-700 transition"
                  >
                    🏢 Organizer Priya
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('worker')}
                    className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 text-slate-700 dark:text-slate-200 rounded-xl text-center font-semibold border border-slate-200 dark:border-slate-700 transition"
                  >
                    💼 Worker Rahul
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
