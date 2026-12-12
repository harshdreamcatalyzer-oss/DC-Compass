import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getSchools, saveSchools } from '../store'
import { CURRICULA, DOMAINS, FORMATS, SESSIONS, LANGS, RATING_LABELS } from '../data/meta'

const blank = () => ({ id: 's' + Date.now().toString(36), name: '', campus: '', locality: '', curriculum: 'CUR-CBSE', instruction: '', pedagogy: '', ratio: '', formats: ['Day school'], commLanguages: ['English'], sessions: ['2027–28'], minAge: 6, cutoffMonth: 7, cutoffDay: 31, ageVerified: false, safetyVerified: false, recognised: false, inclusion: false, transportAvail: false, partner: false, demo: false, tuition: 0, otherFees: 0, transport: 0, feeYear: '2026–27', lastVerified: new Date().toISOString().slice(0, 10), ratings: {}, sources: {}, notes: '' })

export default function AdminSchoolEdit() {
  const { id } = useParams(), nav = useNavigate()
  const all = getSchools()
  const [s, setS] = useState(() => all.find(x => x.id === id) || blank())
  const [msg, setMsg] = useState('')
  const set = (k, v) => setS(p => ({ ...p, [k]: v }))
  const num = k => e => set(k, e.target.value === '' ? '' : +e.target.value)
  const toggle = (k, v) => set(k, s[k].includes(v) ? s[k].filter(x => x !== v) : [...s[k], v])
  const rate = (k, v) => setS(p => ({ ...p, ratings: { ...p.ratings, [k]: v === '' ? null : +v } }))
  const src = (k, v) => setS(p => ({ ...p, sources: { ...(p.sources || {}), [k]: v } }))

  function save() {
    if (!s.name.trim()) return setMsg('Please enter the school name.')
    const exists = all.some(x => x.id === s.id)
    saveSchools(exists ? all.map(x => (x.id === s.id ? s : x)) : [...all, s])
    setMsg('Saved'); setTimeout(() => nav('/admin'), 500)
  }
  const T = (label, k, extra = {}) => <div className="field"><label className="f">{label}</label><input type="text" value={s[k] ?? ''} onChange={e => set(k, e.target.value)} {...extra} /></div>
  const N = (label, k) => <div className="field"><label className="f">{label}</label><input type="number" min="0" value={s[k] ?? ''} onChange={num(k)} /></div>
  const C = (label, k) => <label className="chk"><input type="checkbox" checked={!!s[k]} onChange={e => set(k, e.target.checked)} />{label}</label>

  return (
    <div className="wrap narrow" style={{ padding: '36px 20px', maxWidth: 820 }}>
      <Link to="/admin" className="small">← All schools</Link>
      <h1 style={{ fontSize: '2rem', margin: '10px 0 22px' }}>{s.name || 'New school'}</h1>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Basics</h3>
        <div className="formgrid">{T('School name', 'name')}{T('Campus', 'campus')}{T('Locality', 'locality')}</div>
        <div className="formgrid">
          <div className="field"><label className="f">Curriculum</label><select value={s.curriculum} onChange={e => set('curriculum', e.target.value)}>{CURRICULA.map(c => <option key={c.id} value={c.id}>{c.name} ({c.kind})</option>)}</select></div>
          {T('Language of instruction', 'instruction')}{T('Student : teacher ratio', 'ratio', { placeholder: 'e.g. 1:24' })}
        </div>
        <div className="field"><label className="f">Teaching approach (as documented)</label><textarea rows={2} value={s.pedagogy} onChange={e => set('pedagogy', e.target.value)} /></div>
        <div className="field"><label className="f">School formats offered</label><div className="chips">{FORMATS.map(f => <label key={f}><input type="checkbox" checked={s.formats.includes(f)} onChange={() => toggle('formats', f)} /><span>{f}</span></label>)}</div></div>
        <div className="field"><label className="f">Can talk to parents in</label><div className="chips">{LANGS.map(f => <label key={f}><input type="checkbox" checked={s.commLanguages.includes(f)} onChange={() => toggle('commLanguages', f)} /><span>{f}</span></label>)}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Fees (₹ per year)</h3>
        <div className="formgrid">{N('Tuition', 'tuition')}{N('Other compulsory charges', 'otherFees')}{N('Transport (optional extra)', 'transport')}{T('Fee academic year', 'feeYear')}</div>
        <p className="small muted" style={{ margin: 0 }}>All-in cost used for budget matching = tuition + compulsory charges.</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Admission & age rule</h3>
        <div className="field"><label className="f">Sessions open for admission</label><div className="chips">{SESSIONS.slice(0, 3).map(f => <label key={f}><input type="checkbox" checked={s.sessions.includes(f)} onChange={() => toggle('sessions', f)} /><span>{f}</span></label>)}</div></div>
        <div className="formgrid">{N('Minimum age (years) for Class 1', 'minAge')}{N('Cut-off month (1–12)', 'cutoffMonth')}{N('Cut-off day', 'cutoffDay')}</div>
        {C('Age rule confirmed with the school', 'ageVerified')}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Safety, support & listing</h3>
        {C('Statutory recognition verified', 'recognised')}{C('Safety / safeguarding verified', 'safetyVerified')}{C('Verified learning-support / accessibility', 'inclusion')}{C('School transport available', 'transportAvail')}{C('Partner school (shown with a badge, never boosted)', 'partner')}
        <p className="small muted" style={{ margin: '6px 0 0' }}>Schools without verified safety and recognition are never shown to parents.</p>
        <div className="formgrid" style={{ marginTop: 12 }}>{T('Last verified (date)', 'lastVerified', { type: 'date' })}</div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3>Evidence ratings</h3>
        <p className="muted small">Rate how strongly each area is <b>documented at this campus</b>, not how “good” it is. Leave as “Not assessed” until you have a source. Blank is never treated as zero.</p>
        {DOMAINS.map(d => { const v = s.ratings[d.key]; return (
          <div className="rate" key={d.key}>
            <div><b style={{ fontSize: '.95rem' }}>{d.label}</b>{v != null && !(s.sources || {})[d.key] && <div className="small" style={{ color: '#8a5a00' }}>Add a source so this rating can be checked.</div>}</div>
            <div style={{ display: 'grid', gap: 8 }}>
              <select value={v ?? ''} onChange={e => rate(d.key, e.target.value)}>
                <option value="">Not assessed</option>
                {Object.entries(RATING_LABELS).map(([k, l]) => <option key={k} value={k}>{k} · {l}</option>)}
              </select>
              <input type="text" placeholder="Source: URL or document, page" value={(s.sources || {})[d.key] || ''} onChange={e => src(d.key, e.target.value)} />
            </div>
          </div>) })}
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button className="btn" onClick={save}>Save school</button>
        <Link to="/admin" className="btn ghost">Cancel</Link>
        {msg && <span className={msg === 'Saved' ? 'pill g' : 'err'} style={{ margin: 0 }}>{msg}</span>}
      </div>
    </div>
  )
}
