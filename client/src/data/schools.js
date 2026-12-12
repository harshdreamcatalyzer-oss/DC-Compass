// FICTIONAL sample schools for the demo. Not real data, not real ratings.
const r = (pedagogy, language, pastoral, enrichment, pathway, culture) => ({ pedagogy, language, pastoral, enrichment, pathway, culture })
const base = { formats: ['Day school'], commLanguages: ['English', 'Marathi'], sessions: ['2027–28', '2028–29'], minAge: 6, cutoffMonth: 7, cutoffDay: 31, ageVerified: true, safetyVerified: true, recognised: true, inclusion: false, transportAvail: true, partner: false, demo: true, lastVerified: '2026-11-20' }

export const SAMPLE_SCHOOLS = [
  { ...base, id: 's1', name: 'Riverbend Learning Campus', campus: 'Baner', locality: 'Baner', curriculum: 'CUR-CBSE', instruction: 'English, with Hindi & Marathi as subjects',
    pedagogy: 'Sequenced lessons with daily guided practice, plus a weekly project hour.', ratio: '1:26',
    tuition: 165000, otherFees: 25000, transport: 30000, feeYear: '2026–27', inclusion: true, partner: true,
    ratings: r(4, 3, 4, 3, 4, 3), notes: 'Partner school: shown with a badge, scored like any other.' },
  { ...base, id: 's2', name: 'Lakeview International School', campus: 'Hinjewadi', locality: 'Hinjewadi', curriculum: 'CUR-IB-PYP', instruction: 'English; Hindi and Marathi taught as languages',
    pedagogy: 'Inquiry units across subjects; children explain and present their thinking.', ratio: '1:18',
    tuition: 480000, otherFees: 60000, transport: 55000, feeYear: '2026–27', formats: ['Day school', 'Day school with extended care'], commLanguages: ['English', 'Hindi'],
    ratings: r(3, 4, 4, 5, 5, 4), inclusion: true },
  { ...base, id: 's3', name: 'Sahyadri Primary School', campus: 'Kothrud', locality: 'Kothrud', curriculum: 'CUR-MH', instruction: 'Marathi, with English as a second language',
    pedagogy: 'Textbook-led learning with regular oral practice and short written work.', ratio: '1:32',
    tuition: 48000, otherFees: 12000, transport: 18000, feeYear: '2026–27', commLanguages: ['Marathi', 'Hindi'],
    ratings: r(3, 5, 3, 2, 2, 4) },
  { ...base, id: 's4', name: 'Greenfield Cambridge Academy', campus: 'Wakad', locality: 'Wakad', curriculum: 'CUR-CAM-PRIMARY', instruction: 'English',
    pedagogy: 'Stage-based English, maths and science with project work; termly portfolio reports.', ratio: '1:20',
    tuition: 285000, otherFees: 40000, transport: 45000, feeYear: '2026–27', formats: ['Day school', 'Day school with extended care'], commLanguages: ['English', 'Hindi', 'Marathi'],
    ratings: r(4, 3, 3, 4, 4, 4) },
  { ...base, id: 's5', name: 'Little Oak ICSE School', campus: 'Aundh', locality: 'Aundh', curriculum: 'CUR-CISCE', instruction: 'English; Hindi and Marathi as subjects',
    pedagogy: 'Broad early-primary curriculum with strong English and arts.', ratio: '1:24',
    tuition: 215000, otherFees: 30000, transport: 35000, feeYear: '2026–27', ageVerified: false,
    ratings: r(3, 3, 4, 5, 3, null) },
  { ...base, id: 's6', name: 'Orchard Hill School', campus: 'Viman Nagar', locality: 'Viman Nagar', curriculum: 'CUR-CBSE', instruction: 'English',
    pedagogy: 'Activity-based early years leading into structured Class 1–2 foundations.', ratio: '1:22',
    tuition: 190000, otherFees: 20000, transport: 40000, feeYear: '2026–27', formats: ['Day school', 'Day boarding'],
    ratings: r(null, 4, null, 3, 3, null) },
  { ...base, id: 's7', name: 'Northgate Public School', campus: 'Hadapsar', locality: 'Hadapsar', curriculum: 'CUR-CBSE', instruction: 'English',
    pedagogy: 'Not yet reviewed.', ratio: '—', tuition: 140000, otherFees: 15000, transport: 25000, feeYear: '2026–27',
    safetyVerified: false, ratings: r(null, null, null, null, null, null), notes: 'Used to show a school removed by the safety check.' },
]
