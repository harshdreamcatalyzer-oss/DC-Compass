import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getSchools, saveSchools, resetSchools } from '../store'
import { curName, DOMAINS } from '../data/meta'
import { allIn } from '../logic'

export default function AdminSchools() {
  const nav = useNavigate()
  const [schools, setSchools] = useState(getSchools())
  const [q, setQ] = useState('')
  const list = schools.filter(s => (s.name + s.locality + curName(s.curriculum)).toLowerCase().includes(q.toLowerCase()))
  const del = id => { if (!confirm('Delete this school?')) return; const n = schools.filter(s => s.id !== id); saveSchools(n); setSchools(n) }
  const reset = () => { if (!confirm('Restore the original sample schools? Your edits will be lost.')) return; resetSchools(); setSchools(getSchools()) }
  return (
    <div className="wrap" style={{ padding: '40px 20px' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 22 }}>
        <div style={{ flex: 1 }}><h1 style={{ fontSize: '2rem', margin: 0 }}>Schools</h1><p className="muted small" style={{ margin: 0 }}>{schools.length} campuses · changes appear instantly in parents’ reports on this browser</p></div>
        <input type="text" placeholder="Search schools…" value={q} onChange={e => setQ(e.target.value)} style={{ width: 220 }} />
        <Link to="/admin/discovery" className="btn ghost">Discover sources</Link>
        <Link to="/admin/schools/new" className="btn">+ Add school</Link>
      </div>
      <div className="card tablewrap" style={{ padding: 8 }}>
        <table className="t">
          <thead><tr><th>School</th><th>Curriculum</th><th>Annual cost</th><th>Evidence rated</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list.map(s => { const n = DOMAINS.filter(d => s.ratings[d.key] != null).length; return (
              <tr key={s.id}>
                <td><b>{s.name}</b><div className="muted small">{s.campus === s.locality || !s.locality ? s.campus : `${s.campus} · ${s.locality}`}</div></td>
                <td>{curName(s.curriculum)}</td>
                <td>₹{allIn(s).toLocaleString('en-IN')}</td>
                <td><span className={'pill ' + (n === 6 ? 'g' : n === 0 ? 'n' : '')}>{n} of 6</span></td>
                <td><div className="badge-row" style={{ margin: 0 }}>{!s.safetyVerified && <span className="pill r">Safety not verified</span>}{s.partner && <span className="pill">Partner</span>}{s.demo && <span className="pill n">Sample</span>}</div></td>
                <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}><button className="btn ghost sm" onClick={() => nav('/admin/schools/' + s.id)}>Edit / rate</button> <button className="link small" onClick={() => del(s.id)}>Delete</button></td>
              </tr>) })}
            {!list.length && <tr><td colSpan="6" className="muted center" style={{ padding: 32 }}>No schools found.</td></tr>}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 18 }}><button className="link small" onClick={reset}>Restore original sample schools</button></p>
    </div>
  )
}
