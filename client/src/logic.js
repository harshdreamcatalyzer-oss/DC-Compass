import { QUESTIONS, qById, DOMAINS } from './data/meta'

export const DEMO_SCORE_NOTE = 'Demo score: illustrative only. Ratings are sample data and the method is not yet validated.'

// ---------- which questions are shown ----------
export function visibleQuestions(ans) {
  return QUESTIONS
}
const idx = (id, v) => qById[id].options.indexOf(v)

// ---------- missingness (explicit, never imputed) ----------
export function missingFrom(q, value) {
  if (q.type.startsWith('Multi') || typeof value !== 'string') return null
  if (/^(not observed|response varies|routine varies|varies)/i.test(value)) return /^not observed/i.test(value) ? 'not_observed' : 'varies'
  if (/^prefer not/i.test(value)) return 'prefer_not_to_disclose'
  if (/^(unsure|not sure|i am unsure|need more detail|i would not choose|not relevant)/i.test(value)) return 'unsure'
  return null
}
export const isAnswered = a => a && !a.miss
export function coverage(ans) {
  const vis = visibleQuestions(ans).filter(q => q.required || ans[q.id])
  const eligible = vis.filter(q => !['not_applicable'].includes(ans[q.id]?.miss))
  const answered = eligible.filter(q => isAnswered(ans[q.id]))
  return { answered: answered.length, eligible: eligible.length, pct: eligible.length ? Math.round((answered.length / eligible.length) * 100) : 0 }
}

// ---------- family inputs ----------
export function budgetMax(ans) {
  const a = ans.D01; if (!a || a.miss) return null
  const o = qById.D01.options, i = o.indexOf(a.v)
  if (i === 6) { const n = Number(a.extra); return n > 0 ? n : null }
  return [75000, 150000, 250000, 400000, 600000, Infinity][i] ?? null
}
export function familyWeights(ans) {
  const w = Object.fromEntries(DOMAINS.map(d => [d.key, 0]))
  DOMAINS.forEach(d => (w[d.key] = 1 / DOMAINS.length))
  return { w, equal: true }
}
export function ageOnCutoff(dob, session, s) {
  if (!dob || !session) return null
  const y = parseInt(session, 10); if (!y) return null
  const d = new Date(dob), c = new Date(y, s.cutoffMonth - 1, s.cutoffDay)
  let age = c.getFullYear() - d.getFullYear()
  if (c.getMonth() < d.getMonth() || (c.getMonth() === d.getMonth() && c.getDate() < d.getDate())) age--
  return age
}

// ---------- Stage 1: hard filters. Stage 2: demo fit. ----------
export function allIn(s) { return (Number(s.tuition) || 0) + (Number(s.otherFees) || 0) }

export function runMatch(ans, schools) {
  const max = budgetMax(ans)
  const d04 = idx('D04', ans.D04?.v)
  const dob = ans.A01?.v, session = ans.A02?.v
  const formats = ans.A04?.v || []
  const openFormat = !formats.length || formats.includes('Open to discussing options')
  const needLangs = (ans.D05?.v || []).filter(l => ['Marathi', 'Hindi', 'English'].includes(l))
  const must = ans.D06?.v || []
  const { w, equal } = familyWeights(ans)

  const eligible = [], stretch = [], excluded = []
  let hiddenOver = 0

  schools.forEach(s => {
    const why = []
    if (!s.safetyVerified || !s.recognised) why.push('Baseline safety or recognition is not verified. This check applies to every school.')
    if (session && !session.startsWith('Other') && !s.sessions.includes(session)) why.push(`No admissions listed for ${session}.`)

    let ageStatus = 'Check with the school'
    const age = ageOnCutoff(dob, session, s)
    if (age != null && s.minAge) {
      const ok = age >= s.minAge
      if (s.ageVerified) { ageStatus = ok ? 'Eligible under the verified rule' : 'Not eligible'; if (!ok) why.push(`Child would be ${age} on the cut-off date; this campus needs ${s.minAge}.`) }
      else ageStatus = ok ? 'Likely eligible, confirm with the school' : 'May not be eligible, confirm with the school'
    }

    if (!openFormat && !s.formats.some(f => formats.includes(f))) why.push('Offers none of the school formats you would consider.')
    const missingLang = needLangs.filter(l => !s.commLanguages.includes(l))
    if (missingLang.length) why.push(`Cannot yet communicate with parents in ${missingLang.join(', ')}.`)
    if (must.includes('Transport available') && !s.transportAvail) why.push('No school transport (you marked transport as a must-have).')
    if (must.includes('Specific accessibility or learning support') && !s.inclusion) why.push('No verified accessibility or learning support (you marked it a must-have).')

    const cost = allIn(s)
    let overBudget = false
    if (max != null && cost > max) {
      overBudget = true
      if (d04 === 1 && cost <= max * 1.1) { /* within small stretch */ }
      else if (d04 === 2) { /* shown separately */ }
      else if (d04 === 3) { hiddenOver++; return }
      else why.push(`All-in fee ₹${cost.toLocaleString('en-IN')} is above your ₹${max.toLocaleString('en-IN')} ceiling.`)
    }
    if (why.length) return excluded.push({ s, why })

    // Stage 2: categorical demo evidence only. Section C priorities are discussed separately and do not create a numeric match score.
    let num = 0, den = 0, assessedW = 0
    DOMAINS.forEach(d => { const v = s.ratings[d.key]; if (v != null) { num += w[d.key] * (v / 5); den += w[d.key]; assessedW += w[d.key] } })
    const fit = den > 0 ? Math.round((num / den) * 100) : null
    const evidencePct = Math.round(assessedW * 100)
    const item = { s, fit, evidencePct, ageStatus, cost, overBudget }
    ;(overBudget && d04 === 2 ? stretch : eligible).push(item)
  })
  const byFit = (a, b) => (b.fit ?? -1) - (a.fit ?? -1)
  eligible.sort(byFit); stretch.sort(byFit)
  return { eligible, stretch, excluded, hiddenOver, weights: w, equalWeights: equal, budget: max }
}

