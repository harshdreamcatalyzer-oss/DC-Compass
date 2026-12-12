import Q from './questions.json'

export const QUESTIONS = Q
export const qById = Object.fromEntries(Q.map(q => [q.id, q]))

export const MODULES = {
  A: { title: 'About your family', blurb: 'A few practical details so we can look at the right schools, admission year and school formats.', time: '2 min' },
  B: { title: 'Your child, as you have seen them lately', blurb: 'Think about the last 3–6 months. These are observations, not tests. There are no right answers, and nothing here is used to label or grade your child. If you are not sure, choose “varies / not observed”.', time: '3 min' },
  C: { title: 'What matters to you in a school', blurb: 'These are trade-offs. For each one, assume the schools are equally safe, have good teachers and cost the same. Pick what you would genuinely choose, not what sounds ideal.', time: '8 min' },
  D: { title: 'Practical limits', blurb: 'Budget, travel and must-haves. We treat these as firm filters, never as preferences.', time: '3 min' },
}

export const DOMAINS = [
  { key: 'pedagogy', label: 'Teaching approach & foundations' },
  { key: 'language', label: 'Language provision' },
  { key: 'pastoral', label: 'Safety, pastoral & social-emotional care' },
  { key: 'enrichment', label: 'Arts, sport & enrichment' },
  { key: 'pathway', label: 'Later pathway flexibility' },
  { key: 'culture', label: 'Communication & school culture' },
]
// C25 option index -> campus domain
export const C25_TO_DOMAIN = ['pedagogy', 'pedagogy', 'language', 'pastoral', 'enrichment', 'pathway', 'culture']

export const RATING_LABELS = {
  0: 'Reviewed, no provision found',
  1: 'Limited documented provision',
  2: 'Developing provision',
  3: 'Established provision',
  4: 'Strong provision',
  5: 'Highly developed provision',
}

export const CURRICULA = [
  { id: 'CUR-CBSE', name: 'CBSE', kind: 'National board' },
  { id: 'CUR-CISCE', name: 'ICSE (CISCE)', kind: 'National council' },
  { id: 'CUR-MH', name: 'Maharashtra State Board', kind: 'State board' },
  { id: 'CUR-IB-PYP', name: 'IB Primary Years Programme', kind: 'International programme' },
  { id: 'CUR-CAM-PRIMARY', name: 'Cambridge Primary', kind: 'International programme' },
  { id: 'CUR-NIOS', name: 'NIOS', kind: 'Open schooling' },
]
export const curName = id => (CURRICULA.find(c => c.id === id) || {}).name || id

export const FORMATS = qById.A04.options.slice(0, 4)
export const SESSIONS = qById.A02.options
export const LANGS = ['Marathi', 'Hindi', 'English']
