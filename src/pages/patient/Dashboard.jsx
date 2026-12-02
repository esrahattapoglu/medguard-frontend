import { useEffect, useState } from 'react'
import { FileText, Eye, Calendar, Pill, X } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { useAuth } from '../../context/AuthContext'
import { getMyPrescriptions } from '../../api/prescriptionApi'

const C = {
  bg: '#FAF8F5',
  green: '#2D6A4F',
  greenHover: '#245a42',
  navy: '#1C2B3A',
  body: '#4B5563',
  subtle: '#9CA3AF',
  card: '#FFFFFF',
  border: '#E5E7EB',
  success: '#16A34A',
  successBg: '#F0FDF4',
  blue: '#2563EB',
  blueBg: '#EFF6FF',
}
const RADIUS = { sm: 12, card: 16 }
const SHADOW = '0 1px 4px rgba(0,0,0,0.04)'

function formatDate(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function formatDateLong(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  if (h < 22) return 'Good evening'
  return 'Good night'
}

/* ---------- Stat kartları ---------- */

function StatCard({ icon: Icon, iconBg, iconColor, value, label }) {
  return (
    <div style={{
      backgroundColor: C.card, border: `1px solid ${C.border}`, borderRadius: RADIUS.card,
      boxShadow: SHADOW, padding: 24, display: 'flex', alignItems: 'center', gap: 16,
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 12, backgroundColor: iconBg, color: iconColor,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Icon size={24} strokeWidth={2} />
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 14, color: C.subtle, marginTop: 4 }}>{label}</div>
      </div>
    </div>
  )
}

function StatCards({ prescriptions }) {
  const totalPrescriptions = prescriptions.length
  const uniqueMedications = new Set(
    prescriptions.flatMap((p) => p.medications.map((m) => m.name))
  ).size
  return (
    <div className="mg-stat-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
      <StatCard icon={FileText} iconBg={C.blueBg} iconColor={C.blue} value={totalPrescriptions} label="Total Prescriptions" />
      <StatCard icon={Pill} iconBg={C.successBg} iconColor={C.green} value={uniqueMedications} label="Active Medications" />
    </div>
  )
}

/* ---------- İlaç badge'leri ---------- */

function MedBadges({ meds }) {
  const shown = meds.slice(0, 3)
  const overflow = meds.length - shown.length
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {shown.map((m, i) => (
        <span key={i} style={{
          fontSize: 12, fontWeight: 500, color: C.green, backgroundColor: C.successBg,
          border: `1px solid ${C.border}`, borderRadius: 999, padding: '3px 10px',
        }}>
          {m.name}
        </span>
      ))}
      {overflow > 0 && (
        <span style={{
          fontSize: 12, fontWeight: 500, color: C.subtle, backgroundColor: C.bg,
          border: `1px solid ${C.border}`, borderRadius: 999, padding: '3px 10px',
        }}>
          {`+${overflow} more`}
        </span>
      )}
    </div>
  )
}

function ViewButton({ onClick }) {
  return (
    <button
      type="button"
      aria-label="View prescription detail"
      title="View detail"
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 36, height: 36, borderRadius: 8, border: `1px solid ${C.border}`,
        backgroundColor: C.card, color: C.green, cursor: 'pointer',
      }}
    >
      <Eye size={16} strokeWidth={2} />
    </button>
  )
}

/* ---------- Reçete listesi ---------- */

function EmptyState() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      textAlign: 'center', padding: '56px 24px',
    }}>
      <div style={{
        width: 56, height: 56, borderRadius: 14, backgroundColor: C.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
      }}>
        <FileText size={26} color={C.subtle} />
      </div>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.navy }}>No prescriptions yet</div>
      <div style={{ fontSize: 14, color: C.subtle, marginTop: 6, maxWidth: 320 }}>
        Your prescriptions will appear here once your doctor writes one.
      </div>
    </div>
  )
}

