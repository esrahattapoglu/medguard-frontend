import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Eye, Trash2, FileText, Plus, AlertTriangle, X, Pill, StickyNote } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { useAuth } from '../../context/AuthContext'
import { getPrescriptionsByDoctor, deletePrescription, getPrescriptionById } from '../../api/prescriptionApi'

const colors = {
  bg: '#FAF8F5',
  green: '#2D6A4F',
  greenHover: '#245a42',
  greenLight: '#F0FDF4',
  navy: '#1C2B3A',
  body: '#4B5563',
  subtle: '#9CA3AF',
  card: '#FFFFFF',
  border: '#E5E7EB',
  majorRed: '#DC2626',
  majorBg: '#FEF2F2',
}
const radius = { sm: 12, card: 16 }
const shadow = '0 1px 4px rgba(0,0,0,0.04)'

function initials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

function formatDate(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function avatarTint(name) {
  const tints = [
    { bg: '#E8F1EC', fg: '#2D6A4F' },
    { bg: '#EAF0F6', fg: '#1C2B3A' },
    { bg: '#FDECEC', fg: '#DC2626' },
    { bg: '#FBF0E2', fg: '#D97706' },
    { bg: '#EFEAF7', fg: '#6D4AA3' },
  ]
  let hash = 0
  for (let i = 0; i < (name || '').length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return tints[Math.abs(hash) % tints.length]
}

/* ---------- Küçük parçalar ---------- */

function Avatar({ name, size = 36 }) {
  const tint = avatarTint(name)
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', background: tint.bg, color: tint.fg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.36, fontWeight: 700, flexShrink: 0,
    }}>
      {initials(name)}
    </div>
  )
}

function MedPills({ meds }) {
  const shown = meds.slice(0, 3)
  const overflow = meds.length - shown.length
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {shown.map((m, i) => (
        <span key={i} style={{
          display: 'inline-block', padding: '3px 10px', borderRadius: 999,
          background: colors.bg, border: `1px solid ${colors.border}`,
          color: colors.navy, fontSize: 12.5, fontWeight: 500, whiteSpace: 'nowrap',
        }}>
          {m}
        </span>
      ))}
      {overflow > 0 && (
        <span style={{
          display: 'inline-block', padding: '3px 10px', borderRadius: 999,
          background: 'transparent', border: `1px dashed ${colors.border}`,
          color: colors.subtle, fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap',
        }}>
          +{overflow} more
        </span>
      )}
    </div>
  )
}

/* ---------- Silme onay modalı ---------- */

