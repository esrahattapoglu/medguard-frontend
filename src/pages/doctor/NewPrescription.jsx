import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Plus, AlertTriangle, CheckCircle,
  Loader2, Search, ChevronDown, Pill, Trash2, X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getAllPatients } from '../../api/patientApi'
import { searchDrugs } from '../../api/drugApi'
import { checkInteractions, createPrescription } from '../../api/prescriptionApi'
import Navbar from '../../components/Navbar'

const T = {
  bg: '#FAF8F5',
  green: '#2D6A4F',
  greenHover: '#245a42',
  navy: '#1C2B3A',
  body: '#4B5563',
  subtle: '#9CA3AF',
  card: '#FFFFFF',
  border: '#E5E7EB',
  majorText: '#DC2626',
  majorBg: '#FEF2F2',
  moderateText: '#D97706',
  moderateBg: '#FFF7ED',
  success: '#16A34A',
  successBg: '#F0FDF4',
  radiusSm: 12,
  radiusLg: 16,
  shadow: '0 1px 4px rgba(0,0,0,0.04)',
}

function initials(name) {
  if (!name) return '?'
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
}

function fmtDob(dob) {
  if (!dob) return '-'
  return new Date(dob).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function patientFullName(p) {
  return `${p.first_name} ${p.last_name}`
}

/* ---------- Küçük ortak parçalar ---------- */

function Card({ children, style }) {
  return (
    <section
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: T.radiusLg,
        boxShadow: T.shadow,
        padding: 24,
        ...style,
      }}
    >
      {children}
    </section>
  )
}

function SectionHeader({ step, title, subtitle }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
      <div
        style={{
          width: 26, height: 26, borderRadius: 8, background: '#E7F1EC', color: T.green,
          fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center',
          justifyContent: 'center', flexShrink: 0,
        }}
      >
        {step}
      </div>
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: T.navy, lineHeight: 1.2, margin: 0 }}>{title}</h2>
        {subtitle && <p style={{ fontSize: 13, color: T.subtle, marginTop: 2 }}>{subtitle}</p>}
      </div>
    </div>
  )
}

function Badge({ children, color = T.body, bg = '#F3F4F6' }) {
  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', fontSize: 12, fontWeight: 600,
        color, background: bg, borderRadius: 999, padding: '3px 10px', whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}

function inputStyle() {
  return {
    width: '100%', padding: '10px 12px', borderRadius: T.radiusSm,
    border: `1px solid ${T.border}`, fontSize: 14, color: T.navy,
    background: '#fff', outline: 'none', boxSizing: 'border-box',
  }
}

function Avatar({ text, size = 36 }) {
  return (
    <div
      style={{
        width: size, height: size, borderRadius: '50%', background: '#E7F1EC', color: T.green,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size / 2.6, fontWeight: 700, flexShrink: 0,
      }}
    >
      {text}
    </div>
  )
}

/* ---------- Section 1: Hasta seç ---------- */

