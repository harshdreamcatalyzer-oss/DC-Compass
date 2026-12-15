import { useEffect, useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { getFamily, saveFamily } from '../store'
import { MODULES, qById } from '../data/meta'
import { visibleQuestions, missingFrom } from '../logic'
import { PALETTE } from '../components/ui'

const maxOf = q => { const m = q.type.match(/max (\d)/); return m ? +m[1] : 99 }
const kindOf = q => q.id === 'D08' ? 'shortlist' : q.type === 'Date' ? 'date' : q.type === 'Location' ? 'location' : q.type.startsWith('Allocation') ? 'alloc' : q.type.startsWith('Rank') ? 'rank' : q.type.startsWith('Multi') ? 'multi' : 'single'
const needsText = o => /specify|^other$|custom amount/i.test(o)
const clean = o => o.replace(/\. Must total 100\.$/, '')
const SENSITIVE = ['D01', 'D07']
const NO_SKIP = ['A01', 'A02']

function complete(q, d) {
  if (!d) return false
  switch (kindOf(q)) {
    case 'date': return !!d.v
    case 'location': return !!(d.v?.city && d.v?.locality)
    case 'alloc': return d.v?.reduce((a, b) => a + (+b || 0), 0) === 100
    case 'rank': return d.v?.length === 2
    case 'multi': return d.v?.length >= 1 && d.v.length <= maxOf(q)
    case 'shortlist': return true
    default: return !!d.v && (!/custom amount/i.test(d.v) || +d.extra > 0)
  }
}

const hasResponse = answer => answer && Object.prototype.hasOwnProperty.call(answer, 'v')

export default function Questionnaire({ session }) {
  const nav = useNavigate()
  const [fam, setFam] = useState(getFamily(session.email))
  const qs = useMemo(() => visibleQuestions(fam.answers), [fam.answers])
  const steps = useMemo(() => {
    const s = []; let last = null
    qs.forEach(q => { if (q.m !== last) { s.push('intro:' + q.m); last = q.m } s.push(q.id) })
    s.push('review'); return s
  }, [qs])
  const cur = steps.includes(fam.step) ? fam.step : steps[0]
  const q = qById[cur]
  const [drafts, setDrafts] = useState({})
  const saved = fam.answers[cur]
  const draft = q ? drafts[cur] ?? (saved && !saved.miss ? saved : initial(q)) : null
  const setDraft = d => setDrafts(p => ({ ...p, [cur]: d }))
  useEffect(() => { window.scrollTo(0, 0) }, [cur])
  useEffect(() => {
    if (q && !fam.viewed?.includes(q.id)) persist({ ...fam, viewed: [...(fam.viewed || []), q.id] })
  }, [q?.id])

  const persist = f => { setFam(f); saveFamily(session.email, f) }
  const go = (key, answers = fam.answers) => persist({ ...fam, answers, step: key })
  const i = steps.indexOf(cur)
  const next = answers => go(steps[Math.min(i + 1, steps.length - 1)], answers)
  const back = () => go(steps[Math.max(i - 1, 0)])
  const selectModule = module => go('intro:' + module)

  function save() {
    const a = { ...draft }
    if (q.m === 'C') {
      if (a.v) a.optionIds = optionIdsFor(q, a.v)
      a.questionVersion = q.questionVersion
      a.answeredAt = new Date().toISOString()
    }
    const m = missingFrom(q, a.v); if (m) a.miss = m; else delete a.miss
    next({ ...fam.answers, [q.id]: a })
  }
  function skip(code) { next({ ...fam.answers, [q.id]: {
    miss: code || 'skipped',
    ...(q.m === 'C' ? { questionVersion: q.questionVersion, answeredAt: new Date().toISOString() } : {}),
  } }) }
  function finish(answers = fam.answers) { persist({ ...fam, answers, done: true, step: 'review' }); nav('/app/report') }
  function submitNow() {
    let answers = fam.answers
    if (q && draft && complete(q, draft)) {
      const answer = { ...draft }
      if (q.m === 'C') {
        if (answer.v) answer.optionIds = optionIdsFor(q, answer.v)
        answer.questionVersion = q.questionVersion
        answer.answeredAt = new Date().toISOString()
      }
      const missing = missingFrom(q, answer.v)
      if (missing) answer.miss = missing
      else delete answer.miss
      answers = { ...answers, [q.id]: answer }
    }
    finish(answers)
  }

  // progress
  const excludedIds = Object.keys(qById).filter(id => fam.answers[id]?.miss === 'not_applicable')
  const modStats = Object.keys(MODULES).map(m => {
    const L = qs.filter(x => x.m === m && fam.answers[x.id]?.miss !== 'not_applicable')
    return { m, n: L.filter(x => fam.answers[x.id] && !fam.answers[x.id].miss).length, t: L.length }
  })
  const answered = modStats.reduce((n, s) => n + s.n, 0)
  const eligible = modStats.reduce((n, s) => n + s.t, 0)
  const coveragePct = eligible ? Math.round((answered / eligible) * 100) : 0
  const curMod = cur.startsWith('intro:') ? cur.slice(6) : q?.m
  const previousAnswered = steps.slice(0, i).reverse().find(key =>
    qById[key] && hasResponse(fam.answers[key])
  )

  return (
    <div className="wrap q-layout">
      <QuestionNavigator
        questions={qs}
        answers={fam.answers}
        viewed={fam.viewed || []}
        current={q?.id}
        curMod={curMod}
        previousAnswered={previousAnswered}
        onJump={go}
        onPrevious={() => previousAnswered && go(previousAnswered)}
        onSubmit={submitNow}
      />
      <aside className="rail">
        <Link to="/app" className="small" style={{ display: 'inline-block', marginBottom: 14 }}>← Back to home</Link>
        <CoverageCard answered={answered} eligible={eligible} pct={coveragePct} stats={modStats} excludedIds={excludedIds} curMod={curMod} onSelect={selectModule} />
      </aside>
      <main>
        {cur.startsWith('intro:') && (
          <div className="card qcard">
            <div className="qid">Part {'ABCD'.indexOf(cur[6]) + 1} of 4 · about {MODULES[cur[6]].time}</div>
            <h2>{MODULES[cur[6]].title}</h2>
            <p className="muted">{MODULES[cur[6]].blurb}</p>
            <div className="qfoot">{i > 0 && <button className="btn ghost" onClick={back}>Back</button>}<button className="btn" onClick={() => next()}>Continue</button></div>
          </div>
        )}
        {q && draft && (
          <div className="card qcard">
            <div className="qid">{q.id} · {MODULES[q.m].title}</div>
            <div className="qtext">{q.text}</div>
            <Input q={q} d={draft} set={setDraft} />
            <div className="qfoot">
              <button className="btn ghost" onClick={back}>Back</button>
              <button className="btn" disabled={!complete(q, draft)} onClick={save}>Next</button>
              <span className="spacer" style={{ flex: 1 }} />
              {SENSITIVE.includes(q.id) && <button className="link small" onClick={() => skip('prefer_not_to_disclose')}>Prefer not to say</button>}
              {!NO_SKIP.includes(q.id) && <button className="link small" onClick={() => skip()}>{q.required ? 'Skip' : 'Skip (optional)'}</button>}
            </div>
          </div>
        )}
        {cur === 'review' && <Review fam={fam} qs={qs} modStats={modStats} jump={k => go(k)} back={back} finish={finish} />}
      </main>
    </div>
  )
}

function QuestionNavigator({ questions, answers, viewed, current, curMod, previousAnswered, onJump, onPrevious, onSubmit }) {
  const statusOf = id => hasResponse(answers[id])
    ? 'answered'
    : (viewed.includes(id) && id !== current) || answers[id]
      ? 'skipped'
      : 'not-viewed'
  const modules = curMod ? [curMod] : Object.keys(MODULES)

  return (
    <nav className="question-nav" aria-label="Question navigation">
      <div className="question-nav-head">
        <div>
          <h2>Questions</h2>
          <div className="question-legend" aria-label="Question status legend">
            <span><i className="answered" aria-hidden="true">✓</i> Answered</span>
            <span><i className="not-viewed" aria-hidden="true">○</i> Not Viewed</span>
            <span><i className="skipped" aria-hidden="true">↷</i> Skipped</span>
          </div>
        </div>
        <div className="question-nav-actions">
          <button type="button" className="btn ghost sm" onClick={onPrevious} disabled={!previousAnswered}>
            Last answered
          </button>
          <button type="button" className="btn amber sm" onClick={onSubmit}>Submit now</button>
        </div>
      </div>
      <div className={'question-groups' + (curMod ? ' sectioned' : '')}>
        {modules.map(module => {
          const sectionQuestions = questions.filter(question => question.m === module)
          if (!sectionQuestions.length) return null
          return (
            <section className={'question-group' + (module === curMod ? ' on' : '')} key={module} aria-label={`${module}: ${MODULES[module].title}`}>
              <h3>{module} · {MODULES[module].title}</h3>
              <div className="question-numbers">
                {sectionQuestions.map(question => {
                  const status = statusOf(question.id)
                  return (
                    <button
                      type="button"
                      key={question.id}
                      className={`question-number ${status}${current === question.id ? ' current' : ''}`}
                      onClick={() => onJump(question.id)}
                      aria-label={`${question.id}, ${status === 'not-viewed' ? 'Not Viewed' : status === 'answered' ? 'Answered' : 'Skipped'}${current === question.id ? ', current question' : ''}`}
                      aria-current={current === question.id ? 'step' : undefined}
                      title={`${question.id} · ${status === 'not-viewed' ? 'Not Viewed' : status === 'answered' ? 'Answered' : 'Skipped'}`}
                    >
                      <span>{question.id}</span>
                      <i aria-hidden="true">{status === 'answered' ? '✓' : status === 'not-viewed' ? '○' : '↷'}</i>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </nav>
  )
}

function CoverageCard({ answered, eligible, pct, stats, excludedIds, curMod, onSelect }) {
  return (
    <section className="card coverage-card" aria-label="Assessment progress">
      <header className="coverage-head">
        <span className="coverage-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" /><path d="m20 12-3 7-7 3 3-7 7-3Z" /></svg>
        </span>
        <div className="coverage-title"><h2>Live Compass Coverage</h2><p>Completeness only · No scores</p></div>
        <span className="coverage-count">{answered}/{eligible}</span>
      </header>
      <div className="coverage-summary">
        <div className="coverage-ring" role="img" aria-label={`${pct}% answered coverage`}>
          <svg viewBox="0 0 42 42" aria-hidden="true">
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--line)" strokeWidth="4" />
            {pct > 0 && <circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--green2)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset="25" />}
          </svg>
          <span><b>{pct}%</b><small>coverage</small></span>
        </div>
        <div className="coverage-copy">
          <p><b>{answered}</b> answered out of <b>{eligible}</b> eligible items.</p>
          {excludedIds.length > 0 && <p>Excluded as N/A: {excludedIds.join(', ')}</p>}
          <p>Skipped or explicitly missing answers are not counted as answered.</p>
        </div>
      </div>
      <h3 className="coverage-label">Progress by module</h3>
      <nav className="module-nav" aria-label="Choose an assessment section">
        {stats.map(s => {
          const title = MODULES[s.m].title
          const progress = s.t ? (s.n / s.t) * 100 : 0
          return (
            <button key={s.m} type="button" className={'module-link' + (s.m === curMod ? ' on' : '')} onClick={() => onSelect(s.m)} aria-current={s.m === curMod ? 'step' : undefined}>
              <span className="module-link-row"><b>{s.m} · {title}</b><strong>{s.n}/{s.t}</strong></span>
              <span className="module-progress" aria-hidden="true"><i style={{ width: progress + '%' }} /></span>
            </button>
          )
        })}
      </nav>
    </section>
  )
}

function initial(q) {
  switch (kindOf(q)) {
    case 'multi': case 'rank': return { v: [] }
    case 'alloc': return { v: q.options.map(() => 0) }
    case 'location': return { v: { city: 'Pune', locality: '', pin: '' } }
    case 'shortlist': return { v: { text: '', intent: 'Compare' } }
    default: return { v: '' }
  }
}

function optionIdsFor(q, value) {
  const values = Array.isArray(value) ? value : [value]
  return values.map(v => {
    const i = q.options.indexOf(v)
    return i >= 0 ? q.optionIds?.[i] : null
  }).filter(Boolean)
}

function Input({ q, d, set }) {
  const k = kindOf(q), o = q.options
  const up = p => set({ ...d, ...p })
  if (k === 'date') return <div><input type="date" max={new Date().toISOString().slice(0, 10)} value={d.v || ''} onChange={e => up({ v: e.target.value })} /><p className="sens" style={{ marginTop: 14 }}>Used only to check each school’s age rule for your admission year.</p></div>
  if (k === 'location') {
    const v = d.v; const s = p => up({ v: { ...v, ...p } })
    return <div><div className="grid2"><div className="field"><label className="f">City</label><input type="text" value={v.city} onChange={e => s({ city: e.target.value })} /></div><div className="field"><label className="f">Locality / area</label><input type="text" placeholder="e.g. Baner" value={v.locality} onChange={e => s({ locality: e.target.value })} /></div></div><div className="field" style={{ maxWidth: 240 }}><label className="f">PIN code (optional)</label><input type="text" inputMode="numeric" maxLength={6} value={v.pin} onChange={e => s({ pin: e.target.value.replace(/\D/g, '') })} /></div><p className="sens">An approximate area is enough. We do not need your exact address.</p></div>
  }
  if (k === 'alloc') {
    const sum = d.v.reduce((a, b) => a + (+b || 0), 0)
    const set1 = (i, val) => { const n = d.v.slice(); n[i] = Math.max(0, Math.min(100, Math.round(+val || 0))); up({ v: n }) }
    return <div>
      <div className="stack">{d.v.map((p, i) => <i key={i} style={{ width: p + '%', background: PALETTE[i % PALETTE.length] }} />)}</div>
      {o.map((x, i) => <div className="alloc-row" key={i}>
        <span className="lab"><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: PALETTE[i % PALETTE.length], marginRight: 8 }} />{clean(x)}</span>
        <input type="range" min="0" max="100" step="5" value={d.v[i]} onChange={e => set1(i, e.target.value)} />
        <input type="number" min="0" max="100" value={d.v[i]} onChange={e => set1(i, e.target.value)} />
      </div>)}
      <div className={'total' + (sum === 100 ? '' : ' bad')}><span>Total</span><span>{sum} / 100{sum !== 100 && ` (${sum < 100 ? 'add ' + (100 - sum) : 'remove ' + (sum - 100)})`}</span></div>
    </div>
  }
  if (k === 'rank') {
    const opts = o.filter(x => !/^not relevant/i.test(x))
    const toggle = x => up({ v: d.v.includes(x) ? d.v.filter(y => y !== x) : d.v.length < 2 ? [...d.v, x] : [d.v[0], x] })
    return <div><p className="muted small">Tap your first choice, then your second.</p><div className="opts">{opts.map(x => { const r = d.v.indexOf(x); return <button key={x} className={'opt' + (r >= 0 ? ' on' : '')} onClick={() => toggle(x)}>{r >= 0 ? <span className="rk">{r + 1}</span> : <span className="mk" />}<span>{x}</span></button> })}</div></div>
  }
  if (k === 'shortlist') return <div>
    <div className="field"><label className="f">School names or areas</label><textarea rows={3} placeholder="Optional. Leave blank if you have none yet." value={d.v.text} onChange={e => up({ v: { ...d.v, text: e.target.value } })} /></div>
    <div className="field" style={{ maxWidth: 280 }}><label className="f">What should we do with them?</label><select value={d.v.intent} onChange={e => up({ v: { ...d.v, intent: e.target.value } })}><option>Include</option><option>Exclude</option><option>Compare</option><option>Not decided</option></select></div></div>
  const multi = k === 'multi', max = maxOf(q), vals = multi ? d.v : [d.v]
  const toggle = x => multi ? up({ v: d.v.includes(x) ? d.v.filter(y => y !== x) : d.v.length < max ? [...d.v, x] : d.v }) : up({ v: x })
  const textOpt = o.find(x => needsText(x) && vals.includes(x))
  return <div>
    {multi && <p className="muted small">{max < 99 ? `Choose up to ${max}.` : 'Choose all that apply.'}{max < 99 && ` (${d.v.length} chosen)`}</p>}
    {q.id === 'D07' && <p className="sens">Optional. If you choose “contact me privately”, a counsellor will follow up. We never ask for a diagnosis.</p>}
    <div className="opts">{o.map(x => <button key={x} className={'opt' + (multi ? ' multi' : '') + (vals.includes(x) ? ' on' : '')} onClick={() => toggle(x)}><span className="mk" /><span>{clean(x)}</span></button>)}</div>
    {textOpt && <div className="field" style={{ marginTop: 14 }}><label className="f">{/custom/i.test(textOpt) ? 'Annual amount in ₹' : 'Please specify'}</label><input type={/custom/i.test(textOpt) ? 'number' : 'text'} value={d.extra || ''} onChange={e => up({ extra: e.target.value })} /></div>}
  </div>
}

function Review({ fam, qs, modStats, jump, back, finish }) {
  const skipped = qs.filter(q => fam.answers[q.id]?.miss === 'skipped' || !fam.answers[q.id])
  return <div className="card qcard">
    <div className="qid">Almost there</div>
    <h2>Review and get your report</h2>
    <p className="muted">{qs.length - skipped.length} of {qs.length} answered. Skipped questions are kept as “not answered”, never guessed. They lower the confidence of your report, so answer any you can.</p>
    {skipped.length > 0 && <div style={{ margin: '16px 0' }}>{skipped.map(q => <div key={q.id} style={{ display: 'flex', gap: 10, padding: '9px 0', borderBottom: '1px solid var(--line)', fontSize: '.9rem' }}><b style={{ width: 36 }}>{q.id}</b><span style={{ flex: 1 }}>{q.text}</span><button className="link small" onClick={() => jump(q.id)}>Answer</button></div>)}</div>}
    <div className="qfoot"><button className="btn ghost" onClick={back}>Back</button><button className="btn amber" onClick={finish}>Generate my report</button></div>
  </div>
}