function DeleteModal({ prescription, onCancel, onConfirm, deleting }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(28,43,58,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 420, background: colors.card, borderRadius: radius.card,
          boxShadow: '0 12px 40px rgba(0,0,0,0.16)', padding: 24, position: 'relative',
        }}
      >
        <button
          aria-label="Close"
          onClick={onCancel}
          style={{
            position: 'absolute', top: 14, right: 14, width: 32, height: 32,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'transparent', border: 'none', borderRadius: 8,
            color: colors.subtle, cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        <div style={{
          width: 48, height: 48, borderRadius: 999, background: colors.majorBg,
          display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
        }}>
          <AlertTriangle size={24} color={colors.majorRed} />
        </div>

        <h2 style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 700, color: colors.navy }}>
          Delete this prescription?
        </h2>
        <p style={{ margin: '0 0 22px', fontSize: 14, lineHeight: 1.55, color: colors.body }}>
          This action cannot be undone. The prescription for{' '}
          <strong style={{ color: colors.navy }}>{prescription.patientName}</strong> dated{' '}
          <strong style={{ color: colors.navy }}>{formatDate(prescription.dateWritten)}</strong>{' '}
          will be permanently removed.
        </p>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            style={{
              padding: '10px 18px', borderRadius: radius.sm, border: `1px solid ${colors.border}`,
              background: colors.card, color: colors.body, fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            style={{
              padding: '10px 18px', borderRadius: radius.sm, border: 'none',
              background: deleting ? '#F3A6A6' : colors.majorRed, color: '#fff',
              fontSize: 14, fontWeight: 600, cursor: deleting ? 'not-allowed' : 'pointer',
            }}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Detay modalı ---------- */

function DetailModal({ prescriptionId, onClose }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    getPrescriptionById(prescriptionId)
      .then((res) => setDetail(res.data))
      .catch((err) => {
        console.error(err)
        setError("Couldn't load the prescription details.")
      })
      .finally(() => setLoading(false))
  }, [prescriptionId])

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(28,43,58,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 480, maxHeight: '85vh', overflowY: 'auto',
          background: colors.card, borderRadius: radius.card,
          boxShadow: '0 12px 40px rgba(0,0,0,0.16)', padding: 24, position: 'relative',
        }}
      >
        <button
          aria-label="Close"
          onClick={onClose}
          style={{
            position: 'absolute', top: 14, right: 14, width: 32, height: 32,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'transparent', border: 'none', borderRadius: 8,
            color: colors.subtle, cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        {loading && (
          <p style={{ fontSize: 14, color: colors.subtle, padding: '20px 0' }}>Loading...</p>
        )}

        {error && (
          <p style={{ fontSize: 14, color: colors.majorRed, padding: '20px 0' }}>{error}</p>
        )}

        {detail && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
              <Avatar name={detail.patient_name} size={40} />
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: colors.navy }}>
                  {detail.patient_name}
                </h2>
                <p style={{ margin: 0, fontSize: 13, color: colors.subtle }}>
                  {formatDate(detail.created_at)}
                </p>
              </div>
            </div>

            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Pill size={16} color={colors.green} />
                <span style={{ fontSize: 13, fontWeight: 700, color: colors.navy, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                  Medications
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(detail.items || []).map((item, i) => (
                  <div key={i} style={{
                    padding: '10px 14px', borderRadius: radius.sm,
                    background: colors.bg, border: `1px solid ${colors.border}`,
                  }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: colors.navy }}>{item.drug_name}</div>
                    <div style={{ fontSize: 12.5, color: colors.subtle, marginTop: 2 }}>
                      {item.dosage} · {item.frequency}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {detail.override_reason && (
              <div style={{ marginTop: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <AlertTriangle size={16} color={colors.majorRed} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: colors.navy, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                    Override Reason
                  </span>
                </div>
                <p style={{
                  margin: 0, fontSize: 13.5, color: colors.body, lineHeight: 1.5,
                  padding: '10px 14px', borderRadius: radius.sm,
                  background: colors.majorBg, border: '1px solid #F6D5D5',
                }}>
                  {detail.override_reason}
                </p>
              </div>
            )}

            {detail.notes && (
              <div style={{ marginTop: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <StickyNote size={16} color={colors.body} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: colors.navy, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                    Notes
                  </span>
                </div>
                <p style={{
                  margin: 0, fontSize: 13.5, color: colors.body, lineHeight: 1.5,
                  padding: '10px 14px', borderRadius: radius.sm,
                  background: colors.bg, border: `1px solid ${colors.border}`,
                }}>
                  {detail.notes}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- Ana sayfa ---------- */

export default function Prescriptions() {
  const { doctorId } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [prescriptions, setPrescriptions] = useState([])
  const [query, setQuery] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [viewingId, setViewingId] = useState(null)

  useEffect(() => {
    if (!doctorId) return
    getPrescriptionsByDoctor(doctorId)
      .then((res) => {
        const mapped = res.data
          .map((p) => ({
            id: p.id,
            patientName: p.patient_name,
            dateWritten: p.created_at,
            medications: (p.items || []).map((it) => it.drug_name),
          }))
          .sort((a, b) => new Date(b.dateWritten) - new Date(a.dateWritten))
        setPrescriptions(mapped)
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [doctorId])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return prescriptions
    return prescriptions.filter((p) =>
      p.patientName.toLowerCase().includes(q) ||
      p.medications.some((m) => m.toLowerCase().includes(q))
    )
  }, [prescriptions, query])

  const confirmDelete = () => {
    if (!pendingDelete) return
    setDeleting(true)
    deletePrescription(pendingDelete.id)
      .then(() => {
        setPrescriptions((prev) => prev.filter((p) => p.id !== pendingDelete.id))
        setPendingDelete(null)
      })
      .catch((err) => console.error(err))
      .finally(() => setDeleting(false))
  }

  const hasAny = prescriptions.length > 0
  const noResults = !loading && hasAny && filtered.length === 0

  return (
    <div style={{ minHeight: '100vh', background: colors.bg, fontFamily: 'Inter, sans-serif' }}>
      <style>{`
        @media (max-width: 767px) {
          .mg-header { flex-direction: column; align-items: stretch !important; }
          .mg-controls { width: 100%; }
          .mg-controls input { width: 100% !important; }
          .mg-desktop-table { display: none !important; }
          .mg-mobile-cards { display: flex !important; }
          .content-padding { padding: 16px !important; }
        }
        @media (min-width: 768px) {
          .mg-mobile-cards { display: none !important; }
        }
        @keyframes mgpulse { 0%,100% { opacity: 1 } 50% { opacity: .45 } }
      `}</style>

      <Navbar />

      <main className="content-padding" style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 20px 64px' }}>
        <div className="mg-header" style={{
          display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, marginBottom: 24,
        }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: colors.navy }}>Prescriptions</h1>
            <p style={{ margin: '6px 0 0', fontSize: 14.5, color: colors.subtle }}>
              Full history of prescriptions you've written
            </p>
          </div>

          <div className="mg-controls" style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} color={colors.subtle}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by patient or drug..."
                style={{
                  width: 240, maxWidth: '100%', padding: '10px 12px 10px 36px', borderRadius: radius.sm,
                  border: `1px solid ${colors.border}`, background: colors.card, fontSize: 14,
                  color: colors.navy, outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : !hasAny ? (
          <EmptyState onWrite={() => navigate('/doctor/prescriptions/new')} />
        ) : noResults ? (
          <NoResultsState />
        ) : (
          <>
            <DesktopTable rows={filtered} onDelete={setPendingDelete} onView={setViewingId} />
            <MobileCards rows={filtered} onDelete={setPendingDelete} onView={setViewingId} />
          </>
        )}
      </main>

      {viewingId && (
        <DetailModal prescriptionId={viewingId} onClose={() => setViewingId(null)} />
      )}

      {pendingDelete && (
        <DeleteModal
          prescription={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
          deleting={deleting}
        />
      )}
    </div>
  )
}

/* ---------- Masaüstü tablo ---------- */

function DesktopTable({ rows, onDelete, onView }) {
  return (
    <div className="mg-desktop-table" style={{
      background: colors.card, border: `1px solid ${colors.border}`, borderRadius: radius.card,
      boxShadow: shadow, overflow: 'hidden',
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
        <colgroup>
          <col style={{ width: '24%' }} />
          <col style={{ width: '16%' }} />
          <col style={{ width: '44%' }} />
          <col style={{ width: '16%' }} />
        </colgroup>
        <thead>
          <tr style={{ background: colors.bg }}>
            <Th>Patient</Th>
            <Th>Date written</Th>
            <Th>Medications</Th>
            <Th align="right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p, i) => (
            <tr key={p.id} style={{ borderTop: i === 0 ? 'none' : `1px solid ${colors.border}` }}>
              <Td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar name={p.patientName} />
                  <span style={{ fontWeight: 600, color: colors.navy, fontSize: 14.5 }}>{p.patientName}</span>
                </div>
              </Td>
              <Td><span style={{ color: colors.body, fontSize: 14 }}>{formatDate(p.dateWritten)}</span></Td>
              <Td><MedPills meds={p.medications} /></Td>
              <Td align="right">
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <IconButton label="View detail" onClick={() => onView(p.id)}>
                    <Eye size={17} />
                  </IconButton>
                  <IconButton label="Delete prescription" danger onClick={() => onDelete(p)}>
                    <Trash2 size={17} />
                  </IconButton>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Th({ children, align = 'left' }) {
  return (
    <th style={{
      textAlign: align, padding: '14px 18px', fontSize: 12, fontWeight: 600,
      letterSpacing: 0.3, textTransform: 'uppercase', color: colors.subtle,
    }}>
      {children}
    </th>
  )
}

function Td({ children, align = 'left' }) {
  return <td style={{ textAlign: align, padding: '16px 18px', verticalAlign: 'middle' }}>{children}</td>
}

function IconButton({ children, label, danger, onClick }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{
        width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
        borderRadius: 10, border: `1px solid ${colors.border}`, background: colors.card,
        color: danger ? colors.majorRed : colors.body, cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

/* ---------- Mobil kartlar ---------- */

function MobileCards({ rows, onDelete, onView }) {
  return (
    <div className="mg-mobile-cards" style={{ flexDirection: 'column', gap: 14, display: 'none' }}>
      {rows.map((p) => (
        <div key={p.id} style={{
          background: colors.card, border: `1px solid ${colors.border}`, borderRadius: radius.card,
          boxShadow: shadow, padding: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <Avatar name={p.patientName} size={40} />
            <span style={{ fontWeight: 700, color: colors.navy, fontSize: 15.5 }}>{p.patientName}</span>
          </div>

          <CardRow label="Date written">
            <span style={{ color: colors.body, fontSize: 14 }}>{formatDate(p.dateWritten)}</span>
          </CardRow>
          <CardRow label="Medications">
            <MedPills meds={p.medications} />
          </CardRow>

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <CardButton onClick={() => onView(p.id)}>
              <Eye size={16} /> View
            </CardButton>
            <CardButton danger onClick={() => onDelete(p)}>
              <Trash2 size={16} /> Delete
            </CardButton>
          </div>
        </div>
      ))}
    </div>
  )
}

function CardRow({ label, children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16,
      padding: '8px 0', borderTop: `1px solid ${colors.border}`,
    }}>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: colors.subtle, paddingTop: 2 }}>{label}</span>
      <div style={{ textAlign: 'right', maxWidth: '70%', display: 'flex', justifyContent: 'flex-end' }}>
        {children}
      </div>
    </div>
  )
}

function CardButton({ children, danger, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        padding: '11px 0', borderRadius: radius.sm,
        border: `1px solid ${danger ? '#F6D5D5' : colors.border}`,
        background: danger ? colors.majorBg : colors.card,
        color: danger ? colors.majorRed : colors.body, fontSize: 14, fontWeight: 600, cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

/* ---------- Durumlar ---------- */

function LoadingState() {
  return (
    <div style={{
      background: colors.card, border: `1px solid ${colors.border}`, borderRadius: radius.card,
      boxShadow: shadow, padding: '18px',
    }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0',
          borderTop: i === 0 ? 'none' : `1px solid ${colors.border}`,
        }}>
          <Skeleton w={36} h={36} r="50%" />
          <Skeleton w={140} h={14} />
          <Skeleton w={90} h={14} />
          <div style={{ flex: 1 }} />
          <Skeleton w={70} h={26} r={999} />
        </div>
      ))}
      <p style={{ textAlign: 'center', color: colors.subtle, fontSize: 13, margin: '14px 0 4px' }}>Loading…</p>
    </div>
  )
}

function Skeleton({ w, h, r = 8 }) {
  return (
    <div style={{
      width: w, height: h, borderRadius: r, background: '#EEF0F2',
      animation: 'mgpulse 1.4s ease-in-out infinite', flexShrink: 0,
    }} />
  )
}

function EmptyState({ onWrite }) {
  return (
    <div style={{
      background: colors.card, border: `1px solid ${colors.border}`, borderRadius: radius.card,
      boxShadow: shadow, padding: '72px 24px', textAlign: 'center',
    }}>
      <div style={{
        width: 64, height: 64, borderRadius: 999, background: colors.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px',
      }}>
        <FileText size={28} color={colors.subtle} />
      </div>
      <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 700, color: colors.navy }}>No prescriptions yet</h2>
      <p style={{ margin: '0 0 22px', fontSize: 14, color: colors.subtle }}>
        Prescriptions you write will appear here for easy review.
      </p>
      <button
        onClick={onWrite}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 8, background: colors.green, color: '#fff',
          border: 'none', borderRadius: radius.sm, padding: '11px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
        }}
      >
        <Plus size={16} strokeWidth={2.5} />
        Write New Prescription
      </button>
    </div>
  )
}

function NoResultsState() {
  return (
    <div style={{
      background: colors.card, border: `1px solid ${colors.border}`, borderRadius: radius.card,
      boxShadow: shadow, padding: '56px 24px', textAlign: 'center',
    }}>
      <div style={{
        width: 56, height: 56, borderRadius: 999, background: colors.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
      }}>
        <Search size={24} color={colors.subtle} />
      </div>
      <h2 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700, color: colors.navy }}>No matching prescriptions</h2>
      <p style={{ margin: 0, fontSize: 14, color: colors.subtle }}>Try adjusting your search.</p>
    </div>
  )
}