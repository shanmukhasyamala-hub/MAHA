import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { DEVOTIONAL_HERO_URL, LOTUS_EMBLEM_URL } from '../data/seedData';
import { getFirebaseEnvStatus, resetLocalPassword } from '../utils/storageEngine';
import { DeityMotifIcon } from './DeityMotifIcon';

type AuthChannel = 'email' | 'phone';
type EmailMode = 'login' | 'register' | 'reset';

const COUNTRY_CODES = [
  { code: '+91', label: '🇮🇳 +91 (India)' },
  { code: '+1', label: '🇺🇸 +1 (USA/Canada)' },
  { code: '+44', label: '🇬🇧 +44 (UK)' },
  { code: '+61', label: '🇦🇺 +61 (Australia)' },
  { code: '+971', label: '🇦🇪 +971 (UAE)' },
  { code: '+65', label: '🇸🇬 +65 (Singapore)' },
];

export const AuthScreen: React.FC = () => {
  const {
    activeDeityTheme,
    signInDemo,
    signInEmail,
    registerEmail,
    signInGoogle,
    sendPhoneOtp,
    verifyPhoneOtp,
    clearPhoneOtpSession,
    resetPassword,
  } = useMaha();

  const [channel, setChannel] = useState<AuthChannel>('email');
  const [mode, setMode] = useState<EmailMode>('login');
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Phone OTP state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showFirebaseGuide, setShowFirebaseGuide] = useState(false);

  const firebaseStatus = getFirebaseEnvStatus();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    return () => {
      clearPhoneOtpSession();
    };
  }, [clearPhoneOtpSession]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        const res = await signInEmail(email, password);
        if (!res.ok) setError(res.error || 'Unable to sign in.');
        return;
      }

      if (mode === 'register') {
        if (!name.trim()) {
          setError('Please enter your full name.');
          return;
        }
        const res = await registerEmail({
          name,
          nickname: nickname.trim() || name.trim().split(' ')[0],
          email,
          password,
        });
        if (!res.ok) setError(res.error || 'Unable to create account.');
        return;
      }

      if (mode === 'reset') {
        const fbReset = await resetPassword(email);
        if (fbReset.ok) {
          setSuccessMsg(fbReset.message || 'Password reset link sent to your email.');
          setMode('login');
          setPassword('');
        } else {
          const localRes = resetLocalPassword(email, password || 'maha1234');
          if (localRes.ok) {
            setSuccessMsg('Local account password updated cleanly. You can now sign in.');
            setMode('login');
            setPassword('');
          } else {
            setError(fbReset.error || localRes.error);
          }
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const res = await signInGoogle();
      if (!res.ok) setError(res.error || 'Google Sign-In did not complete.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const cleaned = phoneDigits.replace(/\D/g, '');
    if (cleaned.length < 7) {
      setError('Please enter a valid mobile number (e.g. 98480 12345).');
      return;
    }
    setBusy(true);
    try {
      const fullNumber = `${countryCode}${cleaned}`;
      const res = await sendPhoneOtp(fullNumber, 'maha-recaptcha-container');
      if (res.ok) {
        setOtpSent(true);
        setOtpCode('');
        setResendCooldown(30);
        setSuccessMsg(`6-digit OTP sent to ${countryCode} ${cleaned}.`);
      } else {
        setError(res.error || 'Could not send OTP right now.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const res = await verifyPhoneOtp(otpCode);
      if (!res.ok) {
        setError(res.error || 'OTP verification failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--maha-bg)] text-[var(--maha-text)]">
      {/* Left Visual Sanctuary Panel */}
      <div className="relative lg:w-1/2 min-h-[280px] lg:min-h-screen flex flex-col justify-between overflow-hidden">
        <img
          src={DEVOTIONAL_HERO_URL}
          alt="Warm South Indian brass oil lamp glowing softly beside fresh jasmine flowers"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#241815]/90 via-[#241815]/45 to-[#241815]/25" />

        <div className="relative z-10 p-6 sm:p-10 flex items-center gap-3">
          <img
            src={LOTUS_EMBLEM_URL}
            alt="MAHA lotus emblem"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-xl object-cover shadow-md border border-white/25"
          />
          <div>
            <span className="font-display text-2xl font-semibold tracking-tight text-white">MAHA</span>
            <p className="text-xs text-white/80">Personal AI Life Companion</p>
          </div>
        </div>

        <div className="relative z-10 p-6 sm:p-10 max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs text-amber-100/95 mb-3">
            <DeityMotifIcon motif={activeDeityTheme.motif} className="w-4 h-4 text-amber-300" />
            <span>
              {activeDeityTheme.englishDay} ({activeDeityTheme.teluguDay}) · {activeDeityTheme.deityName}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight [text-wrap:balance]">
            Making Every Day Easier, Healthier &amp; Happier.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed max-w-md">
            Your private home sanctuary for medicines, family meals, doctor visits, household finances, daily tasks, and peaceful devotional traditions.
          </p>
          <p className="mt-5 text-xs text-amber-200/90 font-medium">
            {activeDeityTheme.greeting} · {activeDeityTheme.greetingTelugu}
          </p>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="w-full max-w-md mx-auto">
          <div className="mb-6">
            <p className="text-xs font-medium text-[var(--deity-accent)] mb-1">
              Private Multi-User Sanctuary
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--maha-text)]">
              {channel === 'phone'
                ? 'Sign in with Phone OTP'
                : mode === 'login'
                  ? 'Welcome back home'
                  : mode === 'register'
                    ? 'Create your personal account'
                    : 'Reset your password'}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--maha-text-muted)]">
              {channel === 'phone'
                ? 'Receive a quick 6-digit SMS code to open your private MAHA sanctuary.'
                : mode === 'login'
                  ? 'Sign in with Google, Email, or Phone Number to open your private space.'
                  : mode === 'register'
                    ? 'Each account keeps its own private health, family, and devotional records.'
                    : 'Enter your registered email to receive a password reset link.'}
            </p>
          </div>

          {/* Primary Actions: Continue with Google + Instant Demo */}
          <div className="space-y-2.5 mb-5">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-white dark:bg-[var(--maha-surface)] border-2 border-[var(--deity-card-border)] text-sm font-semibold text-[#1f1f1f] dark:text-[var(--maha-text)] shadow-xs hover:bg-[var(--maha-surface-alt)] transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              onClick={signInDemo}
              className="w-full flex items-center justify-between px-5 py-3 rounded-xl text-white font-semibold text-sm shadow-sm transition-transform active:scale-[0.99] cursor-pointer"
              style={{ backgroundColor: 'var(--deity-active-pill)' }}
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Explore MAHA Instantly (Demo Account)</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Auth Method Switcher: Email & Password vs Phone (OTP) */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] mb-5">
            <button
              type="button"
              onClick={() => {
                setChannel('email');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                channel === 'email'
                  ? 'maha-pill-btn-active'
                  : 'text-[var(--maha-text-muted)] hover:text-[var(--maha-text)]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email &amp; Password</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setChannel('phone');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                channel === 'phone'
                  ? 'maha-pill-btn-active'
                  : 'text-[var(--maha-text-muted)] hover:text-[var(--maha-text)]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Phone (OTP)</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* CHANNEL 1: EMAIL & PASSWORD */}
          {channel === 'email' && (
            <>
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-medium text-[var(--maha-text)] mb-1.5">
                        Full Name
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Maha Lakshmi"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="auth-nick" className="block text-xs font-medium text-[var(--maha-text)] mb-1.5">
                        Nickname (for Reminders)
                      </label>
                      <input
                        id="auth-nick"
                        type="text"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="e.g. Maha"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--maha-text)] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[var(--maha-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--maha-text)] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[var(--maha-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--maha-text-muted)] hover:text-[var(--maha-text)]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 rounded-xl bg-[var(--maha-text)] text-[var(--maha-bg)] font-medium text-sm hover:opacity-92 transition-opacity cursor-pointer disabled:opacity-60"
                >
                  {busy
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In'
                      : mode === 'register'
                        ? 'Create Account & Start Onboarding'
                        : 'Send Password Reset Email'}
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--maha-text-muted)]">
                {mode !== 'register' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className="font-medium text-[var(--deity-accent)] hover:underline cursor-pointer"
                  >
                    New to MAHA? Create account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className="font-medium text-[var(--deity-accent)] hover:underline cursor-pointer"
                  >
                    Already have an account? Sign in
                  </button>
                )}

                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                    }}
                    className="hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
            </>
          )}

          {/* CHANNEL 2: PHONE NUMBER (OTP) SIGN-IN */}
          {channel === 'phone' && (
            <div className="space-y-4">
              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label htmlFor="auth-phone" className="block text-xs font-medium text-[var(--maha-text)] mb-1.5">
                      Mobile Number
                    </label>
                    <div className="flex gap-2">
                      <select
                        aria-label="Country code"
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="w-36 px-2.5 py-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                      >
                        {COUNTRY_CODES.map((cc) => (
                          <option key={cc.code} value={cc.code}>
                            {cc.label}
                          </option>
                        ))}
                      </select>
                      <input
                        id="auth-phone"
                        type="tel"
                        required
                        inputMode="numeric"
                        value={phoneDigits}
                        onChange={(e) => setPhoneDigits(e.target.value)}
                        placeholder="98480 12345"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-[var(--maha-text-muted)]">
                      We will send a 6-digit verification code via Firebase Phone Auth.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-xl bg-[var(--maha-text)] text-[var(--maha-bg)] font-medium text-sm hover:opacity-92 transition-opacity cursor-pointer disabled:opacity-60"
                  >
                    {busy ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="auth-otp" className="text-xs font-medium text-[var(--maha-text)]">
                        Enter 6-Digit OTP
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpCode('');
                          setError(null);
                          setSuccessMsg(null);
                          clearPhoneOtpSession();
                        }}
                        className="text-xs font-medium text-[var(--deity-accent)] hover:underline cursor-pointer"
                      >
                        Change number
                      </button>
                    </div>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full px-4 py-3 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-center text-lg tracking-[0.4em] font-mono-num font-bold focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy || otpCode.length !== 6}
                    className="w-full py-2.5 px-4 rounded-xl bg-[var(--maha-text)] text-[var(--maha-bg)] font-medium text-sm hover:opacity-92 transition-opacity cursor-pointer disabled:opacity-60"
                  >
                    {busy ? 'Verifying OTP...' : 'Verify OTP & Sign In'}
                  </button>

                  <div className="flex items-center justify-between text-xs text-[var(--maha-text-muted)]">
                    <span>Sent to {countryCode} {phoneDigits}</span>
                    <button
                      type="button"
                      disabled={busy || resendCooldown > 0}
                      onClick={() => void handleSendOtp()}
                      className="inline-flex items-center gap-1 font-medium text-[var(--deity-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Invisible Firebase reCAPTCHA container */}
              <div id="maha-recaptcha-container" />
            </div>
          )}

          {/* Privacy & Firebase Spark Plan Note */}
          <div className="mt-7 pt-5 border-t border-[var(--maha-border)] flex items-start justify-between gap-3 text-xs text-[var(--maha-text-muted)]">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--deity-accent)]" />
              <p>
                {firebaseStatus.configured
                  ? 'Firebase Auth (Email, Google, Phone OTP) + Firestore connected. PDFs stored privately in IndexedDB.'
                  : 'Firebase Spark Plan ready (maha-7405d). Email, Google, Phone OTP & instant demo mode supported.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFirebaseGuide(true)}
              className="shrink-0 font-medium text-[var(--deity-accent)] hover:underline whitespace-nowrap cursor-pointer"
            >
              Spark Guide
            </button>
          </div>
        </div>
      </div>

      {/* Graceful Firebase Setup Guide Modal */}
      {showFirebaseGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Firebase Environment Setup Guide"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-lg maha-card p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold">Firebase &amp; Vercel Deployment Guide</h3>
              <button
                type="button"
                aria-label="Close setup guide"
                onClick={() => setShowFirebaseGuide(false)}
                className="p-2 rounded-lg hover:bg-[var(--maha-surface-alt)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[var(--maha-text-muted)] leading-relaxed">
              MAHA runs cleanly on the Firebase no-cost Spark Plan with isolated per-user Firestore profiles under <code className="font-mono-num">users/&#123;userId&#125;</code> and local IndexedDB PDF storage.
            </p>
            <ol className="mt-4 space-y-2.5 text-xs text-[var(--maha-text)] list-decimal pl-5">
              <li>In Firebase Console (<code className="font-mono-num">maha-7405d</code>), keep Email/Password, Google, and Phone sign-in enabled.</li>
              <li>Add your Vercel production domain under <strong>Authentication → Settings → Authorized domains</strong> for Google &amp; Phone OTP sign-in.</li>
              <li>Deploy the included strict <code className="font-mono-num">firestore.rules</code> enforcing per-user UID isolation for profiles, emergency contacts, cheer squad, and Shakti achievements.</li>
              <li>Set your <code className="font-mono-num">VITE_FIREBASE_*</code> and <code className="font-mono-num">GEMINI_API_KEY</code> environment variables on Vercel.</li>
            </ol>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowFirebaseGuide(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-white cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
