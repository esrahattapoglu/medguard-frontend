import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Users, Phone, Calendar, FileText } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { getMyPatients } from '../../api/doctorApi'

const colors = {
  bg: '#FAF8F5',
  primary: '#2D6A4F',
  primaryHover: '#245a42',
  navy: '#1C2B3A',
  body: '#4B5563',
  subtle: '#9CA3AF',
  card: '#FFFFFF',
  border: '#E5E7EB',
}

function initials(p) {
  return `${p.first_name?.[0] || ''}${p.last_name?.[0] || ''}`.toUpperCase()
}

function fullName(p) {
  return `${p.first_name} ${p.last_name}`
}

function formatBirthDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function ConditionBadges({ diseases }) {
  if (!diseases || diseases.length === 0) {
    return <span style={{ fontSize: 14, color: colors.subtle }}>None recorded</span>
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {diseases.map((d) => (
        <span
          key={d}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            borderRadius: 8,
            background: '#F3F4F6',
            padding: '2px 10px',
            fontSize: 12,
            fontWeight: 500,
            color: colors.navy,
          }}
        >
          {d}
        </span>
      ))}
    </div>
  )
}

function Avatar({ patient }) {
  return (
    <span
      style={{
        display: 'flex',
        flexShrink: 0,
        height: 40,
        width: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '50%',
        background: 'rgba(45,106,79,0.1)',
        fontSize: 14,
        fontWeight: 600,
        color: colors.primary,
      }}
    >
      {initials(patient)}
    </span>
  )
}

function RowActions({ patient, onPrescribe, navigate }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button
        type="button"
        onClick={() => navigate(`/doctor/patients/${patient.id}`)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          borderRadius: 8,
          border: `1px solid ${colors.border}`,
          background: colors.card,
          padding: '6px 12px',
          fontSize: 14,
          fontWeight: 500,
          color: colors.navy,
          cursor: 'pointer',
        }}
      >
        View Detail
      </button>
      <button
        type="button"
        onClick={() => onPrescribe(patient)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          borderRadius: 8,
          border: 'none',
          background: colors.primary,
          padding: '6px 12px',
          fontSize: 14,
          fontWeight: 500,
          color: '#fff',
          cursor: 'pointer',
        }}
        onMouseOver={(e) => (e.currentTarget.style.background = colors.primaryHover)}
        onMouseOut={(e) => (e.currentTarget.style.background = colors.primary)}
      >
        <FileText size={16} />
        <span className="prescribe-full">Write Prescription</span>
        <span className="prescribe-short">Prescribe</span>
      </button>
    </div>
  )
}

function EmptyState({ query }) {
  return (
    <div
      style={{
        marginTop: 24,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        border: `1px dashed ${colors.border}`,
        background: colors.card,
        padding: '64px 24px',
        textAlign: 'center',
        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
      }}
    >
      <span
        style={{
          display: 'flex',
          height: 48,
          width: 48,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '50%',
          background: '#F3F4F6',
        }}
      >
        <Users size={24} color={colors.subtle} />
      </span>
      <h2 style={{ marginTop: 16, fontSize: 16, fontWeight: 600, color: colors.navy }}>No patients found</h2>
      <p style={{ marginTop: 4, maxWidth: 380, fontSize: 14, color: colors.body }}>
        {query
          ? `No patients match "${query}". Try a different name, phone number, or condition.`
          : "You don't have any patients yet. New patients will appear here once added."}
      </p>
    </div>
  )
}

