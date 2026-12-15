// Everything lives in this browser's localStorage. Demo only: no server, no real security.
import { SAMPLE_SCHOOLS } from './data/schools'
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d } catch { return d } }
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

export const ADMIN = { email: 'admin@compass.demo', pass: 'admin123' }
export const DEMO_PARENT = { email: 'parent@compass.demo', pass: 'parent123' }

export const getSession = () => get('dc_session', null)
export const setSession = s => (s ? set('dc_session', s) : localStorage.removeItem('dc_session'))

export function registerParent(email, pass, label) {
  const users = get('dc_users', [])
  if (users.find(u => u.email === email) || email === ADMIN.email) return 'An account with this email already exists.'
  users.push({ email, pass, label }); set('dc_users', users); return null
}
export function loginParent(email, pass) {
  if (email === DEMO_PARENT.email && pass === DEMO_PARENT.pass) return { role: 'parent', email, label: 'Demo family' }
  const u = get('dc_users', []).find(u => u.email === email && u.pass === pass)
  return u ? { role: 'parent', email, label: u.label || email } : null
}
export const loginAdmin = (email, pass) => (email === ADMIN.email && pass === ADMIN.pass ? { role: 'admin', email, label: 'Admin' } : null)

// One shared answer set per family account (both parents answer together).
export const getFamily = email => get('dc_family_' + email, { consent: false, answers: {}, viewed: [], step: 0, done: false })
export const saveFamily = (email, f) => set('dc_family_' + email, f)

export const getSchools = () => get('dc_schools', SAMPLE_SCHOOLS)
export const saveSchools = s => set('dc_schools', s)
export const resetSchools = () => localStorage.removeItem('dc_schools')
