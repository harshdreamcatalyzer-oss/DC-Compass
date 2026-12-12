import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getFamily, saveFamily } from '../store'
import { visibleQuestions, coverage, sampleAnswers } from '../logic'
import { MODULES } from '../data/meta'

export default function ParentHome({ session }) {
  const nav = useNavigate()
  const [fam, setFam] = useState(getFamily(session.email))
  const cov = coverage(fam.answers)
  const total = visibleQuestions(fam.answers).length
  const count = Object.keys(fam.answers).length
  const upd = f => { setFam(f); saveFamily(session.email, f) }

  function consent() { upd({ ...fam, consent: true, consentAt: new Date().toISOString() }) }
  function sample() { upd({ ...fam, consent: true, answers: sampleAnswers(), done: true, step: 'review' }); nav('/app/report') }
  function reset() { if (confirm('Clear all answers for this account?')) upd({ consent: fam.consent, answers: {}, step: 0, done: false }) }

  if (!fam.consent) return (
    <div className="wrap narrow" style={{ padding: '48px 20px' }}>
      <div className="card">
        <span className="pill g">Before we begin</span>
        <h2 style={{ margin: '14px 0 10px' }}>Your consent</h2>
        <p>School Compass asks about your child’s date of birth and your family’s preferences so it can suggest suitable schools. In this demo, everything you enter stays in <b>this browser only</b>: nothing is sent to a server.</p>
        <ul className="muted small" style={{ paddingLeft: 20, lineHeight: 1.8 }}>
          <li>We ask only what we need to match schools. Several questions are optional.</li>
          <li>We never label or grade your child. Observations are used only to suggest questions for school visits.</li>
          <li>You can choose assessment sections in any order, skip questions, and clear your answers at any time.</li>
        </ul>
        <p className="small muted">As the parent or legal guardian, you confirm you are entering this information on behalf of your child.</p>
        <button className="btn" onClick={consent}>I agree. Continue</button>
      </div>
    </div>
  )

  return (
    <div className="wrap" style={{ padding: '44px 20px' }}>
      <h1 style={{ fontSize: '2.2rem' }}>Hello, {session.label}</h1>
      <p className="muted" style={{ marginBottom: 28 }}>Both of you can answer together. Pass the device back and forth, no need to agree on everything.</p>
      <div className="grid2">
        <div className="card">
          <h3>{fam.done ? 'Your report is ready' : count ? 'Pick up where you left off' : 'Start your assessment'}</h3>
          <p className="muted small">{fam.done ? 'You can review your answers or open the report any time.' : 'About 15 minutes. Your answers save automatically.'}</p>
          <div className="bar" style={{ margin: '14px 0 6px' }}><i style={{ width: Math.round((count / total) * 100) + '%' }} /></div>
          <p className="small muted">{count} of {total} questions touched</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {fam.done && <Link to="/app/report" className="btn">Open my report</Link>}
            <Link to="/app/questions" className={'btn' + (fam.done ? ' ghost' : '')}>{count ? (fam.done ? 'Review answers' : 'Continue') : 'Start'}</Link>
          </div>
        </div>
        <div className="card" style={{ background: 'var(--soft)', borderColor: '#cfe1da' }}>
          <h3>Just want to see it work?</h3>
          <p className="muted small">Load a sample family to jump straight to a finished report. This replaces any answers on this account.</p>
          <button className="btn amber" onClick={sample}>Show me a sample report</button>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>What we’ll ask</h3>
        <div className="grid2" style={{ gap: '4px 28px' }}>
          {Object.entries(MODULES).map(([k, m]) => <div key={k} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}><b>{m.title}</b> <span className="muted small">· {m.time}</span></div>)}
        </div>
      </div>
      {count > 0 && <p className="center" style={{ marginTop: 18 }}><button className="link small" onClick={reset}>Clear all answers</button></p>}
    </div>
  )
}
