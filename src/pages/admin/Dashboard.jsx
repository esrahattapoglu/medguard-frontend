import { useEffect, useMemo, useState } from 'react'
import {
  Pill, Users, Stethoscope, Search, Plus, Pencil, Trash2, X, AlertTriangle,
} from 'lucide-react'
import Navbar from '../../components/Navbar'
import { getAllDrugs, createDrug, updateDrug, deleteDrug } from '../../api/drugApi'
import { getAllPatients } from '../../api/patientApi'
import { getAllDoctors } from '../../api/doctorApi'
import { getAllActiveIngredients } from '../../api/activeIngredientApi'
import { getPendingDoctors, approveUser, rejectUser } from '../../api/adminApi'

/* ---------- Design tokens ---------- */
const C = {
  bg: '#FAF8F5',
  green: '#2D6A4F',
  greenHover: '#245a42',
  navy: '#1C2B3A',
  body: '#4B5563',
  subtle: '#9CA3AF',
  card: '#FFFFFF',
  border: '#E5E7EB',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  blue: '#2563EB',
  blueBg: '#EFF6FF',
  purple: '#7C3AED',
  purpleBg: '#F5F3FF',
}
const SHADOW = '0 1px 4px rgba(0,0,0,0.04)'

/* ---------- Kategori renkleri (isimden otomatik, sabit palet) ---------- */
const PALETTE = [
  { fg: C.danger, bg: C.dangerBg },
  { fg: C.blue, bg: C.blueBg },
  { fg: C.green, bg: '#ECFDF3' },
  { fg: C.purple, bg: C.purpleBg },
  { fg: '#B45309', bg: '#FFFBEB' },
  { fg: '#0E7490', bg: '#ECFEFF' },
  { fg: '#BE185D', bg: '#FDF2F8' },
  { fg: '#4338CA', bg: '#EEF2FF' },
]

function categoryColor(category) {
  if (!category) return { fg: C.body, bg: '#F3F4F6' }
  let hash = 0
  for (let i = 0; i < category.length; i++) hash = category.charCodeAt(i) + ((hash << 5) - hash)
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

const emptyForm = () => ({
  name: '',
  brand_name: '',
  category: '',
  active_ingredient_id: '',
  description: '',
  storage_condition: 'Room temperature',
})

/* ---------- Küçük yapı taşları ---------- */

function CategoryBadge({ category }) {
  const c = categoryColor(category)
  return (
    <span style={{
      display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: 12,
      fontWeight: 600, color: c.fg, background: c.bg, whiteSpace: 'nowrap',
    }}>
      {category}
    </span>
  )
}

function IconSquare({ icon, fg, bg }) {
  return (
    <div style={{
      width: 44, height: 44, borderRadius: 12, background: bg, color: fg,
      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    }}>
      {icon}
    </div>
  )
}

function StatCard({ icon, fg, bg, value, label }) {
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24,
      boxShadow: SHADOW, display: 'flex', flexDirection: 'column', gap: 16,
    }}>
      <IconSquare icon={icon} fg={fg} bg={bg} />
      <div>
        <div style={{ fontSize: 32, fontWeight: 800, color: C.navy, lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 14, color: C.body, marginTop: 4 }}>{label}</div>
      </div>
    </div>
  )
}

function IconButton({ onClick, label, children, danger }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      style={{
        width: 34, height: 34, borderRadius: 8, border: `1px solid ${C.border}`,
        background: C.card, color: danger ? C.danger : C.body,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

/* ---------- Butonlar ---------- */

function GreenButton({ children, onClick, disabled, leftIcon }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10,
        border: 'none', background: disabled ? '#A7C3B4' : C.green, color: '#fff',
        fontSize: 14, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap',
      }}
    >
      {leftIcon}
      {children}
    </button>
  )
}

