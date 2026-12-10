import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MessageSquare,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { BlurFade } from '@/components/ui/blur-fade'
import { BorderBeam } from '@/components/ui/border-beam'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DotPattern } from '@/components/ui/dot-pattern'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MagicCard } from '@/components/ui/magic-card'
import { Tabs } from '@/components/ui/tabs'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

const MODE_TABS = [
  { value: 'signin', label: 'Sign In' },
  { value: 'signup', label: 'Create Account' },
]

const SHOWCASE_PILLARS = [
  {
    icon: MessageSquare,
    title: 'Zero-App WhatsApp Intake',
    desc: 'Tenants send Roman Urdu voice notes, damage photos and sub-meter snaps directly on WhatsApp.',
  },
  {
    icon: ShieldAlert,
    title: 'Anti-Fraud Quote Guard',
    desc: 'Flags contractor estimates above +20% against Pakistani hardware and labor benchmarks.',
  },
  {
    icon: TrendingUp,
    title: 'Supabase + pgvector Ready',
    desc: 'Row-Level Security protects landlord units, tickets, rent status and baseline embeddings.',
  },
]

export function LoginPage({ onAuthenticated }) {
  const [mode, setMode] = useState('signin')
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [infoMessage, setInfoMessage] = useState('')

  function switchMode(nextMode) {
    setMode(nextMode)
    setErrorMessage('')
    setInfoMessage('')
  }

  async function handleSignIn(e) {
    e.preventDefault()
    if (!supabase) {
      setErrorMessage('Supabase environment keys are missing in frontend/.env.')
      return
    }

    setErrorMessage('')
    setInfoMessage('')
    setSubmitting(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        setErrorMessage(error.message)
      } else if (data?.user) {
        onAuthenticated(data.user)
      }
    } catch {
      setErrorMessage('Unable to reach Supabase authentication server.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSignUp(e) {
    e.preventDefault()
    if (!supabase) {
      setErrorMessage('Supabase environment keys are missing in frontend/.env.')
      return
    }

    setErrorMessage('')
    setInfoMessage('')
    setSubmitting(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName.trim(),
            phone_number: phoneNumber.trim(),
          },
        },
      })

      if (error) {
        setErrorMessage(error.message)
      } else if (data?.session?.user) {
        onAuthenticated(data.session.user)
      } else {
        setInfoMessage(
          `Account created for ${email.trim()}. Confirm the email link sent to your inbox, then sign in.`
        )
        setMode('signin')
        setPassword('')
      }
    } catch {
      setErrorMessage('Unable to complete account registration.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    if (!supabase) {
      setErrorMessage('Supabase environment keys are missing in frontend/.env.')
      return
    }
    if (!email.trim()) {
      setErrorMessage('Enter your email address first so we can send a recovery link.')
      return
    }

    setErrorMessage('')
    setInfoMessage('')
    setSubmitting(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })
      if (error) {
        setErrorMessage(error.message)
      } else {
        setInfoMessage(`Password reset instructions sent to ${email.trim()}.`)
        setMode('signin')
      }
    } catch {
      setErrorMessage('Failed to send reset link. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-[#F4F7FB] text-[#0B1E4D] lg:grid lg:grid-cols-12">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1E4D] via-[#102A6B] to-[#0369A1] p-10 text-white lg:col-span-5 lg:flex">
        <DotPattern className="opacity-70" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            <img
              src="/propcare-logo.png"
              alt="PropCare AI"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold tracking-tight">PropCare</span>
              <span className="text-sm font-bold text-sky-300">AI</span>
            </div>
            <p className="text-xs text-sky-100/80">Property Operations Console</p>
          </div>
        </div>

        <div className="relative z-10 my-auto space-y-6 py-8">
          <Badge variant="info" className="border-sky-300/30 bg-sky-400/15 text-sky-100">
            University of Gujrat · BSSE FYP
          </Badge>

          <div className="space-y-3">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Clear repairs, fair PKR quotes and proof from day one.
            </h1>
            <p className="text-sm leading-relaxed text-sky-100/85">
              Sign in to monitor incoming tenant complaints, stop inflated contractor bills and
              manage property rent ledgers inside one unified dashboard.
            </p>
          </div>

          <div className="space-y-3">
            {SHOWCASE_PILLARS.map((item) => {
              const Icon = item.icon
              return (
                <MagicCard key={item.title} className="p-3.5">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-sky-400/20 p-2 text-sky-200">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-xs font-semibold text-white">{item.title}</h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-sky-100/80">{item.desc}</p>
                    </div>
                  </div>
                </MagicCard>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-sky-100/75">
          <span>Supabase Auth &amp; Postgres RLS</span>
          <span className="font-mono">ap-south-1</span>
        </div>
      </section>

      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-6 lg:col-span-7">
        <BlurFade className="w-full max-w-md">
          <div className="mb-6 flex flex-col items-center text-center lg:hidden">
            <img
              src="/propcare-logo.png"
              alt="PropCare AI"
              className="mb-2 h-12 w-auto object-contain"
            />
            <h1 className="text-xl font-bold tracking-tight text-[#0B1E4D]">
              PropCare <span className="text-[#0284C7]">AI</span>
            </h1>
            <p className="text-xs text-slate-500">Landlord Operations &amp; Anti-Fraud Console</p>
          </div>

          <Card className="relative overflow-hidden border-slate-200 bg-white shadow-sm">
            <BorderBeam size={110} duration={8} colorFrom="#0EA5E9" colorTo="#0B1E4D" />

            <CardContent className="space-y-5 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-[#0B1E4D]">
                    {mode === 'signin' && 'Landlord Sign In'}
                    {mode === 'signup' && 'Create Landlord Account'}
                    {mode === 'reset' && 'Reset Password'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {mode === 'signin' && 'Enter your email and password to open your console.'}
                    {mode === 'signup' && 'Register once to manage properties, tickets and quotes.'}
                    {mode === 'reset' && 'Receive a recovery link at your registered email.'}
                  </p>
                </div>

                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F4F7FB] text-[#0284C7]">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              {mode !== 'reset' && (
                <Tabs items={MODE_TABS} activeTab={mode} onChange={switchMode} />
              )}

              {!isSupabaseConfigured && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Supabase credentials are not configured. Set VITE_SUPABASE_URL and
                    VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.
                  </span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {mode === 'signin' && (
                <form
                  method="post"
                  aria-label="Landlord sign in form"
                  onSubmit={handleSignIn}
                  className="space-y-4"
                >
                  <div className="field-group flex flex-col gap-1.5">
                    <Label htmlFor="signin-email">Email Address</Label>
                    <Input
                      id="signin-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="next"
                      placeholder="owner@example.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="auth-input"
                    />
                    <span className="field-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Enter a valid email address such as name@example.com.
                    </span>
                  </div>

                  <div className="field-group flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="signin-password">Password</Label>
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs font-medium text-[#0284C7] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        id="signin-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        enterKeyHint="done"
                        placeholder="Enter your password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="auth-input pr-10"
                      />
                      <button
                        type="button"
                        aria-pressed={showPassword}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#0B1E4D] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <span className="field-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Password must be at least 6 characters.
                    </span>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full text-sm font-semibold"
                  >
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </Button>
                </form>
              )}

              {mode === 'signup' && (
                <form
                  method="post"
                  aria-label="Create landlord account form"
                  onSubmit={handleSignUp}
                  className="space-y-4"
                >
                  <div className="field-group flex flex-col gap-1.5">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      name="full_name"
                      type="text"
                      autoComplete="name"
                      enterKeyHint="next"
                      placeholder="Ayan Habib"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="auth-input"
                    />
                    <span className="field-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Please enter your full name.
                    </span>
                  </div>

                  <div className="field-group flex flex-col gap-1.5">
                    <Label htmlFor="signup-phone">WhatsApp Number</Label>
                    <span id="phone-hint" className="text-[11px] text-slate-500">
                      Format: +92 300 1234567
                    </span>
                    <Input
                      id="signup-phone"
                      name="phone_number"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      enterKeyHint="next"
                      aria-describedby="phone-hint"
                      placeholder="+92 300 1234567"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="auth-input"
                    />
                    <span className="field-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Enter a valid phone number for alerts.
                    </span>
                  </div>

                  <div className="field-group flex flex-col gap-1.5">
                    <Label htmlFor="signup-email">Email Address</Label>
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="next"
                      placeholder="owner@example.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="auth-input"
                    />
                    <span className="field-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Enter a valid email address.
                    </span>
                  </div>

                  <div className="field-group flex flex-col gap-1.5">
                    <Label htmlFor="signup-password">New Password</Label>
                    <span id="signup-password-rules" className="rules-hint text-[11px] text-slate-500">
                      At least 8 characters.
                    </span>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        enterKeyHint="done"
                        aria-describedby="signup-password-rules"
                        placeholder="Create a password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="auth-input pr-10"
                      />
                      <button
                        type="button"
                        aria-pressed={showPassword}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#0B1E4D] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <span className="field-error">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Use at least 8 characters for your password.
                    </span>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full text-sm font-semibold"
                  >
                    {submitting ? 'Creating Account...' : 'Create Account'}
                  </Button>
                </form>
              )}

              {mode === 'reset' && (
                <form
                  method="post"
                  aria-label="Reset password form"
                  onSubmit={handleResetPassword}
                  className="space-y-4"
                >
                  <div className="field-group flex flex-col gap-1.5">
                    <Label htmlFor="reset-email">Registered Email</Label>
                    <Input
                      id="reset-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="done"
                      placeholder="owner@example.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="auth-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full text-sm font-semibold"
                  >
                    {submitting ? 'Sending Link...' : 'Send Reset Link'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="w-full text-center text-xs font-medium text-slate-600 hover:text-[#0B1E4D] cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </form>
              )}
            </CardContent>
          </Card>

          <p className="mt-4 text-center text-[11px] text-slate-500">
            Department of Software Engineering, University of Gujrat · Batch SE-B-23 Evening
          </p>
        </BlurFade>
      </main>
    </div>
  )
}