export function confidence(cov, item) {
  const e = item.evidencePct
  if (cov.pct >= 90 && e >= 80) return 'High'
  if (cov.pct >= 65 && e >= 50) return 'Moderate'
  return 'Limited'
}

// ---------- parent-facing narrative bits ----------
export const VISIT_PROMPTS = [
  'Ask a child to explain how they got an answer, and watch whether the teacher prompts them to.',
  'Ask for an example where children apply an idea to something new.',
  'Watch whether children ask questions and how the teacher responds to them.',
  'Ask to see work samples that show a child revising and improving.',
  'Ask how teacher feedback explains mistakes, not just marks them.',
  'Ask for an example project that connects two or more subjects.',
]
export function visitChecklist(ans, item) {
  const picks = (ans.C09?.v || []).map(o => qById.C09.options.indexOf(o)).filter(i => i >= 0).map(i => VISIT_PROMPTS[i])
  const gaps = DOMAINS.filter(d => item.s.ratings[d.key] == null).map(d => `We have not yet assessed “${d.label}” at this campus. Ask the school about it.`)
  return [
    ...picks,
    `Confirm the Class 1 age cut-off for ${ans.A02?.v || 'your session'}${item.s.ageVerified ? '' : ' (not yet verified by us)'}.`,
    'Ask for the written fee schedule and every compulsory charge: transport, meals, books, uniforms, deposits.',
    ...gaps,
  ]
}

// ---------- sample family for instant demo ----------
export function sampleAnswers() {
  const A = {}
  QUESTIONS.forEach(q => {
    const o = q.options
    if (q.type === 'Date' || q.type === 'Location' || q.type.startsWith('Allocation') || q.type.startsWith('Rank')) return
    if (q.type.startsWith('Multi')) A[q.id] = { v: [o[0]] }
    else A[q.id] = { v: o[Math.min(1, o.length - 1)] }
  })
  const pick = (id, i) => ({ v: qById[id].options[i] })
  Object.assign(A, {
    A01: { v: '2021-02-10' }, A02: pick('A02', 0),
    A03: { v: { city: 'Pune', locality: 'Baner', pin: '411045' } },
    A04: { v: [qById.A04.options[0], qById.A04.options[1]] }, A05: pick('A05', 2),
    B03: { v: ['Marathi', 'English'] }, B04: { v: [qById.B04.options[0], qById.B04.options[3]] },
    C08: { v: qById.C08.options[0] },
    C09: { v: [qById.C09.options[0], qById.C09.options[3]] },
    C10: { v: [qById.C10.options[0], qById.C10.options[1]] },
    D01: pick('D01', 3), D02: pick('D02', 1), D03: pick('D03', 1), D04: pick('D04', 2),
    D05: { v: ['English'] }, D06: { v: [qById.D06.options[0], qById.D06.options[1], qById.D06.options[7]] },
    D07: pick('D07', 0),
  })
  Object.keys(A).forEach(k => { if (!A[k].miss) { const q = qById[k]; const m = missingFrom(q, A[k].v); if (m) A[k].miss = m } })
  Object.keys(A).filter(k => k.startsWith('C')).forEach(k => {
    const q = qById[k]
    if (!A[k].miss && A[k].v) {
      const values = Array.isArray(A[k].v) ? A[k].v : [A[k].v]
      A[k].optionIds = values.map(v => q.optionIds[q.options.indexOf(v)]).filter(Boolean)
      A[k].questionVersion = q.questionVersion
      A[k].answeredAt = new Date().toISOString()
    }
  })
  return A
}