function OutlineButton({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '10px 16px', borderRadius: 10, border: `1px solid ${C.border}`,
        background: C.card, color: C.body, fontSize: 14, fontWeight: 600, cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

function DangerButton({ children, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '10px 16px', borderRadius: 10, border: 'none',
        background: disabled ? '#F3A6A6' : C.danger, color: '#fff', fontSize: 14, fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {children}
    </button>
  )
}

function fieldStyle() {
  return {
    width: '100%', padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`,
    fontSize: 14, color: C.navy, background: C.card, outline: 'none', boxSizing: 'border-box',
  }
}

/* ---------- Modallar ---------- */

function ModalShell({ children, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(28,43,58,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 50,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.card, borderRadius: 16, boxShadow: '0 20px 50px rgba(0,0,0,0.18)',
          width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto',
        }}
      >
        {children}
      </div>
    </div>
  )
}

function DrugModal({ mode, initial, activeIngredients, categories, onClose, onSave, saving, error }) {
  const [form, setForm] = useState(initial)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const canSave = form.name.trim().length > 0 && form.active_ingredient_id

  const labelStyle = { fontSize: 13, fontWeight: 600, color: C.navy, marginBottom: 6, display: 'block' }

  return (
    <ModalShell onClose={onClose}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '20px 24px', borderBottom: `1px solid ${C.border}`,
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy }}>
          {mode === 'add' ? 'Add New Drug' : 'Edit Drug'}
        </h2>
        <IconButton onClick={onClose} label="Close">
          <X size={18} />
        </IconButton>
      </div>

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && (
          <div style={{
            padding: '10px 14px', borderRadius: 10, background: C.dangerBg,
            border: '1px solid #F6D5D5', color: C.danger, fontSize: 13,
          }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 180px' }}>
            <label style={labelStyle}>Name</label>
            <input style={fieldStyle()} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Warfarin" />
          </div>
          <div style={{ flex: '1 1 180px' }}>
            <label style={labelStyle}>Brand Name</label>
            <input style={fieldStyle()} value={form.brand_name} onChange={(e) => set('brand_name', e.target.value)} placeholder="e.g. Coumadin" />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 180px' }}>
            <label style={labelStyle}>Category</label>
            <input
              style={fieldStyle()}
              list="category-options"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
              placeholder="e.g. Anticoagulant"
            />
            <datalist id="category-options">
              {categories.map((cat) => <option key={cat} value={cat} />)}
            </datalist>
          </div>
          <div style={{ flex: '1 1 180px' }}>
            <label style={labelStyle}>Active Ingredient</label>
            <select
              style={{ ...fieldStyle(), cursor: 'pointer' }}
              value={form.active_ingredient_id}
              onChange={(e) => set('active_ingredient_id', e.target.value)}
            >
              <option value="">Select an ingredient...</option>
              {activeIngredients.map((ai) => (
                <option key={ai.id} value={ai.id}>{ai.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label style={labelStyle}>Description</label>
          <textarea
            style={{ ...fieldStyle(), minHeight: 84, resize: 'vertical' }}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Brief clinical description of the drug."
          />
        </div>

        <div>
          <label style={labelStyle}>Storage Condition</label>
          <input style={fieldStyle()} value={form.storage_condition} onChange={(e) => set('storage_condition', e.target.value)} placeholder="e.g. Room temperature" />
        </div>
      </div>

      <div style={{
        display: 'flex', justifyContent: 'flex-end', gap: 12,
        padding: '16px 24px', borderTop: `1px solid ${C.border}`,
      }}>
        <OutlineButton onClick={onClose}>Cancel</OutlineButton>
        <GreenButton disabled={!canSave || saving} onClick={() => onSave(form)}>
          {saving ? 'Saving...' : mode === 'add' ? 'Add Drug' : 'Save Drug'}
        </GreenButton>
      </div>
    </ModalShell>
  )
}

function DeleteModal({ drugName, onClose, onConfirm, deleting, error }) {
  return (
    <ModalShell onClose={onClose}>
      <div style={{ padding: 24 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <IconSquare icon={<AlertTriangle size={22} />} fg={C.danger} bg={C.dangerBg} />
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy, marginBottom: 6 }}>Delete this drug?</h2>
            <p style={{ fontSize: 14, color: C.body, lineHeight: 1.5 }}>
              You're about to permanently remove <strong style={{ color: C.navy }}>{drugName}</strong> from the catalog. This action cannot be undone.
            </p>
            {error && (
              <p style={{ marginTop: 12, fontSize: 13, color: C.danger, lineHeight: 1.5 }}>{error}</p>
            )}
          </div>
        </div>
      </div>
      <div style={{
        display: 'flex', justifyContent: 'flex-end', gap: 12,
        padding: '16px 24px', borderTop: `1px solid ${C.border}`,
      }}>
        <OutlineButton onClick={onClose}>Cancel</OutlineButton>
        <DangerButton onClick={onConfirm} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete'}</DangerButton>
      </div>
    </ModalShell>
  )
}

/* ---------- Tablo parçaları ---------- */

function DrugRow({ drug, onEdit, onDelete }) {
  return (
    <tr style={{ borderBottom: `1px solid ${C.border}` }}>
      <td style={{ padding: '16px 20px', verticalAlign: 'top' }}>
        <div style={{ fontWeight: 600, color: C.navy }}>{drug.name}</div>
        <div style={{ fontSize: 13, color: C.subtle, marginTop: 2 }}>{drug.brand_name}</div>
      </td>
      <td style={{ padding: '16px 20px', verticalAlign: 'top' }}>
        <CategoryBadge category={drug.category} />
      </td>
      <td style={{ padding: '16px 20px', verticalAlign: 'top', fontSize: 14, color: C.body }}>
        {drug.active_ingredient?.name || '-'}
      </td>
      <td style={{ padding: '16px 20px', verticalAlign: 'top', fontSize: 13, color: C.subtle }}>{drug.storage_condition}</td>
      <td style={{ padding: '16px 20px', verticalAlign: 'top' }}>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <IconButton onClick={onEdit} label="Edit drug">
            <Pencil size={16} />
          </IconButton>
          <IconButton onClick={onDelete} label="Delete drug" danger>
            <Trash2 size={16} />
          </IconButton>
        </div>
      </td>
    </tr>
  )
}

function DrugCardMobile({ drug, onEdit, onDelete }) {
  return (
    <div style={{
      border: `1px solid ${C.border}`, borderRadius: 12, padding: 16,
      display: 'flex', flexDirection: 'column', gap: 12,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 600, color: C.navy }}>{drug.name}</div>
          <div style={{ fontSize: 13, color: C.subtle, marginTop: 2 }}>{drug.brand_name}</div>
        </div>
        <CategoryBadge category={drug.category} />
      </div>
      <div style={{ fontSize: 14, color: C.body }}>
        <span style={{ color: C.subtle }}>Ingredient: </span>
        {drug.active_ingredient?.name || '-'}
      </div>
      <div style={{ fontSize: 13, color: C.subtle }}>{drug.storage_condition}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <IconButton onClick={onEdit} label="Edit drug">
          <Pencil size={16} />
        </IconButton>
        <IconButton onClick={onDelete} label="Delete drug" danger>
          <Trash2 size={16} />
        </IconButton>
      </div>
    </div>
  )
}

/* ---------- Skeleton ---------- */

function SkeletonBlock({ w, h }) {
  return <div style={{ width: w, height: h, borderRadius: 6, background: '#EEF0F2', animation: 'medguard-pulse 1.2s ease-in-out infinite' }} />
}

function SkeletonRows() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 20, padding: '18px 20px', borderBottom: `1px solid ${C.border}`,
        }}>
          <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <SkeletonBlock w="60%" h={14} />
            <SkeletonBlock w="40%" h={11} />
          </div>
          <div style={{ flex: 1 }}><SkeletonBlock w={90} h={22} /></div>
          <div style={{ flex: 1.5 }}><SkeletonBlock w="80%" h={14} /></div>
          <div style={{ flex: 1 }}><SkeletonBlock w="60%" h={12} /></div>
          <div style={{ display: 'flex', gap: 8 }}>
            <SkeletonBlock w={34} h={34} />
            <SkeletonBlock w={34} h={34} />
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- Ana sayfa ---------- */

/* ---------- YENİ: Onay bekleyen doktorlar ---------- */

function PendingDoctorsSection({ doctors, actingId, confirmRejectId, error, onApprove, onReject, onCancelReject }) {
  return (
    <section style={{
      background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, boxShadow: SHADOW, overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '20px 24px', borderBottom: `1px solid ${C.border}`,
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy }}>Pending doctor approvals</h2>
        <span style={{
          fontSize: 12, fontWeight: 700, color: '#B45309', background: '#FFFBEB',
          padding: '3px 10px', borderRadius: 999,
        }}>
          {doctors.length}
        </span>
      </div>

      {error && (
        <div style={{
          margin: '16px 24px 0', padding: '10px 14px', borderRadius: 10, background: C.dangerBg,
          border: '1px solid #F6D5D5', color: C.danger, fontSize: 13,
        }}>
          {error}
        </div>
      )}

      <div>
        {doctors.map((d) => {
          const busy = actingId === d.user_id
          const confirming = confirmRejectId === d.user_id
          return (
            <div key={d.user_id} className="mg-pending-row" style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
              padding: '16px 24px', borderBottom: `1px solid ${C.border}`, flexWrap: 'wrap',
            }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: C.navy }}>Dr. {d.first_name} {d.last_name}</div>
                <div style={{ fontSize: 13, color: C.subtle, marginTop: 2 }}>
                  {d.email}{d.specialization ? ` · ${d.specialization}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {confirming ? (
                  <>
                    <OutlineButton onClick={onCancelReject}>Cancel</OutlineButton>
                    <DangerButton onClick={() => onReject(d.user_id)} disabled={busy}>
                      {busy ? 'Rejecting...' : 'Confirm reject'}
                    </DangerButton>
                  </>
                ) : (
                  <>
                    <OutlineButton onClick={() => onReject(d.user_id)}>Reject</OutlineButton>
                    <GreenButton onClick={() => onApprove(d.user_id)} disabled={busy}>
                      {busy ? 'Approving...' : 'Approve'}
                    </GreenButton>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default function AdminDashboard() {
  const [drugs, setDrugs] = useState([])
  const [activeIngredients, setActiveIngredients] = useState([])
  const [patientCount, setPatientCount] = useState(0)
  const [doctorCount, setDoctorCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [modalError, setModalError] = useState(null)
  // YENİ: onay bekleyen doktorlar
  const [pendingDoctors, setPendingDoctors] = useState([])
  const [actingId, setActingId] = useState(null)
  const [confirmRejectId, setConfirmRejectId] = useState(null)
  const [pendingError, setPendingError] = useState(null)

  // YENİ: onay bekleyen doktorları ayrı yükle (ilaç kataloğunun yüklenmesini etkilemesin)
  useEffect(() => {
    getPendingDoctors()
      .then((res) => setPendingDoctors(res.data))
      .catch((err) => console.error(err))
  }, [])

  // YENİ: onayla
  const handleApprove = (userId) => {
    setActingId(userId)
    setPendingError(null)
    approveUser(userId)
      .then(() => {
        setPendingDoctors((prev) => prev.filter((d) => d.user_id !== userId))
      })
      .catch((err) => {
        console.error(err)
        setPendingError("Couldn't approve this account. Refresh the page and try again.")
      })
      .finally(() => setActingId(null))
  }

  // YENİ: reddet (ilk tıklamada onay ister, ikinci tıklamada reddeder)
  const handleReject = (userId) => {
    if (confirmRejectId !== userId) {
      setConfirmRejectId(userId)
      return
    }
    setActingId(userId)
    setPendingError(null)
    rejectUser(userId)
      .then(() => {
        setPendingDoctors((prev) => prev.filter((d) => d.user_id !== userId))
        setConfirmRejectId(null)
      })
      .catch((err) => {
        console.error(err)
        setPendingError("Couldn't reject this account. Refresh the page and try again.")
      })
      .finally(() => setActingId(null))
  }

  useEffect(() => {
    Promise.all([
      getAllDrugs(),
      getAllActiveIngredients(),
      getAllPatients(),
      getAllDoctors(),
    ])
      .then(([drugsRes, ingredientsRes, patientsRes, doctorsRes]) => {
        setDrugs(drugsRes.data)
        setActiveIngredients(ingredientsRes.data)
        setPatientCount(patientsRes.data.length)
        setDoctorCount(doctorsRes.data.length)
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  const categories = useMemo(() => {
    const set = new Set(drugs.map((d) => d.category).filter(Boolean))
    return Array.from(set)
  }, [drugs])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return drugs
    return drugs.filter((d) =>
      (d.name || '').toLowerCase().includes(q) ||
      (d.brand_name || '').toLowerCase().includes(q) ||
      (d.category || '').toLowerCase().includes(q)
    )
  }, [drugs, query])

  const handleSave = (form) => {
    setSaving(true)
    setModalError(null)
    const payload = {
      name: form.name,
      brand_name: form.brand_name,
      category: form.category,
      description: form.description,
      storage_condition: form.storage_condition,
      active_ingredient_id: Number(form.active_ingredient_id),
    }

    const request = modal?.type === 'add'
      ? createDrug(payload)
      : updateDrug(modal.drug.id, payload)

    request
      .then((res) => {
        if (modal?.type === 'add') {
          setDrugs((prev) => [res.data, ...prev])
        } else {
          setDrugs((prev) => prev.map((d) => (d.id === modal.drug.id ? res.data : d)))
        }
        setModal(null)
      })
      .catch((err) => {
        console.error(err)
        setModalError("Couldn't save the drug. Check the fields and try again.")
      })
      .finally(() => setSaving(false))
  }

  const handleDelete = () => {
    if (modal?.type !== 'delete') return
    setDeleting(true)
    setModalError(null)
    deleteDrug(modal.drug.id)
      .then(() => {
        setDrugs((prev) => prev.filter((d) => d.id !== modal.drug.id))
        setModal(null)
      })
      .catch((err) => {
        console.error(err)
        setModalError("Couldn't delete this drug. It is probably used in existing prescriptions.")
      })
      .finally(() => setDeleting(false))
  }

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: 'Inter, sans-serif' }}>
      <Navbar />

      <main className="mg-main" style={{
        maxWidth: 1200, margin: '0 auto', padding: 32, display: 'flex', flexDirection: 'column', gap: 28,
      }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: C.navy }}>Admin Dashboard</h1>
          <p style={{ fontSize: 15, color: C.body, marginTop: 6 }}>
            Manage the drug catalog and monitor system activity.
          </p>
        </div>

        <div className="mg-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          <StatCard icon={<Pill size={22} />} fg={C.blue} bg={C.blueBg} value={loading ? '...' : String(drugs.length)} label="Total Drugs" />
          <StatCard icon={<Users size={22} />} fg={C.green} bg="#ECFDF3" value={loading ? '...' : String(patientCount)} label="Total Patients" />
          <StatCard icon={<Stethoscope size={22} />} fg={C.purple} bg={C.purpleBg} value={loading ? '...' : String(doctorCount)} label="Total Doctors" />
        </div>

        {/* YENİ: sadece onay bekleyen doktor varsa görünür */}
        {pendingDoctors.length > 0 && (
          <PendingDoctorsSection
            doctors={pendingDoctors}
            actingId={actingId}
            confirmRejectId={confirmRejectId}
            error={pendingError}
            onApprove={handleApprove}
            onReject={handleReject}
            onCancelReject={() => setConfirmRejectId(null)}
          />
        )}

        <section style={{
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, boxShadow: SHADOW, overflow: 'hidden',
        }}>
          <div className="mg-catalog-head" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
            padding: '20px 24px', borderBottom: `1px solid ${C.border}`, flexWrap: 'wrap',
          }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy }}>Drug Catalog</h2>
            <div className="mg-controls" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div className="mg-search" style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: C.subtle }} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name or category..."
                  style={{ ...fieldStyle(), paddingLeft: 36, width: 260 }}
                />
              </div>
              <GreenButton onClick={() => { setModalError(null); setModal({ type: 'add' }) }} leftIcon={<Plus size={18} />}>
                Add Drug
              </GreenButton>
            </div>
          </div>

          {loading ? (
            <SkeletonRows />
          ) : filtered.length === 0 ? (
            <div style={{
              padding: '64px 24px', display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 12, textAlign: 'center',
            }}>
              <IconSquare icon={<Pill size={22} />} fg={C.subtle} bg="#F3F4F6" />
              <div style={{ fontSize: 16, fontWeight: 600, color: C.navy }}>No drugs found</div>
              <div style={{ fontSize: 14, color: C.body }}>
                Try a different search term or add a new drug to the catalog.
              </div>
            </div>
          ) : (
            <>
              <div className="mg-table-wrap">
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#FBFBFA', borderBottom: `1px solid ${C.border}` }}>
                      {['Name', 'Category', 'Active Ingredient', 'Storage', ''].map((h, i) => (
                        <th key={i} style={{
                          textAlign: i === 4 ? 'right' : 'left', padding: '12px 20px', fontSize: 12,
                          fontWeight: 600, color: C.subtle, textTransform: 'uppercase', letterSpacing: 0.4,
                        }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((drug) => (
                      <DrugRow
                        key={drug.id}
                        drug={drug}
                        onEdit={() => { setModalError(null); setModal({ type: 'edit', drug }) }}
                        onDelete={() => { setModalError(null); setModal({ type: 'delete', drug }) }}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mg-cards" style={{ display: 'none', flexDirection: 'column', gap: 12, padding: 16 }}>
                {filtered.map((drug) => (
                  <DrugCardMobile
                    key={drug.id}
                    drug={drug}
                    onEdit={() => { setModalError(null); setModal({ type: 'edit', drug }) }}
                    onDelete={() => { setModalError(null); setModal({ type: 'delete', drug }) }}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {modal?.type === 'add' && (
        <DrugModal
          mode="add"
          initial={emptyForm()}
          activeIngredients={activeIngredients}
          categories={categories}
          onClose={() => setModal(null)}
          onSave={handleSave}
          saving={saving}
          error={modalError}
        />
      )}
      {modal?.type === 'edit' && (
        <DrugModal
          mode="edit"
          initial={{
            name: modal.drug.name || '',
            brand_name: modal.drug.brand_name || '',
            category: modal.drug.category || '',
            active_ingredient_id: modal.drug.active_ingredient?.id || '',
            description: modal.drug.description || '',
            storage_condition: modal.drug.storage_condition || '',
          }}
          activeIngredients={activeIngredients}
          categories={categories}
          onClose={() => setModal(null)}
          onSave={handleSave}
          saving={saving}
          error={modalError}
        />
      )}
      {modal?.type === 'delete' && (
        <DeleteModal
          drugName={modal.drug.name}
          onClose={() => setModal(null)}
          onConfirm={handleDelete}
          deleting={deleting}
          error={modalError}
        />
      )}

      <style>{`
        @keyframes medguard-pulse { 0% { opacity: 1; } 50% { opacity: 0.45; } 100% { opacity: 1; } }
        @media (max-width: 860px) {
          .mg-main { padding: 20px !important; }
          .mg-stats { grid-template-columns: 1fr !important; }
          .mg-catalog-head { align-items: flex-start !important; }
          .mg-controls { width: 100%; }
          .mg-search { flex: 1; }
          .mg-search input { width: 100% !important; }
          .mg-table-wrap { display: none !important; }
          .mg-cards { display: flex !important; }
        }
      `}</style>
    </div>
  )
}