export default function MyPatients() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let mounted = true
    getMyPatients()
      .then((res) => {
        if (mounted) setPatients(res.data)
      })
      .catch((err) => {
        if (mounted) setError("Couldn't load your patients. Try refreshing the page.")
        console.error(err)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return patients
    return patients.filter((p) => {
      return (
        fullName(p).toLowerCase().includes(q) ||
        (p.phone_number || '').toLowerCase().includes(q) ||
        (p.diseases || []).some((d) => d.toLowerCase().includes(q))
      )
    })
  }, [query, patients])

  const handlePrescribe = (patient) => {
    navigate('/doctor/prescriptions/new', { state: { patientId: patient.id } })
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.bg, fontFamily: 'Inter, sans-serif' }}>
      <style>{`
        @media (max-width: 767px) {
          .desktop-table { display: none !important; }
          .mobile-cards { display: flex !important; }
          .header-row { flex-direction: column !important; align-items: flex-start !important; }
          .search-wrap { width: 100% !important; max-width: none !important; }
          .content-padding { padding: 16px !important; }
        }
        @media (min-width: 768px) {
          .mobile-cards { display: none !important; }
        }
        @media (min-width: 1024px) {
          .prescribe-short { display: none !important; }
        }
        @media (max-width: 1023px) {
          .prescribe-full { display: none !important; }
        }
      `}</style>

      <Navbar />

      <main className="content-padding" style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        <div
          className="header-row"
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 700, color: colors.navy, margin: 0 }}>My Patients</h1>
            <p style={{ marginTop: 4, fontSize: 14, color: colors.body }}>
              Review patient profiles, conditions, and supplements before prescribing.
            </p>
          </div>
          <div className="search-wrap" style={{ position: 'relative', width: '100%', maxWidth: 288 }}>
            <Search
              size={16}
              color={colors.subtle}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patients, conditions..."
              aria-label="Search patients"
              style={{
                width: '100%',
                borderRadius: 12,
                border: `1px solid ${colors.border}`,
                background: colors.card,
                padding: '10px 12px 10px 36px',
                fontSize: 14,
                color: colors.navy,
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {loading && (
          <div style={{ marginTop: 24, textAlign: 'center', color: colors.subtle, fontSize: 14 }}>
            Loading patients...
          </div>
        )}

        {error && (
          <div style={{ marginTop: 24, textAlign: 'center', color: '#DC2626', fontSize: 14 }}>{error}</div>
        )}

        {!loading && !error && filtered.length === 0 && <EmptyState query={query} />}

        {!loading && !error && filtered.length > 0 && (
          <>
            {/* Desktop table */}
            <div
              className="desktop-table"
              style={{
                overflow: 'hidden',
                borderRadius: 16,
                border: `1px solid ${colors.border}`,
                background: colors.card,
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${colors.border}`, background: '#FAFAFA' }}>
                    {['Patient', 'Date of Birth', 'Phone', 'Conditions', 'Actions'].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: '14px 24px',
                          fontSize: 12,
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: 0.4,
                          color: colors.subtle,
                          textAlign: h === 'Actions' ? 'right' : 'left',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                      <td style={{ padding: '16px 24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <Avatar patient={p} />
                          <span style={{ fontWeight: 600, color: colors.navy }}>{fullName(p)}</span>
                        </div>
                      </td>
                      <td style={{ padding: '16px 24px', fontSize: 14, color: colors.body }}>
                        {formatBirthDate(p.birth_date)}
                      </td>
                      <td style={{ padding: '16px 24px', fontSize: 14, color: colors.body }}>{p.phone_number}</td>
                      <td style={{ padding: '16px 24px' }}>
                        <ConditionBadges diseases={p.diseases} />
                      </td>
                      <td style={{ padding: '16px 24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <RowActions patient={p} onPrescribe={handlePrescribe} navigate={navigate} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mobile-cards" style={{ flexDirection: 'column', gap: 16, display: 'none' }}>
              {filtered.map((p) => (
                <article
                  key={p.id}
                  style={{
                    borderRadius: 16,
                    border: `1px solid ${colors.border}`,
                    background: colors.card,
                    padding: 16,
                    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar patient={p} />
                    <span style={{ fontWeight: 600, color: colors.navy }}>{fullName(p)}</span>
                  </div>
                  <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                      <Calendar size={16} color={colors.subtle} />
                      <span style={{ color: colors.body }}>{formatBirthDate(p.birth_date)}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                      <Phone size={16} color={colors.subtle} />
                      <span style={{ color: colors.body }}>{p.phone_number}</span>
                    </div>
                    <div>
                      <div style={{ marginBottom: 6, fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: colors.subtle }}>
                        Conditions
                      </div>
                      <ConditionBadges diseases={p.diseases} />
                    </div>
                  </div>
                  <div style={{ marginTop: 16, borderTop: `1px solid ${colors.border}`, paddingTop: 16 }}>
                    <RowActions patient={p} onPrescribe={handlePrescribe} navigate={navigate} />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}