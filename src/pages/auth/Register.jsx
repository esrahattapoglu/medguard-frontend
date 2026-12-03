import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import {
  Eye, EyeOff, Mail, Lock, AlertCircle, Loader2, Shield, Stethoscope, User, CheckCircle2, UserRound,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { register as registerApi } from '../../api/authApi'

// ── Tasarım renkleri (Login ile aynı) ──
const C = {
  bg: '#FAF8F5',
  primary: '#2D6A4F',
  primaryHover: '#245a42',
  navy: '#1C2B3A',
  body: '#4B5563',
  subtle: '#9CA3AF',
  border: '#E5E7EB',
  white: '#FFFFFF',
  major: '#DC2626',
  majorBg: '#FEF2F2',
  majorBorder: '#FECACA',
  successBg: '#F0FDF4',
}

const MIN_PASSWORD = 8
const EMAIL_MESSAGE = 'Please enter a valid email address (e.g. name@example.com).'
const PASSWORD_MESSAGE = `Password must be at least ${MIN_PASSWORD} characters long.`
const FIRST_NAME_MESSAGE = 'Please enter your first name.'
const LAST_NAME_MESSAGE = 'Please enter your last name.'
const CONFIRM_MESSAGE = 'Please re-enter your password.'

// Tarayıcının kendi uyarısı (örn. Türkçe "Lütfen bu alanı doldurun") yerine
// her alanda kendi İngilizce mesajımızı göstermek için yardımcılar
const setMessage = (message) => (e) => e.target.setCustomValidity(message)
const clearMessage = (e) => e.target.setCustomValidity('')

const ROLE_OPTIONS = [
  { value: 'PATIENT', label: 'Patient', desc: 'View your prescriptions and medication history', icon: User },
  { value: 'DOCTOR', label: 'Doctor', desc: 'Write prescriptions and manage patients', icon: Stethoscope },
]

// Sol panelde sadece gerçekten var olan özellikler
const BENEFITS = [
  'Every new prescription is screened for interactions before it is saved',
  "Checks consider each patient's conditions and herbal supplements",
  'Separate, role-based views for doctors and patients',
]

function dashboardPath(role) {
  if (role === 'DOCTOR') return '/doctor/dashboard'
  if (role === 'PATIENT') return '/patient/dashboard'
  if (role === 'ADMIN') return '/admin/dashboard'
  return null
}

// Hata türüne göre kullanıcıya anlamlı mesaj
function getErrorMessage(err) {
  if (!err.response) {
    return "Can't reach the server. Check that the backend is running and try again."
  }
  const { status, data } = err.response
  if (status === 409) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (status === 400 && data?.message) {
    // Backend doğrulama mesajı: örn. "First name is required"
    return data.message
  }
  return 'Something went wrong on our side. Try again in a moment.'
}

// Navbar ve Login ile aynı logo
function BrandMark() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: 44, height: 44, borderRadius: 12, backgroundColor: C.primary,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Shield size={24} color={C.white} strokeWidth={2} />
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, color: C.navy, lineHeight: 1.1 }}>MedGuard</div>
        <div style={{ fontSize: 12, color: C.subtle, marginTop: 2 }}>Clinical Drug Safety</div>
      </div>
    </div>
  )
}

const inputStyle = (paddingLeft, paddingRight) => ({
  width: '100%', borderRadius: 12, padding: `13px ${paddingRight}px 13px ${paddingLeft}px`,
  border: `1.5px solid ${C.border}`, backgroundColor: C.white,
  fontSize: 14, color: C.navy, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
})

const iconInInput = {
  position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
  color: C.subtle, pointerEvents: 'none',
}

const labelStyle = { display: 'block', fontSize: 13, fontWeight: 500, color: C.navy, marginBottom: 8 }

