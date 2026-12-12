import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ADMIN, DEMO_PARENT, loginParent, loginAdmin, registerParent } from '../store'

export default function Auth({ role, onLogin }) {
  const admin = role === 'admin'
  const [mode, setMode] = useState('in')
  const [f, setF] = useState({ email: '', pass: '', label: '' })
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const hint = admin ? ADMIN : DEMO_PARENT

  function submit(e) {
    e.preventDefault(); setErr('')
    const email = f.email.trim().toLowerCase()
    if (!email || !f.pass) return setErr('Please enter your email and password.')
    if (!admin && mode === 'up') {
      if (f.pass.length < 6) return setErr('Use at least 6 characters for the password.')
      const m = registerParent(email, f.pass, f.label.trim()); if (m) return setErr(m)
    }
    const s = admin ? loginAdmin(email, f.pass) : loginParent(email, f.pass)
    s ? onLogin(s) : setErr('Email or password is not right.')
  }
  return (
    <div className="wrap narrow" style={{ padding: '56px 20px' }}>
      <div className="card">
        <span className={'pill ' + (admin ? 'n' : 'g')}>{admin ? 'School data team' : 'Parent sign in'}</span>
        <h2 style={{ margin: '14px 0 6px' }}>{admin ? 'Admin sign in' : mode === 'in' ? 'Welcome back' : 'Create your family account'}</h2>
        <p className="muted small">{admin ? 'For the team that maintains school information and ratings.' : 'One account per family. You and your partner answer together on the same account.'}</p>
        {!admin && <div className="tabs"><button className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>Sign in</button><button className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>Create account</button></div>}
        <form onSubmit={submit}>
          {!admin && mode === 'up' && <div className="field"><label className="f">Names (optional)</label><input type="text" placeholder="e.g. Priya & Rahul" value={f.label} onChange={set('label')} /></div>}
          <div className="field"><label className="f">Email</label><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></div>
          <div className="field"><label className="f">Password</label><input type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={f.pass} onChange={set('pass')} /></div>
          {err && <p className="err">{err}</p>}
          <button className="btn" style={{ width: '100%' }}>{mode === 'up' && !admin ? 'Create account' : 'Sign in'}</button>
        </form>
        <div className="hint" style={{ marginTop: 18 }}>
          Demo login: <b>{hint.email}</b> / <b>{hint.pass}</b>{' '}
          <button className="link" style={{ color: 'var(--green)' }} onClick={() => { setMode('in'); setF({ ...f, email: hint.email, pass: hint.pass }) }}>fill in</button>
        </div>
      </div>
      <p className="center small" style={{ marginTop: 18 }}>{admin ? <Link to="/login">I’m a parent →</Link> : <Link to="/admin/login">School data team →</Link>}</p>
    </div>
  )
}
