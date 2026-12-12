import { Link } from 'react-router-dom'
export const Logo = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="#0f4c45" />
    <circle cx="16" cy="16" r="11.5" fill="none" stroke="#ffffff33" strokeWidth="1" />
    <path d="M16 5l4 11-4 11-4-11z" fill="#f2b134" />
    <path d="M16 27l-4-11h8z" fill="#fff" opacity=".85" />
    <circle cx="16" cy="16" r="1.6" fill="#0f4c45" />
  </svg>
)
export function Topbar({ session, onLogout }) {
  return (
    <header className="top"><div className="wrap">
      <Link to="/" className="brand"><Logo /> School Compass</Link>
      <span className="pill">Demo</span>
      <span className="spacer" />
      {session && <span className="small muted" style={{ marginRight: 8 }}>{session.role === 'admin' ? 'Admin' : session.label}</span>}
      {session && <button className="btn ghost sm" onClick={onLogout}>Sign out</button>}
    </div></header>
  )
}
const COLORS = ['#0f4c45', '#f2b134', '#3f8f7f', '#c9742e', '#7aa99e', '#8a6d3b', '#b9cfc8']
export const PALETTE = COLORS
export function Donut({ data, size = 190 }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1
  const R = 15.9155; let off = 25
  return (
    <svg width={size} height={size} viewBox="0 0 42 42" role="img" aria-label="Your priority allocation">
      <circle cx="21" cy="21" r={R} fill="none" stroke="#ece6d8" strokeWidth="6" />
      {data.map((d, i) => { const len = (d.value / total) * 100; const el = (
        <circle key={i} cx="21" cy="21" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="6" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={off} />
      ); off -= len; return el })}
    </svg>
  )
}
export function Ring({ value, size = 76 }) {
  const R = 15.9155, v = value ?? 0
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 42 42" width={size} height={size}>
        <circle cx="21" cy="21" r={R} fill="none" stroke="#ece6d8" strokeWidth="4" />
        {value != null && <circle cx="21" cy="21" r={R} fill="none" stroke="#17695f" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${v} ${100 - v}`} strokeDashoffset="25" />}
      </svg>
      <b>{value != null ? value : '–'}</b>
    </div>
  )
}
