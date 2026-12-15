import { useState } from 'react'
import { Link } from 'react-router-dom'

async function request(path, token, options = {}) {
  let response
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': token,
        ...options.headers,
      },
    })
  } catch {
    throw new Error('Cannot reach the school API. Start it with `npm run dev:api`, then try again.')
  }

  const body = await response.text()
  let data
  if (body) {
    try {
      data = JSON.parse(body)
    } catch {
      throw new Error(`The school API returned an invalid response (HTTP ${response.status}). Check that \`npm run dev:api\` is running.`)
    }
  } else {
    throw new Error(`The school API returned an empty response (HTTP ${response.status}). Check that \`npm run dev:api\` is running.`)
  }

  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`)
  return data
}

export default function AdminSchoolDiscovery() {
  const [token, setToken] = useState('')
  const [city, setCity] = useState('Pune')
  const [candidates, setCandidates] = useState([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadCandidates() {
    setError('')
    setMessage('')
    setBusy('load')
    try {
      const data = await request('/api/admin/candidates?city=' + encodeURIComponent(city), token)
      setCandidates(data.candidates)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  async function discover() {
    setError('')
    setMessage('')
    setBusy('discover')
    try {
      const data = await request('/api/admin/discover', token, {
        method: 'POST',
        body: JSON.stringify({ city }),
      })
      setCandidates(data.candidates)
      setMessage(`Found ${data.candidates.length} candidate pages. Review each source before accepting it.`)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  async function updateCandidate(candidate, action) {
    setError('')
    setMessage('')
    setBusy(candidate.id + action)
    try {
      if (action === 'extract') {
        const data = await request(`/api/admin/candidates/${candidate.id}/extract`, token, { method: 'POST' })
        setCandidates(items => items.map(item => item.id === candidate.id ? data.candidate : item))
      } else {
        const data = await request(`/api/admin/candidates/${candidate.id}`, token, {
          method: 'PATCH',
          body: JSON.stringify({ status: action }),
        })
        setCandidates(items => items.map(item => item.id === candidate.id ? data.candidate : item))
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="wrap" style={{ maxWidth: 1400, padding: '32px 20px 60px' }}>
      <Link to="/admin" className="small">← All schools</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', margin: '12px 0 20px' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 4 }}>Discover school sources</h1>
          <p className="muted small" style={{ margin: 0 }}>Search results are candidates, not verified schools. Review source-backed facts before accepting.</p>
        </div>
        <span className="pill n">Review queue only · Not shown in parent reports</span>
      </div>

      <section className="card" style={{ marginBottom: 18 }}>
        <div className="formgrid">
          <div className="field">
            <label className="f" htmlFor="discovery-city">City</label>
            <input id="discovery-city" value={city} maxLength={100} onChange={e => setCity(e.target.value)} />
          </div>
          <div className="field">
            <label className="f" htmlFor="discovery-token">Admin API token</label>
            <input id="discovery-token" type="password" autoComplete="off" value={token} onChange={e => setToken(e.target.value)} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn" disabled={!!busy || !city.trim() || !token} onClick={discover}>
            {busy === 'discover' ? 'Searching…' : 'Search web'}
          </button>
          <button type="button" className="btn ghost" disabled={!!busy || !city.trim() || !token} onClick={loadCandidates}>
            {busy === 'load' ? 'Loading…' : 'Load saved candidates'}
          </button>
        </div>
        <p className="small muted" style={{ margin: '12px 0 0' }}>The API fetches public pages only, respects robots.txt, and stores quoted evidence with each extracted fact. The token stays in this page’s memory and is not saved.</p>
      </section>

      {error && <p className="err" role="alert">{error}</p>}
      {message && <p className="hint" role="status">{message}</p>}

      <div style={{ display: 'grid', gap: 14 }}>
        {candidates.map(candidate => (
          <article className="card" key={candidate.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h2 style={{ fontSize: '1.2rem', marginBottom: 4 }}>{candidate.title}</h2>
                <a className="small" href={candidate.url} target="_blank" rel="noreferrer">{candidate.url}</a>
                <p className="small muted" style={{ margin: '8px 0' }}>{candidate.snippet}</p>
                <span className={'pill ' + (candidate.status === 'reviewed' ? 'g' : candidate.status === 'rejected' ? 'r' : '')}>{candidate.status}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn ghost sm" disabled={!!busy || candidate.status === 'reviewed' || candidate.status === 'rejected'} onClick={() => updateCandidate(candidate, 'extract')}>
                  {busy === candidate.id + 'extract' ? 'Extracting…' : candidate.facts?.length ? 'Refresh extraction' : 'Extract facts'}
                </button>
                {candidate.status === 'extracted' && <button type="button" className="btn sm" disabled={!!busy} onClick={() => updateCandidate(candidate, 'reviewed')}>Mark reviewed</button>}
                {candidate.status !== 'rejected' && candidate.status !== 'reviewed' && <button type="button" className="btn danger sm" disabled={!!busy} onClick={() => updateCandidate(candidate, 'rejected')}>Reject</button>}
              </div>
            </div>
            {candidate.error && <p className="err" style={{ marginTop: 12 }}>{candidate.error}</p>}
            {!!candidate.facts?.length && <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
              <h3 style={{ margin: 0 }}>Extracted facts and evidence</h3>
              {candidate.facts.map((fact, index) => (
                <div key={`${fact.field}-${index}`} style={{ padding: 12, borderRadius: 10, background: 'var(--soft)' }}>
                  <b>{fact.field}: </b>{fact.value}
                  <blockquote style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: '.85rem' }}>“{fact.quote}”</blockquote>
                  <a className="small" href={fact.sourceUrl} target="_blank" rel="noreferrer">Source page</a>
                </div>
              ))}
            </div>}
          </article>
        ))}
      </div>
      {!candidates.length && <div className="card center muted">No candidates loaded yet. Search for a city or load the saved review queue.</div>}
    </div>
  )
}