function SkeletonRows() {
  return (
    <div style={{ padding: '8px 0' }}>
      {[0, 1, 2, 3].map((r) => (
        <div key={r} style={{
          display: 'flex', alignItems: 'center', gap: 16, padding: '18px 24px',
          borderTop: r === 0 ? 'none' : `1px solid ${C.border}`,
        }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="mg-skel" style={{ width: '30%', height: 12, borderRadius: 6 }} />
            <div className="mg-skel" style={{ width: '55%', height: 12, borderRadius: 6 }} />
          </div>
          <div className="mg-skel" style={{ width: 36, height: 36, borderRadius: 8 }} />
        </div>
      ))}
    </div>
  )
}

function PrescriptionsList({ prescriptions, loading, onView }) {
  return (
    <section>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy, margin: '0 0 16px' }}>My Prescriptions</h2>

      <div style={{
        backgroundColor: C.card, border: `1px solid ${C.border}`, borderRadius: RADIUS.card,
        boxShadow: SHADOW, overflow: 'hidden',
      }}>
        {loading ? (
          <SkeletonRows />
        ) : prescriptions.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* Masaüstü tablo */}
            <table className="mg-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Date Written', 'Prescribing Doctor', 'Your Medications', ''].map((h, i) => (
                    <th key={i} style={{
                      textAlign: i === 3 ? 'right' : 'left', fontSize: 12, fontWeight: 600,
                      color: C.subtle, textTransform: 'uppercase', letterSpacing: 0.4,
                      padding: '14px 24px', borderBottom: `1px solid ${C.border}`,
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {prescriptions.map((p, idx) => (
                  <tr key={p.id}>
                    <td style={{
                      padding: '18px 24px', borderTop: idx === 0 ? 'none' : `1px solid ${C.border}`,
                      fontSize: 14, color: C.body, whiteSpace: 'nowrap',
                    }}>
                      {formatDate(p.dateWritten)}
                    </td>
                    <td style={{ padding: '18px 24px', borderTop: idx === 0 ? 'none' : `1px solid ${C.border}` }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: C.navy }}>{p.doctorName}</div>
                    </td>
                    <td style={{ padding: '18px 24px', borderTop: idx === 0 ? 'none' : `1px solid ${C.border}` }}>
                      <MedBadges meds={p.medications} />
                    </td>
                    <td style={{
                      padding: '18px 24px', borderTop: idx === 0 ? 'none' : `1px solid ${C.border}`, textAlign: 'right',
                    }}>
                      <ViewButton onClick={() => onView(p)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobil kartlar */}
            <div className="mg-cards">
              {prescriptions.map((p, idx) => (
                <div key={p.id} style={{
                  padding: 16, borderTop: idx === 0 ? 'none' : `1px solid ${C.border}`,
                  display: 'flex', flexDirection: 'column', gap: 12,
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, color: C.navy }}>{p.doctorName}</div>
                    <ViewButton onClick={() => onView(p)} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.body }}>
                    <Calendar size={14} color={C.subtle} />
                    {formatDate(p.dateWritten)}
                  </div>
                  <MedBadges meds={p.medications} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/* ---------- Detay modalı ---------- */

function DetailModal({ prescription, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, backgroundColor: 'rgba(28,43,58,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 50,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: C.card, borderRadius: RADIUS.card, width: '100%', maxWidth: 520,
          maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(0,0,0,0.18)',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          padding: '24px 24px 16px', borderBottom: `1px solid ${C.border}`,
        }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.navy }}>Prescription Details</div>
            <div style={{ fontSize: 13, color: C.subtle, marginTop: 4 }}>
              Reference #{prescription.id}
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36,
              borderRadius: 8, border: `1px solid ${C.border}`, backgroundColor: C.card,
              color: C.body, cursor: 'pointer', flexShrink: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
            <div style={{ minWidth: 160 }}>
              <div style={{ fontSize: 12, color: C.subtle, marginBottom: 4 }}>Prescribing doctor</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.navy }}>{prescription.doctorName}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: C.subtle, marginBottom: 4 }}>Date written</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 600, color: C.navy }}>
                <Calendar size={16} color={C.subtle} />
                {formatDateLong(prescription.dateWritten)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: C.navy, marginBottom: 12 }}>
            <Pill size={16} color={C.green} />
            Your Medications
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {prescription.medications.map((m, i) => (
              <div key={i} style={{
                border: `1px solid ${C.border}`, borderRadius: RADIUS.sm, padding: '14px 16px', backgroundColor: C.bg,
              }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: C.navy }}>
                  {m.name} <span style={{ color: C.green, fontWeight: 600 }}>· {m.dosage}</span>
                </div>
                <div style={{ fontSize: 13, color: C.body, marginTop: 4 }}>{m.frequency}</div>
              </div>
            ))}
          </div>

          {prescription.notes && (
            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 12, color: C.subtle, marginBottom: 6 }}>Notes from your doctor</div>
              <div style={{
                fontSize: 14, color: C.body, lineHeight: 1.5, backgroundColor: C.successBg,
                border: `1px solid ${C.border}`, borderRadius: RADIUS.sm, padding: '14px 16px',
              }}>
                {prescription.notes}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- Ana sayfa ---------- */

export default function PatientDashboard() {
  const { patientName } = useAuth()
  const [loading, setLoading] = useState(true)
  const [prescriptions, setPrescriptions] = useState([])
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    getMyPrescriptions()
      .then((res) => {
        const mapped = res.data
          .map((p) => ({
            id: p.id,
            dateWritten: p.created_at,
            doctorName: p.doctor_name,
            medications: (p.items || []).map((it) => ({
              name: it.drug_name,
              dosage: it.dosage,
              frequency: it.frequency,
            })),
            notes: p.notes,
          }))
          .sort((a, b) => new Date(b.dateWritten) - new Date(a.dateWritten))
        setPrescriptions(mapped)
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  const firstName = patientName ? patientName.split(' ')[0] : 'there'

  return (
    <div style={{ minHeight: '100vh', backgroundColor: C.bg, fontFamily: 'Inter, sans-serif' }}>
      <style>{`
        .mg-cards { display: none; }
        @keyframes mg-pulse { 0% { opacity: 1; } 50% { opacity: 0.45; } 100% { opacity: 1; } }
        .mg-skel { background-color: #ECECEC; animation: mg-pulse 1.4s ease-in-out infinite; }
        @media (max-width: 768px) {
          .mg-main { padding: 20px 16px !important; }
          .mg-stat-grid { grid-template-columns: 1fr !important; }
          .mg-table { display: none !important; }
          .mg-cards { display: block !important; }
        }
      `}</style>

      <Navbar />

      <main className="mg-main" style={{ maxWidth: 1200, margin: '0 auto', padding: 32 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: C.navy, margin: 0, letterSpacing: -0.3 }}>
            {getGreeting()}, {firstName}
          </h1>
          <p style={{ fontSize: 15, color: C.body, margin: '6px 0 0' }}>
            Here's an overview of your prescriptions.
          </p>
        </div>

        <div style={{ marginBottom: 32 }}>
          <StatCards prescriptions={loading ? [] : prescriptions} />
        </div>

        <PrescriptionsList prescriptions={prescriptions} loading={loading} onView={setSelected} />
      </main>

      {selected && <DetailModal prescription={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}