function PatientSelect({ patients, selected, onSelect }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const boxRef = useRef(null)

  useEffect(() => {
    function handler(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const results = patients.filter((p) =>
    patientFullName(p).toLowerCase().includes(query.toLowerCase())
  )

  return (
    <Card>
      <SectionHeader step={1} title="Select Patient" subtitle="Choose the patient for this prescription" />

      <div ref={boxRef} style={{ position: 'relative' }}>
        <button
          onClick={() => setOpen((o) => !o)}
          style={{
            ...inputStyle(), display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', cursor: 'pointer', textAlign: 'left',
          }}
        >
          <span style={{ color: selected ? T.navy : T.subtle }}>
            {selected ? patientFullName(selected) : 'Search patients by name...'}
          </span>
          <ChevronDown size={18} color={T.subtle} />
        </button>

        {open && (
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
            background: '#fff', border: `1px solid ${T.border}`, borderRadius: T.radiusSm,
            boxShadow: '0 8px 24px rgba(0,0,0,0.08)', zIndex: 20, overflow: 'hidden',
          }}>
            <div style={{ position: 'relative', padding: 8, borderBottom: `1px solid ${T.border}` }}>
              <Search size={16} color={T.subtle}
                style={{ position: 'absolute', left: 18, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a name..."
                style={{ ...inputStyle(), paddingLeft: 34 }}
              />
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              {results.length === 0 && (
                <div style={{ padding: 16, fontSize: 13, color: T.subtle }}>No patients found.</div>
              )}
              {results.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { onSelect(p); setOpen(false); setQuery('') }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 14px', border: 'none', background: 'transparent',
                    cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <Avatar text={initials(patientFullName(p))} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: T.navy }}>{patientFullName(p)}</div>
                    <div style={{ fontSize: 12, color: T.subtle }}>DOB {fmtDob(p.birth_date)}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {selected && (
        <div style={{
          marginTop: 16, display: 'flex', alignItems: 'flex-start', gap: 14, padding: 16,
          background: '#FBFAF8', border: `1px solid ${T.border}`, borderRadius: T.radiusSm,
        }}>
          <Avatar text={initials(patientFullName(selected))} size={44} />
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: T.navy }}>{patientFullName(selected)}</span>
            <div style={{ fontSize: 12.5, color: T.subtle, marginTop: 2 }}>DOB {fmtDob(selected.birth_date)}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {(selected.diseases || []).map((c) => (
                <Badge key={c} color={T.body} bg="#EEF2F6">{c}</Badge>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

/* ---------- Section 2: İlaç ekle ---------- */

function MedicationsSection({ meds, onAdd, onRemove }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [showResults, setShowResults] = useState(false)
  const [picked, setPicked] = useState(null)
  const [dosage, setDosage] = useState('')
  const [frequency, setFrequency] = useState('')
  const boxRef = useRef(null)
  const debounceRef = useRef(null)

  useEffect(() => {
    function handler(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setShowResults(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!query.trim()) {
      setResults([])
      return
    }
    debounceRef.current = setTimeout(() => {
      searchDrugs(query)
        .then((res) => setResults(res.data))
        .catch((err) => console.error(err))
    }, 300)
    return () => clearTimeout(debounceRef.current)
  }, [query])

  const addedIds = new Set(meds.map((m) => m.drug.id))
  const filteredResults = results.filter((d) => !addedIds.has(d.id))

  function resetForm() {
    setPicked(null)
    setDosage('')
    setFrequency('')
    setQuery('')
  }

  function handleAdd() {
    if (!picked) return
    onAdd({ drug: picked, dosage: dosage.trim() || '—', frequency: frequency.trim() || '—' })
    resetForm()
  }

  return (
    <Card>
      <SectionHeader step={2} title="Add Medications" subtitle="Search and add one drug at a time" />

      {!picked && (
        <div ref={boxRef} style={{ position: 'relative' }}>
          <Search size={18} color={T.subtle}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShowResults(true) }}
            onFocus={() => setShowResults(true)}
            placeholder="Search for a drug..."
            style={{ ...inputStyle(), paddingLeft: 38 }}
          />
          {showResults && query.length > 0 && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
              background: '#fff', border: `1px solid ${T.border}`, borderRadius: T.radiusSm,
              boxShadow: '0 8px 24px rgba(0,0,0,0.08)', zIndex: 20, overflow: 'hidden',
              maxHeight: 260, overflowY: 'auto',
            }}>
              {filteredResults.length === 0 && (
                <div style={{ padding: 16, fontSize: 13, color: T.subtle }}>No matching drugs.</div>
              )}
              {filteredResults.map((d) => (
                <button
                  key={d.id}
                  onClick={() => { setPicked(d); setShowResults(false) }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 14px', border: 'none', background: 'transparent',
                    cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, background: '#E7F1EC',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <Pill size={16} color={T.green} />
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: T.navy }}>{d.name}</div>
                    <div style={{ fontSize: 12, color: T.subtle }}>{d.category}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {picked && (
        <div style={{ padding: 16, background: '#FBFAF8', border: `1px solid ${T.border}`, borderRadius: T.radiusSm }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Pill size={18} color={T.green} />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: T.navy }}>{picked.name}</div>
                <div style={{ fontSize: 12, color: T.subtle }}>{picked.category}</div>
              </div>
            </div>
            <button onClick={resetForm}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: T.subtle, display: 'flex' }}>
              <X size={18} />
            </button>
          </div>

          <div className="mg-dose-row" style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <label className="mg-dose-field" style={{ flex: 1 }}>
              <span style={{ display: 'block', fontSize: 12, fontWeight: 600, color: T.body, marginBottom: 6 }}>Dosage</span>
              <input value={dosage} onChange={(e) => setDosage(e.target.value)} placeholder="e.g. 500mg" style={inputStyle()} />
            </label>
            <label className="mg-dose-field" style={{ flex: 1 }}>
              <span style={{ display: 'block', fontSize: 12, fontWeight: 600, color: T.body, marginBottom: 6 }}>Frequency</span>
              <input value={frequency} onChange={(e) => setFrequency(e.target.value)} placeholder="e.g. Twice daily" style={inputStyle()} />
            </label>
            <button onClick={handleAdd} className="mg-add-btn"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                background: T.green, color: '#fff', border: 'none', borderRadius: T.radiusSm,
                padding: '10px 16px', fontSize: 14, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
              <Plus size={16} strokeWidth={2.5} /> Add
            </button>
          </div>
        </div>
      )}

      {meds.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
          {meds.map((m) => (
            <div key={m.drug.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
              background: '#fff', border: `1px solid ${T.border}`, borderRadius: T.radiusSm,
            }}>
              <div style={{
                width: 34, height: 34, borderRadius: 8, background: '#E7F1EC',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <Pill size={16} color={T.green} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: T.navy }}>{m.drug.name}</div>
                <div style={{ fontSize: 12.5, color: T.subtle }}>{m.dosage} · {m.frequency}</div>
              </div>
              <button onClick={() => onRemove(m.drug.id)}
                style={{
                  width: 34, height: 34, borderRadius: 8, border: `1px solid ${T.border}`,
                  background: 'transparent', color: T.subtle, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

/* ---------- Section 3: Uyarılar ---------- */

function WarningsSection({ loading, interactions, overrideReason, onOverrideChange }) {
  const majors = interactions.filter((i) => i.severity === 'MAJOR')

  const sevStyle = (severity) =>
    severity === 'MAJOR'
      ? { text: T.majorText, bg: T.majorBg }
      : { text: T.moderateText, bg: T.moderateBg }

  return (
    <Card>
      <SectionHeader step={3} title="Interaction Warnings" subtitle="Checked live as medications are added" />

      {loading ? (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: 16, fontSize: 14, color: T.body,
          background: '#FBFAF8', border: `1px solid ${T.border}`, borderRadius: T.radiusSm,
        }}>
          <Loader2 size={18} color={T.green} className="mg-spin" />
          Checking interactions...
        </div>
      ) : interactions.length === 0 ? (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: 16,
          background: T.successBg, border: '1px solid #BBF7D0', borderRadius: T.radiusSm,
        }}>
          <CheckCircle size={22} color={T.success} />
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#15803D' }}>No interactions detected</div>
            <div style={{ fontSize: 13, color: '#4B8B63' }}>This combination appears safe based on current data.</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {majors.length > 0 && (
            <div style={{ padding: 16, background: T.majorBg, border: `1.5px solid ${T.majorText}`, borderRadius: T.radiusSm }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <AlertTriangle size={18} color={T.majorText} />
                <span style={{ fontSize: 14.5, fontWeight: 700, color: T.majorText }}>Override Required</span>
              </div>
              <p style={{ fontSize: 13, color: '#991B1B', marginBottom: 12, lineHeight: 1.5 }}>
                {majors.length} major interaction{majors.length > 1 ? 's' : ''} detected. A documented
                clinical justification is required before this prescription can be saved.
              </p>
              <label style={{ display: 'block' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#991B1B' }}>
                  Reason for prescribing despite major interaction <span style={{ color: T.majorText }}>*</span>
                </span>
                <textarea
                  value={overrideReason}
                  onChange={(e) => onOverrideChange(e.target.value)}
                  placeholder="Document the clinical rationale..."
                  rows={3}
                  style={{
                    width: '100%', marginTop: 6, padding: '10px 12px', borderRadius: T.radiusSm,
                    border: '1px solid #FCA5A5', fontSize: 14, color: T.navy, background: '#fff',
                    outline: 'none', resize: 'vertical', boxSizing: 'border-box',
                  }}
                />
              </label>
            </div>
          )}

          {interactions.map((i, idx) => {
            const sev = sevStyle(i.severity)
            return (
              <div key={idx} style={{
                padding: 16, background: sev.bg, borderRadius: T.radiusSm,
                borderLeft: `4px solid ${sev.text}`, border: `1px solid ${sev.text}33`, borderLeftWidth: 4,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <AlertTriangle size={20} color={sev.text} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: '#fff',
                        background: sev.text, borderRadius: 6, padding: '3px 8px',
                      }}>
                        {i.severity}
                      </span>
                      <span style={{ fontSize: 14.5, fontWeight: 700, color: T.navy }}>
                        {i.involved_drug} <span style={{ color: sev.text }}>↔</span> {i.interacting_with}
                      </span>
                    </div>
                    <p style={{ fontSize: 13.5, color: T.body, marginTop: 8, lineHeight: 1.5 }}>{i.description}</p>
                    <p style={{ fontSize: 12.5, color: T.subtle, marginTop: 6, lineHeight: 1.45 }}>
                      <strong style={{ color: T.body }}>Mechanism:</strong> {i.mechanism}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

/* ---------- Section 4: Notlar & Kaydet ---------- */

function SaveSection({ notes, onNotesChange, patientName, drugCount, warningCount, saveDisabled, disabledReason, onSave, onCancel, saving }) {
  return (
    <Card>
      <SectionHeader step={4} title="Additional Notes & Save" subtitle="Review and finalize the prescription" />

      <label style={{ display: 'block' }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: T.body }}>Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="General prescription notes, monitoring plan, follow-up..."
          rows={3}
          style={{
            width: '100%', marginTop: 6, padding: '10px 12px', borderRadius: T.radiusSm,
            border: `1px solid ${T.border}`, fontSize: 14, color: T.navy, background: '#fff',
            outline: 'none', resize: 'vertical', boxSizing: 'border-box',
          }}
        />
      </label>

      <div className="mg-summary" style={{
        display: 'flex', gap: 12, marginTop: 16, padding: 14,
        background: '#FBFAF8', border: `1px solid ${T.border}`, borderRadius: T.radiusSm,
      }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: T.subtle, textTransform: 'uppercase', letterSpacing: 0.4 }}>Patient</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: T.navy, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {patientName || '—'}
          </div>
        </div>
        <div style={{ width: 1, background: T.border, alignSelf: 'stretch' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: T.subtle, textTransform: 'uppercase', letterSpacing: 0.4 }}>Medications</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: T.navy, marginTop: 3 }}>{drugCount}</div>
        </div>
        <div style={{ width: 1, background: T.border, alignSelf: 'stretch' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: T.subtle, textTransform: 'uppercase', letterSpacing: 0.4 }}>Warnings</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: warningCount > 0 ? T.moderateText : T.success, marginTop: 3 }}>
            {warningCount}
          </div>
        </div>
      </div>

      <div className="mg-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
        <button onClick={onCancel} style={{
          padding: '11px 20px', borderRadius: T.radiusSm, border: `1px solid ${T.border}`,
          background: '#fff', color: T.body, fontSize: 14, fontWeight: 600, cursor: 'pointer',
        }}>
          Cancel
        </button>
        <button
          disabled={saveDisabled || saving}
          onClick={onSave}
          title={saveDisabled ? disabledReason : undefined}
          style={{
            padding: '11px 22px', borderRadius: T.radiusSm, border: 'none',
            background: saveDisabled || saving ? '#D1D5DB' : T.green,
            color: saveDisabled || saving ? '#6B7280' : '#fff',
            fontSize: 14, fontWeight: 600,
            cursor: saveDisabled || saving ? 'not-allowed' : 'pointer',
          }}>
          {saving ? 'Saving...' : 'Save Prescription'}
        </button>
      </div>

      {saveDisabled && disabledReason && (
        <p style={{ textAlign: 'right', fontSize: 12.5, color: T.majorText, marginTop: 8 }}>{disabledReason}</p>
      )}
    </Card>
  )
}

/* ---------- Ana sayfa ---------- */

export default function NewPrescription() {
  const { doctorId } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [patients, setPatients] = useState([])
  const [patient, setPatient] = useState(null)
  const [meds, setMeds] = useState([])
  const [interactions, setInteractions] = useState([])
  const [checking, setChecking] = useState(false)
  const [overrideReason, setOverrideReason] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const timer = useRef(null)

  // Hasta listesini çek
  useEffect(() => {
    getAllPatients()
      .then((res) => setPatients(res.data))
      .catch((err) => console.error(err))
  }, [])

  // My Patients'tan "Write Prescription" ile geldiyse hastayı otomatik seç
  useEffect(() => {
    const incomingId = location.state?.patientId
    if (incomingId && patients.length > 0) {
      const found = patients.find((p) => String(p.id) === String(incomingId))
      if (found) setPatient(found)
    }
  }, [location.state, patients])

  // İlaç listesi değiştikçe interaction check
  useEffect(() => {
    if (meds.length === 0) {
      setInteractions([])
      setChecking(false)
      return
    }
    setChecking(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const body = {
        items: meds.map((m) => ({
          drug_id: m.drug.id,
          dosage: m.dosage,
          frequency: m.frequency,
        })),
      }
      if (patient) body.patient_id = patient.id

      checkInteractions(body)
        .then((res) => setInteractions(res.data))
        .catch((err) => {
          console.error(err)
          setInteractions([])
        })
        .finally(() => setChecking(false))
    }, 500)
    return () => clearTimeout(timer.current)
  }, [meds, patient])

  const majorCount = interactions.filter((i) => i.severity === 'MAJOR').length
  const needsOverride = majorCount > 0 && overrideReason.trim().length === 0
  const saveDisabled = !patient || meds.length === 0 || checking || needsOverride

  let disabledReason
  if (needsOverride) disabledReason = 'An override reason is required for major interactions.'
  else if (!patient) disabledReason = 'Select a patient to continue.'
  else if (meds.length === 0) disabledReason = 'Add at least one medication.'

  const handleSave = () => {
    setSaving(true)
    setSaveError(null)
    const body = {
      patient_id: patient.id,
      doctor_id: doctorId,
      items: meds.map((m) => ({
        drug_id: m.drug.id,
        dosage: m.dosage,
        frequency: m.frequency,
        instructions: '',
      })),
      notes: notes.trim() || undefined,
      override_reason: majorCount > 0 ? overrideReason.trim() : undefined,
    }
    createPrescription(body)
      .then(() => {
        navigate('/doctor/dashboard')
      })
      .catch((err) => {
        console.error(err)
        setSaveError("Couldn't save the prescription. Try again.")
      })
      .finally(() => setSaving(false))
  }

  return (
    <div style={{ minHeight: '100vh', background: T.bg, fontFamily: 'Inter, sans-serif' }}>
      <style>{`
        @keyframes mg-spin { to { transform: rotate(360deg); } }
        .mg-spin { animation: mg-spin 0.8s linear infinite; }
        input:focus, textarea:focus { border-color: ${T.green} !important; box-shadow: 0 0 0 3px rgba(45,106,79,0.12); }

        @media (max-width: 767px) {
          .mg-dose-row { flex-direction: column !important; align-items: stretch !important; }
          .mg-dose-field { width: 100% !important; }
          .mg-summary { flex-wrap: wrap !important; }
          .mg-actions { flex-direction: column-reverse !important; }
          .mg-actions button { width: 100% !important; }
          .content-padding { padding: 16px !important; }
        }
      `}</style>

      <Navbar />

      <main className="content-padding" style={{ maxWidth: 900, margin: '0 auto', padding: '28px 24px 64px' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: T.navy, letterSpacing: -0.3, margin: 0 }}>
            New Prescription
          </h1>
          <p style={{ fontSize: 14, color: T.body, marginTop: 4 }}>
            Select a patient, add medications, and review interaction safety before saving.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <PatientSelect patients={patients} selected={patient} onSelect={setPatient} />

          <MedicationsSection
            meds={meds}
            onAdd={(m) => setMeds((prev) => [...prev, m])}
            onRemove={(id) => setMeds((prev) => prev.filter((m) => m.drug.id !== id))}
          />

          {meds.length > 0 && (
            <WarningsSection
              loading={checking}
              interactions={interactions}
              overrideReason={overrideReason}
              onOverrideChange={setOverrideReason}
            />
          )}

          <SaveSection
            notes={notes}
            onNotesChange={setNotes}
            patientName={patient ? patientFullName(patient) : ''}
            drugCount={meds.length}
            warningCount={checking ? 0 : interactions.length}
            saveDisabled={saveDisabled}
            disabledReason={disabledReason}
            onSave={handleSave}
            onCancel={() => navigate('/doctor/dashboard')}
            saving={saving}
          />

          {saveError && (
            <p style={{ textAlign: 'right', fontSize: 13, color: T.majorText }}>{saveError}</p>
          )}
        </div>
      </main>
    </div>
  )
}