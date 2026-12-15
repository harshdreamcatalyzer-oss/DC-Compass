import { useState } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { Topbar } from './components/ui'
import { getSession, setSession } from './store'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import ParentHome from './pages/ParentHome'
import Questionnaire from './pages/Questionnaire'
import Report from './pages/Report'
import AdminSchools from './pages/AdminSchools'
import AdminSchoolEdit from './pages/AdminSchoolEdit'
import AdminSchoolDiscovery from './pages/AdminSchoolDiscovery'

export default function App() {
  const [session, setS] = useState(getSession())
  const nav = useNavigate()
  const login = s => { setSession(s); setS(s); nav(s.role === 'admin' ? '/admin' : '/app') }
  const logout = () => { setSession(null); setS(null); nav('/') }
  const Guard = ({ role, children }) => (session?.role === role ? children : <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />)
  return (
    <>
      <Topbar session={session} onLogout={logout} />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth role="parent" onLogin={login} />} />
        <Route path="/admin/login" element={<Auth role="admin" onLogin={login} />} />
        <Route path="/app" element={<Guard role="parent"><ParentHome session={session} /></Guard>} />
        <Route path="/app/questions" element={<Guard role="parent"><Questionnaire session={session} /></Guard>} />
        <Route path="/app/report" element={<Guard role="parent"><Report session={session} /></Guard>} />
        <Route path="/admin" element={<Guard role="admin"><AdminSchools /></Guard>} />
        <Route path="/admin/discovery" element={<Guard role="admin"><AdminSchoolDiscovery /></Guard>} />
        <Route path="/admin/schools/:id" element={<Guard role="admin"><AdminSchoolEdit /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="wrap">DC School Compass · Demo build · Sample schools are fictional · Data stays in this browser only</footer>
    </>
  )
}
