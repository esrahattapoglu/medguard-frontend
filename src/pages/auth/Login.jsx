import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import {
  Eye, EyeOff, Mail, Lock, AlertCircle, Loader2, Shield, Info,
  Layers, FlaskConical, HeartPulse, UserCheck, Stethoscope, User, UserCog,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { login as loginApi } from '../../api/authApi'

// ── Tasarım renkleri (tek yerden yönetilsin diye) ──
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
  successBorder: '#BBF7D0',
}

const EMAIL_MESSAGE = 'Please enter a valid email address (e.g. name@example.com).'
const PASSWORD_MESSAGE = 'Please enter your password.'

// ── Demo hesapları: işe alımcı / hoca tek tıkla sistemi görebilsin ──
const DEMO_PASSWORD = '123456'
const DEMO_ACCOUNTS = [
  { key: 'DOCTOR', label: 'Doctor', icon: Stethoscope, email: 'doktor@medguard.com' },
  { key: 'PATIENT', label: 'Patient', icon: User, email: 'hasta@medguard.com' },
  { key: 'ADMIN', label: 'Admin', icon: UserCog, email: 'admin@medguard.com' },
]

// ── Sol paneldeki özellikler: sadece gerçekten var olanlar ──
const FEATURES = [
  { icon: Layers, title: '5-layer screening', desc: 'Runs before every prescription is saved' },
  { icon: FlaskConical, title: 'CYP450 analysis', desc: 'Flags metabolic pathway conflicts' },
  { icon: HeartPulse, title: 'Patient context', desc: 'Considers conditions and herbal supplements' },
  { icon: UserCheck, title: 'Role-based access', desc: 'Separate views for doctors, patients and admins' },
]

// Role göre hangi panele gidileceği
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
  const status = err.response.status
  // YENİ: 403 = şifre doğru ama hesap aktif değil (örn. admin onayı bekleniyor).
  // Backend'in gönderdiği açıklayıcı mesajı olduğu gibi göster.
  if (status === 403 && err.response.data?.message) {
    return err.response.data.message
  }
  if (status === 400 || status === 401 || status === 403) {
    return 'The email or password is incorrect. Check them and try again.'
  }
  return 'Something went wrong on our side. Try again in a moment.'
}

// Navbar ile aynı logo: yeşil kare içinde beyaz kalkan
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

const inputStyle = (paddingRight) => ({
  width: '100%', borderRadius: 12, padding: `13px ${paddingRight}px 13px 42px`,
  border: `1.5px solid ${C.border}`, backgroundColor: C.white,
  fontSize: 14, color: C.navy, outline: 'none', boxSizing: 'border-box',
  fontFamily: 'inherit',
})

