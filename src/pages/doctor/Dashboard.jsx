import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Users, FileText, Plus, AlertTriangle, Eye, ArrowUpRight } from 'lucide-react'
import Navbar from '../../components/Navbar'
import { getMyPatients } from '../../api/doctorApi'
import { getPrescriptionsByDoctor } from '../../api/prescriptionApi'

export default function DoctorDashboard() {
  const { doctorId, doctorName } = useAuth()
  const navigate = useNavigate()
  const [patients, setPatients] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!doctorId) return
    Promise.all([
      getMyPatients(),
      getPrescriptionsByDoctor(doctorId)
    ]).then(([patientsRes, prescriptionsRes]) => {
      setPatients(patientsRes.data)
      setPrescriptions(prescriptionsRes.data)
    }).finally(() => setLoading(false))
  }, [doctorId])

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    if (hour < 22) return 'Good evening'
    return 'Good night'
  }

  const recentPrescriptions = [...prescriptions]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5)

  const getInitials = (name) => {
    if (!name) return '?'
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FAF8F5', fontFamily: 'Inter, sans-serif' }}>

      {/* Ortak menü (logo, sekmeler, kullanıcı, çıkış, mobil alt menü) */}
      <Navbar />

      {/* İçerik */}
      <div className="content-padding" style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>

        {/* Hoşgeldin */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#1C2B3A', marginBottom: 4 }}>
            {getGreeting()}, Dr. {doctorName?.split(' ')[0]} 
          </h1>
          <p style={{ color: '#4B5563', fontSize: 14 }}>Here's your clinical overview for today.</p>
        </div>

        {/* Stat kartları */}
        <div className="stat-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 32 }}>
          {[
            {
              icon: <Users size={24} color="#2D6A4F" />,
              bg: '#F0FDF4', label: 'My Patients',
              value: loading ? '...' : patients.length,
              sub: 'Total registered'
            },
            {
              icon: <FileText size={24} color="#2563EB" />,
              bg: '#EFF6FF', label: 'Total Prescriptions',
              value: loading ? '...' : prescriptions.length,
              sub: 'All time'
            },
            {
              icon: <AlertTriangle size={24} color="#DC2626" />,
              bg: '#FEF2F2', label: 'Interaction Warnings',
              value: loading ? '...' : prescriptions.filter(p => p.warnings?.length > 0).length,
              sub: 'With warnings'
            },
          ].map((card) => (
            <div key={card.label} style={{
              backgroundColor: '#FFFFFF', borderRadius: 16, padding: '24px',
              border: '1px solid #E5E7EB', boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
              position: 'relative'
            }}>
              <ArrowUpRight size={16} color="#9CA3AF" style={{ position: 'absolute', top: 20, right: 20 }} />
              <div style={{
                width: 48, height: 48, borderRadius: 12, backgroundColor: card.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16
              }}>
                {card.icon}
              </div>
              <div style={{ fontSize: 13, color: '#4B5563', marginBottom: 4 }}>{card.label}</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#1C2B3A', marginBottom: 4 }}>{card.value}</div>
              <div style={{ fontSize: 12, color: '#9CA3AF' }}>{card.sub}</div>
            </div>
          ))}
        </div>

        {/* Recent Prescriptions */}
        <div style={{
          backgroundColor: '#FFFFFF', borderRadius: 16, border: '1px solid #E5E7EB',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: 24, overflow: 'hidden'
        }}>
          <div style={{
            padding: '20px 24px', borderBottom: '1px solid #F3F4F6',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: '#1C2B3A' }}>Recent Prescriptions</h2>
            <button onClick={() => navigate('/doctor/prescriptions')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#2D6A4F', fontWeight: 500 }}>
              View all
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
              <thead>
                <tr style={{ backgroundColor: '#F9FAFB' }}>
                  {['PATIENT NAME', 'DATE', 'DRUGS', 'ACTIONS'].map(h => (
                    <th key={h} style={{
                      padding: '12px 24px', textAlign: 'left',
                      fontSize: 11, fontWeight: 600, color: '#6B7280', letterSpacing: '0.05em'
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: '#9CA3AF' }}>
                      Loading...
                    </td>
                  </tr>
                ) : recentPrescriptions.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: '#9CA3AF' }}>
                      No prescriptions yet
                    </td>
                  </tr>
                ) : recentPrescriptions.map((p) => (
                  <tr key={p.id} style={{ borderTop: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: 10,
                          backgroundColor: '#E8F5E9', display: 'flex', alignItems: 'center',
                          justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#2D6A4F',
                          flexShrink: 0
                        }}>
                          {getInitials(p.patient_name)}
                        </div>
                        <span style={{ fontSize: 14, fontWeight: 500, color: '#1C2B3A' }}>{p.patient_name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px', fontSize: 14, color: '#4B5563', whiteSpace: 'nowrap' }}>
                      {formatDate(p.created_at)}
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {p.items?.slice(0, 3).map((item, idx) => (
                          <span key={idx} style={{
                            fontSize: 12, padding: '3px 10px', borderRadius: 20,
                            backgroundColor: '#F3F4F6', color: '#4B5563', whiteSpace: 'nowrap'
                          }}>
                            {item.drug_name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <button
                        onClick={() => navigate(`/doctor/prescriptions/${p.id}`)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}>
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{
          backgroundColor: '#FFFFFF', borderRadius: 16, border: '1px solid #E5E7EB',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)', padding: '24px'
        }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#1C2B3A', marginBottom: 4 }}>Quick Actions</h2>
          <p style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 20 }}>Jump straight into your most common tasks.</p>
          <div className="quick-actions-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <button onClick={() => navigate('/doctor/prescriptions/new')}
              style={{
                backgroundColor: '#2D6A4F', color: '#FFFFFF', border: 'none', cursor: 'pointer',
                borderRadius: 12, padding: '14px', fontSize: 15, fontWeight: 600,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
              }}>
              <Plus size={18} /> Write New Prescription
            </button>
            <button onClick={() => navigate('/doctor/patients')}
              style={{
                backgroundColor: '#FFFFFF', color: '#1C2B3A', border: '1.5px solid #E5E7EB',
                cursor: 'pointer', borderRadius: 12, padding: '14px', fontSize: 15, fontWeight: 600,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
              }}>
              <Users size={18} /> View All Patients
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .stat-grid { grid-template-columns: 1fr !important; }
          .quick-actions-grid { grid-template-columns: 1fr !important; }
          .content-padding { padding: 16px !important; }
        }
      `}</style>
    </div>
  )
}