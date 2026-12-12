import { Link, Navigate } from 'react-router-dom'
import { getFamily, getSchools } from '../store'
import { qById, DOMAINS, RATING_LABELS, curName, CURRICULA } from '../data/meta'
import { runMatch, coverage, confidence, visitChecklist, allIn, DEMO_SCORE_NOTE } from '../logic'
import { Donut, Ring, PALETTE } from '../components/ui'

const inr = n => '₹' + Number(n).toLocaleString('en-IN')
const A = (ans, id) => { const a = ans[id]; if (!a || a.miss) return null; return Array.isArray(a.v) ? a.v.join(', ') : a.v }
const confCls = { High: 'g', Moderate: '', Limited: 'r' }

export default function Report({ session }) {
  const fam = getFamily(session.email)
  if (!fam.done) return <Navigate to="/app" replace />
  const ans = fam.answers
  const cov = coverage(ans)
  const schools = getSchools()
  const m = runMatch(ans, schools)
  const loc = ans.A03?.v
  const c25 = ans.C25 && !ans.C25.miss ? qById.C25.options.map((o, i) => ({ label: o, value: ans.C25.v[i] })).filter(x => x.value > 0) : []
  const c08 = ans.C08 && !ans.C08.miss ? ans.C08.v : null
  const top = m.eligible[0]
  const pathways = CURRICULA.map(c => ({ ...c, n: m.eligible.filter(x => x.s.curriculum === c.id).length })).filter(c => c.n)

  return (
    <div className="wrap" style={{ paddingBottom: 40 }}>
      <div className="rep-head">
        <div style={{ flex: 1, minWidth: 260 }}>
          <span className="pill">Demo report · sample schools</span>
          <h1 style={{ margin: '12px 0 4px', fontSize: 'clamp(1.9rem,4vw,2.6rem)' }}>School Compass report</h1>
          <p className="muted">{session.label} · Admission {ans.A02?.v || '—'} · {loc ? `${loc.locality}, ${loc.city}` : 'location not given'} · {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="noprint" style={{ display: 'flex', gap: 8 }}>
          <Link to="/app/questions" className="btn ghost sm">Edit answers</Link>
          <button className="btn sm" onClick={() => window.print()}>Print / save as PDF</button>
        </div>
      </div>

      <div className="notice">This is a <b>decision-support report</b>, not a ranking of schools or a test of your child. Scores below are <b>illustrative demo values</b> on fictional schools.</div>

      <div className="grid3">
        <div className="card stat"><b>{m.eligible.length}</b>campuses meet all your hard filters</div>
        <div className="card stat"><b>{top ? top.s.name.split(' ').slice(0, 2).join(' ') : '—'}</b>strongest fit on your priorities{top ? ` (${top.fit ?? '—'} demo fit)` : ''}</div>
        <div className="card stat"><b>{cov.pct}%</b>of your answers used ({cov.answered} of {cov.eligible})</div>
      </div>

      {/* 1 priorities */}
      <section className="sec">
        <h2><span className="num">1</span>What matters most to you</h2>
        <div className="grid2">
          <div className="card" style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
            {c25.length ? <>
              <Donut data={c25} />
              <div className="legend" style={{ flex: 1, minWidth: 200 }}>{c25.map((x, i) => <div key={x.label}><i style={{ background: PALETTE[qById.C25.options.indexOf(x.label) % PALETTE.length] }} />{x.label}<b>{x.value}</b></div>)}</div>
            </> : <p className="muted">You skipped the priority allocation, so schools are compared with equal weight on every area.</p>}
          </div>
          <div className="card">
            <h3>In your words</h3>
            {c08 && <><p className="small muted" style={{ margin: '0 0 4px' }}>Classroom time you’d prefer</p><div className="stack"><i style={{ width: c08[0] + '%', background: PALETTE[0] }} /><i style={{ width: c08[1] + '%', background: PALETTE[1] }} /></div><p className="small">{c08[0]}% teacher-guided · {c08[1]}% independent / small-group exploration</p></>}
            <div className="qa" style={{ gridTemplateColumns: '1fr', marginTop: 6 }}>
              {['C01', 'C07', 'C09', 'C22'].map(id => A(ans, id) && <div key={id}><small>{qById[id].text}</small>{A(ans, id)}</div>)}
            </div>
          </div>
        </div>
      </section>

      {/* 2 child */}
      <section className="sec">
        <h2><span className="num">2</span>Your child, as you described them</h2>
        <div className="card">
          <p className="muted small">Your own observations from the last 3–6 months, repeated back. They are <b>not scored</b> and do not label or rate your child. We use them only to suggest visit questions.</p>
          <div className="qa">{['B01', 'B02', 'B05', 'B06', 'B03', 'B04'].map(id => <div key={id}><small>{qById[id].text}</small>{A(ans, id) || <span className="muted">Not answered / varies</span>}</div>)}</div>
        </div>
      </section>

      {/* 3 shortlist */}
      <section className="sec">
        <h2><span className="num">3</span>Your shortlist</h2>
        {!m.eligible.length && <div className="card"><p>No campus meets every one of your hard filters. See “Not shown” below to see which filter removed each one, then consider relaxing the budget, format or language.</p></div>}
        {m.eligible.map((it, i) => <SchoolCard key={it.s.id} it={it} rank={i + 1} ans={ans} cov={cov} />)}
        {m.stretch.length > 0 && <>
          <h3 style={{ marginTop: 30 }}>Stretch options <span className="pill">over your budget</span></h3>
          <p className="muted small">You asked to see over-budget schools separately. Check every compulsory charge before considering them.</p>
          {m.stretch.map(it => <SchoolCard key={it.s.id} it={it} ans={ans} cov={cov} stretch />)}
        </>}
        {m.hiddenOver > 0 && <div className="notice">{m.hiddenOver} over-budget campus{m.hiddenOver > 1 ? 'es are' : ' is'} hidden because you asked to be asked first. Change your answer to D04 to see them.</div>}
      </section>

      {/* 4 pathways */}
      {pathways.length > 0 && <section className="sec">
        <h2><span className="num">4</span>Curriculum pathways in your shortlist</h2>
        <div className="card">
          <div className="chips" style={{ marginBottom: 12 }}>{pathways.map(p => <span key={p.id} style={{ display: 'inline-block', padding: '8px 14px', borderRadius: 99, background: 'var(--soft)', color: 'var(--green)', fontWeight: 600, fontSize: '.9rem' }}>{p.name} · {p.n} campus{p.n > 1 ? 'es' : ''}</span>)}</div>
          <p className="muted small" style={{ margin: 0 }}>A board or programme is not a school. The same curriculum can be taught very differently from campus to campus, so always judge the campus you visit, not just its label.</p>
        </div>
      </section>}

      {/* 5 excluded */}
      {m.excluded.length > 0 && <section className="sec">
        <h2><span className="num">5</span>Not shown, and why</h2>
        <div className="card">{m.excluded.map(({ s, why }) => <div key={s.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}><b>{s.name}</b> <span className="muted small">· {s.locality}</span>{why.map((w, i) => <div key={i} className="small muted">• {w}</div>)}</div>)}</div>
      </section>}

      {/* 6 next */}
      <section className="sec">
        <h2><span className="num">6</span>Next steps</h2>
        <div className="card">
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
            <li>Visit your top 2–3 campuses with the checklists above.</li>
            <li>Ask each school to confirm the Class 1 age cut-off and the full annual fee in writing.</li>
            <li>Compare notes together. Where you disagree, that’s a conversation, not an error.</li>
            {ans.D07?.v?.startsWith('Yes') && <li>You asked for a private conversation about support needs. A counsellor will contact you.</li>}
          </ol>
          <p className="muted small" style={{ margin: '16px 0 0' }}>{DEMO_SCORE_NOTE}</p>
        </div>
      </section>
    </div>
  )
}

function SchoolCard({ it, rank, ans, cov, stretch }) {
  const { s } = it, conf = confidence(cov, it)
  return (
    <div className="card school">
      <div className="hd">
        {rank ? <div className="rank">{rank}</div> : <div className="rank" style={{ background: 'var(--amber)', color: '#3a2800' }}>+</div>}
        <div style={{ flex: 1, minWidth: 220 }}>
          <h3 style={{ margin: 0 }}>{s.name}</h3>
          <div className="muted small">{s.campus === s.locality || !s.locality ? s.campus : `${s.campus}, ${s.locality}`} · {curName(s.curriculum)}</div>
          <div className="badge-row">
            {s.partner && <span className="pill">Partner school</span>}
            {s.demo && <span className="pill n">Sample data</span>}
            <span className={'pill ' + confCls[conf]}>{conf} confidence</span>
          </div>
        </div>
        <div style={{ textAlign: 'center' }}><Ring value={it.fit} /><div className="small muted">demo fit</div></div>
      </div>
      <div className="body">
        <div>
          <dl className="kv">
            <dt>Annual cost</dt><dd><b>{inr(allIn(s))}</b> <span className="muted">tuition + compulsory, {s.feeYear}</span></dd>
            <dt>Also budget for</dt><dd>Transport {inr(s.transport)}/yr if needed</dd>
            <dt>Age check</dt><dd>{it.ageStatus}</dd>
            <dt>Language</dt><dd>{s.instruction}</dd>
            <dt>Class size</dt><dd>{s.ratio}</dd>
            <dt>Approach</dt><dd>{s.pedagogy}</dd>
            <dt>Last checked</dt><dd>{s.lastVerified}</dd>
          </dl>
          {stretch && <p className="small" style={{ color: '#8a5a00', marginTop: 10 }}>Above your stated budget.</p>}
        </div>
        <div>
          <p className="small" style={{ fontWeight: 600, marginBottom: 8 }}>Documented evidence by area</p>
          {DOMAINS.map(d => { const v = s.ratings[d.key]; return (
            <div key={d.key} className={'dom' + (v == null ? ' na' : '')}>
              <div className="row"><span>{d.label}</span><span>{v == null ? 'Not assessed' : RATING_LABELS[v]}</span></div>
              <div className="seg">{[1, 2, 3, 4, 5].map(n => <i key={n} className={v >= n ? 'f' : ''} />)}</div>
            </div>) })}
          <p className="small muted" style={{ margin: '8px 0 0' }}>Evidence covers {it.evidencePct}% of what you weighted.</p>
        </div>
      </div>
      <details><summary>Your visit checklist for this campus</summary><ul>{visitChecklist(ans, it).map((t, i) => <li key={i} className="small">{t}</li>)}</ul></details>
    </div>
  )
}