const iconInInput = {
  position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
  color: C.subtle, pointerEvents: 'none',
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState(null)
  const [showResetInfo, setShowResetInfo] = useState(false)

  // Sayfa İLK açıldığında oturum var mıydı? Sadece bir kez okunur.
  // (Giriş sırasında token yazılınca tekrar yönlendirme yarışı olmasın diye)
  const [initialSession] = useState(() => ({
    token: localStorage.getItem('token'),
    role: localStorage.getItem('role'),
  }))

  const { login } = useAuth()
  const navigate = useNavigate()

  // Zaten giriş yapmış kullanıcı /login'e gelirse kendi paneline gönder
  const existingPath = initialSession.token ? dashboardPath(initialSession.role) : null
  if (existingPath) {
    return <Navigate to={existingPath} replace />
  }

  const busy = isLoading || demoLoading !== null

  // Ortak giriş fonksiyonu: hem form hem demo butonları bunu kullanır
  const performLogin = async (credEmail, credPassword) => {
    setError('')
    try {
      const response = await loginApi({ email: credEmail, password: credPassword })
      // ÖNEMLİ: await ile bekliyoruz. AuthContext /doctors/me veya /patients/me
      // çağrısını bitirmeden panele gidersek, panel doctorId'yi boş görür.
      await login(response.data)
      const path = dashboardPath(response.data.role)
      if (path) {
        navigate(path, { replace: true })
      } else {
        setError('Your account has no recognized role. Contact your administrator.')
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    setIsLoading(true)
    try {
      await performLogin(email.trim(), password)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDemo = async (account) => {
    if (busy) return
    setDemoLoading(account.key)
    setEmail(account.email)
    setPassword(DEMO_PASSWORD)
    try {
      await performLogin(account.email, DEMO_PASSWORD)
    } finally {
      setDemoLoading(null)
    }
  }

  const focusBorder = (e) => { e.target.style.borderColor = C.primary }
  const blurBorder = (e) => { e.target.style.borderColor = C.border }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: C.bg, fontFamily: 'Inter, sans-serif' }}>

      {/* ── Sol panel: ürünün ne yaptığını anlatır (sadece masaüstü) ── */}
      <div className="left-panel" style={{
        width: '50%', padding: 48, display: 'flex', flexDirection: 'column',
        justifyContent: 'space-between', gap: 40, position: 'relative', overflow: 'hidden',
      }}>
        {/* Hafif arka plan deseni */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.05 }}
          xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M30 20v20M20 30h20" stroke={C.primary} strokeWidth="2" fill="none" />
              <circle cx="30" cy="30" r="8" stroke={C.primary} strokeWidth="1" fill="none" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        <div style={{ position: 'relative' }}>
          <BrandMark />
        </div>

        <div style={{ position: 'relative', maxWidth: 520 }}>
          <h1 style={{ fontSize: 34, fontWeight: 700, color: C.navy, lineHeight: 1.2, margin: '0 0 16px' }}>
            Catch dangerous drug interactions before the prescription is saved.
          </h1>
          <p style={{ color: C.body, fontSize: 15, lineHeight: 1.6, margin: '0 0 28px' }}>
            MedGuard checks every new prescription against the patient's other medications,
            conditions and supplements, and explains why each alert matters.
          </p>

          {/* Ürünün kalbini gösteren örnek uyarı kartı (sayfanın en dikkat çeken öğesi) */}
          <div style={{
            backgroundColor: C.white, border: `1px solid ${C.majorBorder}`,
            borderLeft: `4px solid ${C.major}`, borderRadius: 12, padding: '16px 18px',
            marginBottom: 28, boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <span style={{
                backgroundColor: C.majorBg, color: C.major, fontSize: 11, fontWeight: 700,
                padding: '3px 8px', borderRadius: 6,
              }}>
                MAJOR
              </span>
              <span style={{ fontSize: 12, color: C.subtle }}>Example alert</span>
            </div>
            <div style={{ fontWeight: 600, fontSize: 15, color: C.navy, marginTop: 10 }}>
              Warfarin + Fluconazole
            </div>
            <div style={{ fontSize: 13, color: C.body, lineHeight: 1.55, marginTop: 4 }}>
              Fluconazole inhibits CYP2C9, the main enzyme that clears warfarin.
              Warfarin levels can rise and increase the risk of bleeding.
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <div key={f.title} style={{
                  backgroundColor: C.white, borderRadius: 12, padding: 14,
                  border: `1px solid ${C.border}`,
                }}>
                  <Icon size={18} color={C.primary} style={{ marginBottom: 8 }} />
                  <div style={{ fontWeight: 600, fontSize: 13, color: C.navy, marginBottom: 2 }}>{f.title}</div>
                  <div style={{ fontSize: 12, color: C.subtle, lineHeight: 1.45 }}>{f.desc}</div>
                </div>
              )
            })}
          </div>
        </div>

        <div style={{ position: 'relative', fontSize: 12, color: C.subtle, lineHeight: 1.5 }}>
          © 2026 MedGuard. A clinical decision support prototype for demonstration.
          <br />Not intended for real clinical use.
        </div>
      </div>

      {/* ── Sağ panel: giriş formu ── */}
      <div className="right-panel" style={{
        width: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48,
      }}>
        <div style={{ width: '100%', maxWidth: 440 }}>

          {/* Mobilde sol panel gizlendiği için logo burada görünür */}
          <div className="mobile-logo" style={{ display: 'none', marginBottom: 32 }}>
            <BrandMark />
          </div>

          <h2 style={{ fontSize: 30, fontWeight: 700, color: C.navy, margin: '0 0 8px' }}>Welcome back</h2>
          <p style={{ color: C.body, margin: '0 0 28px', fontSize: 15 }}>
            Sign in to your MedGuard account.
          </p>

          {error && (
            <div role="alert" style={{
              display: 'flex', alignItems: 'flex-start', gap: 12, borderRadius: 12,
              padding: '14px 16px', marginBottom: 20, backgroundColor: C.majorBg,
              border: `1px solid ${C.majorBorder}`, color: C.major, fontSize: 13,
            }}>
              <AlertCircle size={16} style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <p style={{ fontWeight: 600, margin: '0 0 2px' }}>Sign-in failed</p>
                <p style={{ margin: 0 }}>{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate={false}>
            {/* E-posta */}
            <div style={{ marginBottom: 18 }}>
              <label htmlFor="email" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: C.navy, marginBottom: 8 }}>
                Email address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={iconInInput} />
                <input
                  id="email"
                  className="mg-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onInvalid={(e) => e.target.setCustomValidity(EMAIL_MESSAGE)}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="you@example.com"
                  required
                  style={inputStyle(14)}
                  onFocus={focusBorder}
                  onBlur={blurBorder}
                />
              </div>
            </div>

            {/* Şifre */}
            <div style={{ marginBottom: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label htmlFor="password" style={{ fontSize: 13, fontWeight: 500, color: C.navy }}>Password</label>
                <button
                  type="button"
                  className="mg-link"
                  onClick={() => setShowResetInfo((v) => !v)}
                  style={{ fontSize: 13, fontWeight: 500, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
                >
                  Forgot password?
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={iconInInput} />
                <input
                  id="password"
                  className="mg-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onInvalid={(e) => e.target.setCustomValidity(PASSWORD_MESSAGE)}
                  onInput={(e) => e.target.setCustomValidity('')}
                  placeholder="Enter your password"
                  required
                  style={inputStyle(42)}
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

              {/* Şifre sıfırlama: gerçek akış backend adımında gelecek, şimdilik dürüst bilgi */}
              {showResetInfo && (
                <div style={{
                  display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 12,
                  backgroundColor: C.successBg, border: `1px solid ${C.successBorder}`,
                  borderRadius: 12, padding: '12px 14px', fontSize: 13, color: C.primaryHover, lineHeight: 1.5,
                }}>
                  <Info size={16} style={{ marginTop: 2, flexShrink: 0 }} />
                  <span>Self-service password reset is coming soon. Until then, ask your administrator to reset your password.</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="mg-btn-primary"
              disabled={busy}
              style={{
                width: '100%', borderRadius: 12, padding: 14,
                backgroundColor: C.primary, color: C.white, fontFamily: 'inherit',
                fontWeight: 600, fontSize: 15, border: 'none', cursor: busy ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: '0 4px 14px rgba(45,106,79,0.25)', opacity: busy ? 0.8 : 1,
              }}
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="mg-spin" />
                  Signing in...
                </>
              ) : 'Sign in'}
            </button>
          </form>

          {/* ── Demo hesapları ── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '28px 0 14px' }}>
            <div style={{ flex: 1, height: 1, backgroundColor: C.border }} />
            <span style={{ fontSize: 13, color: C.subtle }}>or try a demo account</span>
            <div style={{ flex: 1, height: 1, backgroundColor: C.border }} />
          </div>

          <div className="demo-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {DEMO_ACCOUNTS.map((account) => {
              const Icon = account.icon
              const loadingThis = demoLoading === account.key
              return (
                <button
                  key={account.key}
                  type="button"
                  className="mg-btn-secondary"
                  onClick={() => handleDemo(account)}
                  disabled={busy}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                    padding: '12px 8px', borderRadius: 12, border: `1px solid ${C.border}`,
                    backgroundColor: C.white, color: C.navy, fontFamily: 'inherit',
                    fontSize: 13, fontWeight: 600, cursor: busy ? 'not-allowed' : 'pointer',
                    opacity: busy && !loadingThis ? 0.6 : 1,
                  }}
                >
                  {loadingThis
                    ? <Loader2 size={18} color={C.primary} className="mg-spin" />
                    : <Icon size={18} color={C.primary} />}
                  {account.label}
                </button>
              )
            })}
          </div>
          <p style={{ fontSize: 12, color: C.subtle, textAlign: 'center', margin: '10px 0 0' }}>
            Demo accounts use sample data only. No real patient information.
          </p>

          <p style={{ textAlign: 'center', fontSize: 14, color: C.body, margin: '28px 0 0' }}>
            New to MedGuard?{' '}
            <Link to="/register" className="mg-link" style={{ fontWeight: 600, color: C.primary, textDecoration: 'none' }}>
              Create an account
            </Link>
          </p>

          <p style={{
            textAlign: 'center', fontSize: 12, color: C.subtle, lineHeight: 1.5,
            margin: '24px 0 0', paddingTop: 20, borderTop: `1px solid ${C.border}`,
          }}>
            Secured with JWT authentication, BCrypt password hashing and role-based access.
          </p>

          {/* Mobilde sol paneldeki uyarı metni burada görünür */}
          <p className="mobile-footer" style={{ display: 'none', textAlign: 'center', fontSize: 12, color: C.subtle, lineHeight: 1.5, margin: '12px 0 0' }}>
            A clinical decision support prototype. Not intended for real clinical use.
          </p>
        </div>
      </div>

      <style>{`
        /* Yükleme ikonu dönmesi */
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .mg-spin { animation: spin 1s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .mg-spin { animation: none; } }

        /* Chrome otomatik doldurma rengini (açık mavi) beyaza sabitle */
        .mg-input:-webkit-autofill,
        .mg-input:-webkit-autofill:hover,
        .mg-input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
          -webkit-text-fill-color: #1C2B3A !important;
          caret-color: #1C2B3A;
          transition: background-color 9999s ease-in-out 0s;
        }

        /* Hover durumları */
        .mg-btn-primary:hover:not(:disabled) { background-color: #245a42 !important; }
        .mg-btn-secondary:hover:not(:disabled) { border-color: #2D6A4F !important; background-color: #F0FDF4 !important; }
        .mg-link:hover { text-decoration: underline !important; }
        .mg-icon-btn:hover { color: #4B5563 !important; }

        /* Klavyeyle gezinenler için görünür odak halkası */
        .mg-btn-primary:focus-visible,
        .mg-btn-secondary:focus-visible,
        .mg-link:focus-visible,
        .mg-icon-btn:focus-visible {
          outline: 2px solid #2D6A4F;
          outline-offset: 2px;
        }

        /* Mobil */
        @media (max-width: 768px) {
          .left-panel { display: none !important; }
          .right-panel { width: 100% !important; padding: 40px 20px 32px !important; align-items: flex-start !important; }
          .mobile-logo { display: block !important; }
          .mobile-footer { display: block !important; }
        }
      `}</style>
    </div>
  )
}