import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Shield, LogOut, LayoutDashboard, Users, FileText, Plus, Pill } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

// ── Tasarım renkleri ──
const C = {
  green: '#2D6A4F',
  greenHover: '#245a42',
  greenSoft: '#F0FDF4',
  navy: '#1C2B3A',
  body: '#4B5563',
  subtle: '#9CA3AF',
  border: '#E5E7EB',
  white: '#FFFFFF',
}

// ── Role göre menü ayarları ──
// match: o linkin hangi adreslerde "seçili" görüneceğini belirler.
// Örn. /doctor/prescriptions/new adresinde "Prescriptions" değil, "New" seçili görünür.
const NAV_CONFIG = {
  DOCTOR: {
    home: '/doctor/dashboard',
    roleLabel: 'Doctor',
    links: [
      { to: '/doctor/dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard,
        match: (p) => p === '/doctor/dashboard' },
      { to: '/doctor/patients', label: 'My Patients', short: 'Patients', icon: Users,
        match: (p) => p.startsWith('/doctor/patients') },
      { to: '/doctor/prescriptions', label: 'Prescriptions', short: 'Prescriptions', icon: FileText,
        match: (p) => p.startsWith('/doctor/prescriptions') && !p.startsWith('/doctor/prescriptions/new') },
    ],
    cta: { to: '/doctor/prescriptions/new', label: 'New Prescription', short: 'New', icon: Plus,
      match: (p) => p.startsWith('/doctor/prescriptions/new') },
  },
  PATIENT: {
    home: '/patient/dashboard',
    roleLabel: 'Patient',
    links: [
      { to: '/patient/dashboard', label: 'My Prescriptions', short: 'Prescriptions', icon: FileText,
        match: (p) => p.startsWith('/patient') },
    ],
    cta: null,
  },
  ADMIN: {
    home: '/admin/dashboard',
    roleLabel: 'Administrator',
    links: [
      { to: '/admin/dashboard', label: 'Drug Catalog', short: 'Catalog', icon: Pill,
        match: (p) => p.startsWith('/admin') },
    ],
    cta: null,
  },
}

// "Mehmet Demir" → "MD"
function initials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export default function Navbar() {
  const auth = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const role = auth.role || localStorage.getItem('role')
  const config = NAV_CONFIG[role] || NAV_CONFIG.PATIENT

  // Kullanıcının görünen adı (context'te yoksa localStorage'dan)
  const doctorName = auth.doctorName || localStorage.getItem('doctorName')
  const patientName = auth.patientName || localStorage.getItem('patientName')
  const email = auth.email || localStorage.getItem('email')

  let displayName = email || 'User'
  if (role === 'DOCTOR' && doctorName) displayName = `Dr. ${doctorName}`
  else if (role === 'PATIENT' && patientName) displayName = patientName
  else if (role === 'ADMIN') displayName = 'Admin'

  const avatarText = role === 'DOCTOR' ? initials(doctorName)
    : role === 'PATIENT' ? initials(patientName)
    : initials(displayName)

  // Mobil alt menüde gösterilecekler (doktorda "New" butonu da dahil)
  const mobileItems = config.cta ? [...config.links, config.cta] : config.links
  const showBottomBar = mobileItems.length > 1

  const handleLogout = () => {
    auth.logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      {/* ── Üst menü ── */}
      <header className="mgnav-header" style={{
        position: 'sticky', top: 0, zIndex: 40, height: 64, backgroundColor: C.white,
        borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center',
        padding: '0 32px', gap: 16, fontFamily: 'Inter, sans-serif',
      }}>

        {/* Sol: logo → ana sayfa */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', minWidth: 0 }}>
          <Link to={config.home} className="mgnav-focus" aria-label="MedGuard home"
            style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', borderRadius: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10, backgroundColor: C.green,
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Shield size={20} color={C.white} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.navy, lineHeight: 1.1 }}>MedGuard</div>
              <div style={{ fontSize: 11, color: C.subtle }}>Clinical Drug Safety</div>
            </div>
          </Link>
        </div>

        {/* Orta: sayfa linkleri (sadece masaüstü) */}
        <nav className="mgnav-links" aria-label="Main" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {config.links.map((link) => {
            const active = link.match(pathname)
            const Icon = link.icon
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-current={active ? 'page' : undefined}
                className={`mgnav-link mgnav-focus${active ? ' is-active' : ''}`}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 14px',
                  borderRadius: 10, fontSize: 14, fontWeight: 600, textDecoration: 'none',
                  color: active ? C.green : C.body,
                  backgroundColor: active ? C.greenSoft : 'transparent',
                }}
              >
                <Icon size={16} />
                {link.label}
              </Link>
            )
          })}
        </nav>

        {/* Sağ: yeni reçete butonu, kullanıcı, çıkış */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12 }}>
          {config.cta && (
            <Link
              to={config.cta.to}
              className="mgnav-cta mgnav-focus"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px',
                borderRadius: 10, backgroundColor: C.green, color: C.white, fontSize: 14,
                fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap',
              }}
            >
              <Plus size={16} />
              {config.cta.label}
            </Link>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div aria-hidden="true" style={{
              width: 34, height: 34, borderRadius: 10, backgroundColor: '#E8F5E9', color: C.green,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 700, flexShrink: 0,
            }}>
              {avatarText}
            </div>
            <div className="mgnav-user-text" style={{ lineHeight: 1.2 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: C.navy, whiteSpace: 'nowrap' }}>{displayName}</div>
              <div style={{ fontSize: 11, color: C.subtle }}>{config.roleLabel}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="mgnav-logout mgnav-focus"
            style={{
              width: 36, height: 36, borderRadius: 10, border: `1px solid ${C.border}`,
              backgroundColor: C.white, color: C.body, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>

      {/* ── Mobil alt menü (sadece birden fazla sayfa varsa) ── */}
      {showBottomBar && (
        <nav className="mgnav-bottom" aria-label="Main" style={{
          display: 'none', position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40,
          backgroundColor: C.white, borderTop: `1px solid ${C.border}`,
          gridTemplateColumns: `repeat(${mobileItems.length}, 1fr)`,
          paddingBottom: 'env(safe-area-inset-bottom)', fontFamily: 'Inter, sans-serif',
        }}>
          {mobileItems.map((item) => {
            const active = item.match(pathname)
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className="mgnav-focus"
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  gap: 4, height: 60, textDecoration: 'none', fontSize: 11, fontWeight: 600,
                  color: active ? C.green : C.subtle,
                }}
              >
                <Icon size={20} />
                {item.short}
              </Link>
            )
          })}
        </nav>
      )}

      <style>{`
        .mgnav-link:hover:not(.is-active) { background-color: #F9FAFB !important; color: #1C2B3A !important; }
        .mgnav-cta:hover { background-color: #245a42 !important; }
        .mgnav-logout:hover { color: #1C2B3A !important; border-color: #D1D5DB !important; }
        .mgnav-focus:focus-visible { outline: 2px solid #2D6A4F; outline-offset: 2px; }

        @media (max-width: 1024px) {
          .mgnav-user-text { display: none !important; }
        }
        @media (max-width: 768px) {
          .mgnav-header { padding: 0 16px !important; }
          .mgnav-links { display: none !important; }
          .mgnav-cta { display: none !important; }
          .mgnav-bottom { display: grid !important; }
          ${showBottomBar ? 'body { padding-bottom: 72px; }' : ''}
        }
      `}</style>
    </>
  )
}