// YENİ: doktor kaydından sonra gösterilen "başvurunuz alındı" ekranı
function PendingApprovalScreen({ firstName, email }) {
  return (
    <div style={{
      minHeight: '100vh', backgroundColor: C.bg, fontFamily: 'Inter, sans-serif',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px',
    }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ marginBottom: 32 }}>
          <BrandMark />
        </div>
        <div style={{
          backgroundColor: C.white, border: `1px solid ${C.border}`, borderRadius: 16,
          padding: 28, boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}>
          <CheckCircle2 size={32} color={C.primary} style={{ marginBottom: 16 }} />
          <h2 style={{ fontSize: 24, fontWeight: 700, color: C.navy, margin: '0 0 10px' }}>
            Application received{firstName ? `, Dr. ${firstName}` : ''}
          </h2>
          <p style={{ fontSize: 15, color: C.body, lineHeight: 1.6, margin: '0 0 12px' }}>
            Doctor accounts are reviewed by an administrator before they can access patient data.
          </p>
          <p style={{ fontSize: 15, color: C.body, lineHeight: 1.6, margin: '0 0 24px' }}>
            You can sign in with <strong style={{ color: C.navy }}>{email}</strong> once your account is approved.
          </p>
          <Link to="/login" className="mg-link" style={{ fontWeight: 600, color: C.primary, textDecoration: 'none', fontSize: 15 }}>
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function Register() {
  const [role, setRole] = useState('PATIENT')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  // YENİ: doktor kaydından sonra "onay bekleniyor" ekranını göstermek için
  const [pendingApproval, setPendingApproval] = useState(false)

  // Sayfa İLK açıldığında oturum var mıydı? (Login'deki gibi, bir kez okunur)
  const [initialSession] = useState(() => ({
    token: localStorage.getItem('token'),
    role: localStorage.getItem('role'),
  }))

  const { login } = useAuth()
  const navigate = useNavigate()

  // Zaten giriş yapmış kullanıcı /register'a gelirse kendi paneline gönder
  const existingPath = initialSession.token ? dashboardPath(initialSession.role) : null
  if (existingPath) {
    return <Navigate to={existingPath} replace />
  }

  // YENİ: doktor başvurusu alındıysa formun yerine bilgi ekranı göster
  if (pendingApproval) {
    return <PendingApprovalScreen firstName={firstName.trim()} email={email.trim()} />
  }

  // Şifre tekrar alanı doldurulmaya başlandıysa eşleşmeyi canlı göster
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isLoading) return
    setError('')

    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name.')
      return
    }
    if (password.length < MIN_PASSWORD) {
      setError(PASSWORD_MESSAGE)
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.')
      return
    }

    setIsLoading(true)
    try {
      const response = await registerApi({
        email: email.trim(),
        password,
        role,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      })
      // YENİ: doktor hesapları admin onayı bekler; token gelmez, panele gidilmez
      if (response.data.status === 'PENDING') {
        setPendingApproval(true)
        return
      }
      // ÖNEMLİ: await ile bekliyoruz ki profil bilgileri (ad, id) panel açılmadan yüklensin
      await login(response.data)
      navigate(dashboardPath(response.data.role) || '/login', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  const focusBorder = (e) => { e.target.style.borderColor = C.primary }
  const blurBorder = (e) => { e.target.style.borderColor = C.border }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: C.bg, fontFamily: 'Inter, sans-serif' }}>

      {/* ── Sol panel (sadece masaüstü) ── */}
      <div className="left-panel" style={{
        width: '50%', padding: 48, display: 'flex', flexDirection: 'column',
        justifyContent: 'space-between', gap: 40, position: 'relative', overflow: 'hidden',
      }}>
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.05 }}
          xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <pattern id="grid2" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M30 20v20M20 30h20" stroke={C.primary} strokeWidth="2" fill="none" />
              <circle cx="30" cy="30" r="8" stroke={C.primary} strokeWidth="1" fill="none" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid2)" />
        </svg>

        <div style={{ position: 'relative' }}>
          <BrandMark />
        </div>

        <div style={{ position: 'relative', maxWidth: 520 }}>
          <h1 style={{ fontSize: 34, fontWeight: 700, color: C.navy, lineHeight: 1.2, margin: '0 0 16px' }}>
            Create your MedGuard account.
          </h1>
          <p style={{ color: C.body, fontSize: 15, lineHeight: 1.6, margin: '0 0 28px' }}>
            Doctors use MedGuard to check prescriptions for dangerous interactions.
            Patients use it to see their prescriptions in one place.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {BENEFITS.map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircle2 size={18} color={C.primary} style={{ flexShrink: 0, marginTop: 1 }} />
                <span style={{ fontSize: 14, color: C.navy, lineHeight: 1.5 }}>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ position: 'relative', fontSize: 12, color: C.subtle, lineHeight: 1.5 }}>
          © 2026 MedGuard. A clinical decision support prototype for demonstration.
          <br />Not intended for real clinical use.
        </div>
      </div>

      {/* ── Sağ panel: kayıt formu ── */}
      <div className="right-panel" style={{
        width: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48,
      }}>
        <div style={{ width: '100%', maxWidth: 440 }}>

          <div className="mobile-logo" style={{ display: 'none', marginBottom: 32 }}>
            <BrandMark />
          </div>

          <h2 style={{ fontSize: 30, fontWeight: 700, color: C.navy, margin: '0 0 8px' }}>Create an account</h2>
          <p style={{ color: C.body, margin: '0 0 28px', fontSize: 15 }}>
            It takes less than a minute.
          </p>

          {error && (
            <div role="alert" style={{
              display: 'flex', alignItems: 'flex-start', gap: 12, borderRadius: 12,
              padding: '14px 16px', marginBottom: 20, backgroundColor: C.majorBg,
              border: `1px solid ${C.majorBorder}`, color: C.major, fontSize: 13,
            }}>
              <AlertCircle size={16} style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <p style={{ fontWeight: 600, margin: '0 0 2px' }}>Couldn't create your account</p>
                <p style={{ margin: 0 }}>{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* Rol seçimi */}
            <div style={{ marginBottom: 20 }}>
              <span style={labelStyle}>I am a...</span>
              <div role="radiogroup" aria-label="Account type" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {ROLE_OPTIONS.map((opt) => {
                  const active = role === opt.value
                  const Icon = opt.icon
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className="mg-role"
                      onClick={() => setRole(opt.value)}
                      style={{
                        textAlign: 'left', padding: 14, borderRadius: 12, fontFamily: 'inherit',
                        border: `1.5px solid ${active ? C.primary : C.border}`,
                        backgroundColor: active ? C.successBg : C.white,
                        cursor: 'pointer',
                      }}
                    >
                      <Icon size={20} color={active ? C.primary : C.subtle} style={{ marginBottom: 8 }} />
                      <div style={{ fontWeight: 600, fontSize: 14, color: C.navy, marginBottom: 2 }}>{opt.label}</div>
                      <div style={{ fontSize: 12, color: C.subtle, lineHeight: 1.4 }}>{opt.desc}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Ad - Soyad (masaüstünde yan yana, mobilde alt alta) */}
            <div className="name-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
              <div>
                <label htmlFor="firstName" style={labelStyle}>First name</label>
                <div style={{ position: 'relative' }}>
                  <UserRound size={16} style={iconInInput} />
                  <input
                    id="firstName"
                    className="mg-input"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    onInvalid={setMessage(FIRST_NAME_MESSAGE)}
                    onInput={clearMessage}
                    placeholder="Ayşe"
                    maxLength={100}
                    required
                    style={inputStyle(42, 14)}
                    onFocus={focusBorder}
                    onBlur={blurBorder}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="lastName" style={labelStyle}>Last name</label>
                <input
                  id="lastName"
                  className="mg-input"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  onInvalid={setMessage(LAST_NAME_MESSAGE)}
                  onInput={clearMessage}
                  placeholder="Kaya"
                  maxLength={100}
                  required
                  style={inputStyle(14, 14)}
                  onFocus={focusBorder}
                  onBlur={blurBorder}
                />
              </div>
            </div>

            {/* E-posta */}
            <div style={{ marginBottom: 18 }}>
              <label htmlFor="email" style={labelStyle}>Email address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={iconInInput} />
                <input
                  id="email"
                  className="mg-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onInvalid={setMessage(EMAIL_MESSAGE)}
                  onInput={clearMessage}
                  placeholder="you@example.com"
                  maxLength={100}
                  required
                  style={inputStyle(42, 14)}
                  onFocus={focusBorder}
                  onBlur={blurBorder}
                />
              </div>
            </div>

            {/* Şifre */}
            <div style={{ marginBottom: 18 }}>
              <label htmlFor="password" style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={iconInInput} />
                <input
                  id="password"
                  className="mg-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onInvalid={setMessage(PASSWORD_MESSAGE)}
                  onInput={clearMessage}
                  placeholder={`At least ${MIN_PASSWORD} characters`}
                  minLength={MIN_PASSWORD}
                  maxLength={72}
                  required
                  style={inputStyle(42, 42)}
                  onFocus={focusBorder}
                  onBlur={blurBorder}
                />
                <button
                  type="button"
                  className="mg-icon-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: C.subtle,
                    padding: 4, display: 'flex', borderRadius: 6,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* Canlı şifre uzunluğu ipucu */}
              <p style={{
                fontSize: 12, margin: '6px 0 0',
                color: password.length >= MIN_PASSWORD ? C.primary : C.subtle,
              }}>
                {password.length >= MIN_PASSWORD ? '✓ ' : ''}At least {MIN_PASSWORD} characters
              </p>
            </div>

            {/* Şifre tekrar */}
            <div style={{ marginBottom: 24 }}>
              <label htmlFor="confirmPassword" style={labelStyle}>Confirm password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={iconInInput} />
                <input
                  id="confirmPassword"
                  className="mg-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onInvalid={setMessage(CONFIRM_MESSAGE)}
                  onInput={clearMessage}
                  placeholder="Re-enter your password"
                  required
                  aria-invalid={passwordsMismatch}
                  style={{
                    ...inputStyle(42, 14),
                    borderColor: passwordsMismatch ? C.major : C.border,
                  }}
                  onFocus={(e) => { if (!passwordsMismatch) focusBorder(e) }}
                  onBlur={(e) => { e.target.style.borderColor = passwordsMismatch ? C.major : C.border }}
                />
              </div>
              {passwordsMismatch && (
                <p style={{ fontSize: 12, color: C.major, margin: '6px 0 0' }}>Passwords don't match.</p>
              )}
            </div>

            <button
              type="submit"
              className="mg-btn-primary"
              disabled={isLoading}
              style={{
                width: '100%', borderRadius: 12, padding: 14, fontFamily: 'inherit',
                backgroundColor: C.primary, color: C.white,
                fontWeight: 600, fontSize: 15, border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: '0 4px 14px rgba(45,106,79,0.25)', opacity: isLoading ? 0.8 : 1,
              }}
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="mg-spin" />
                  Creating account...
                </>
              ) : 'Create account'}
            </button>
          </form>

          <p style={{
            textAlign: 'center', fontSize: 14, color: C.body,
            margin: '24px 0 0', paddingTop: 20, borderTop: `1px solid ${C.border}`,
          }}>
            Already have an account?{' '}
            <Link to="/login" className="mg-link" style={{ fontWeight: 600, color: C.primary, textDecoration: 'none' }}>
              Sign in
            </Link>
          </p>

          <p className="mobile-footer" style={{ display: 'none', textAlign: 'center', fontSize: 12, color: C.subtle, lineHeight: 1.5, margin: '16px 0 0' }}>
            A clinical decision support prototype. Not intended for real clinical use.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .mg-spin { animation: spin 1s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .mg-spin { animation: none; } }

        /* Chrome otomatik doldurma mavisini beyaza sabitle */
        .mg-input:-webkit-autofill,
        .mg-input:-webkit-autofill:hover,
        .mg-input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
          -webkit-text-fill-color: #1C2B3A !important;
          caret-color: #1C2B3A;
          transition: background-color 9999s ease-in-out 0s;
        }

        .mg-btn-primary:hover:not(:disabled) { background-color: #245a42 !important; }
        .mg-role:hover { border-color: #2D6A4F !important; }
        .mg-link:hover { text-decoration: underline !important; }
        .mg-icon-btn:hover { color: #4B5563 !important; }

        .mg-btn-primary:focus-visible,
        .mg-role:focus-visible,
        .mg-link:focus-visible,
        .mg-icon-btn:focus-visible {
          outline: 2px solid #2D6A4F;
          outline-offset: 2px;
        }

        @media (max-width: 768px) {
          .left-panel { display: none !important; }
          .right-panel { width: 100% !important; padding: 40px 20px 32px !important; align-items: flex-start !important; }
          .mobile-logo { display: block !important; }
          .mobile-footer { display: block !important; }
          .name-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}