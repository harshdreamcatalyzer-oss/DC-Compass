import 'dotenv/config'
import express from 'express'
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { pool, query } from './db.js'
import { assertPublicWebUrl, discoverWithTavily, extractWithOpenRouter, fetchReadablePage } from './core.js'

const app = express()
const port = Number(process.env.PORT || 3001)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
app.disable('x-powered-by')
app.use(express.json({ limit: '20kb' }))

app.get('/api/health', async (_req, res) => {
  await query('SELECT 1')
  res.json({ ok: true })
})

app.use('/api/admin', (req, res, next) => {
  const expected = process.env.ADMIN_API_TOKEN
  const supplied = req.get('x-admin-token') || ''
  if (!expected) return res.status(503).json({ error: 'ADMIN_API_TOKEN is not configured.' })
  const a = Buffer.from(expected)
  const b = Buffer.from(supplied)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return res.status(401).json({ error: 'Admin API token is invalid.' })
  next()
})

app.post('/api/admin/discover', async (req, res) => {
  const city = typeof req.body.city === 'string' ? req.body.city.trim() : ''
  if (!city || city.length > 100) return res.status(400).json({ error: 'Enter a city name (up to 100 characters).' })
  const results = await discoverWithTavily(city, process.env.TAVILY_API_KEY)
  const saved = []
  for (const result of results) {
    await assertPublicWebUrl(result.url)
    const id = randomUUID()
    const urlHash = createHash('sha256').update(result.url).digest()
    await query(
      `INSERT INTO school_candidates (id, city, title, url, url_hash, snippet, facts)
       VALUES (?, ?, ?, ?, ?, ?, JSON_ARRAY())
       ON DUPLICATE KEY UPDATE title = ?, snippet = ?, updated_at = CURRENT_TIMESTAMP`,
      [id, city, result.title, result.url, urlHash, result.snippet, result.title, result.snippet],
    )
    const rows = await query(
      `SELECT id, city, title, url, snippet, status, facts, error, discovered_at
       FROM school_candidates WHERE city = ? AND url_hash = ?`,
      [city, urlHash],
    )
    saved.push(rows[0])
  }
  res.json({ candidates: saved })
})

app.get('/api/admin/candidates', async (req, res) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : ''
  const status = typeof req.query.status === 'string' ? req.query.status : ''
  const values = []
  const where = []
  if (city) { values.push(city); where.push('LOWER(city) = LOWER(?)') }
  if (['discovered', 'extracted', 'reviewed', 'rejected'].includes(status)) {
    values.push(status); where.push('status = ?')
  }
  const rows = await query(
    `SELECT id, city, title, url, snippet, status, facts, error, discovered_at, updated_at
     FROM school_candidates ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY discovered_at DESC LIMIT 100`,
    values,
  )
  res.json({ candidates: rows })
})

app.post('/api/admin/candidates/:id/extract', async (req, res) => {
  if (!UUID.test(req.params.id)) return res.status(400).json({ error: 'Candidate ID is invalid.' })
  const found = await query('SELECT * FROM school_candidates WHERE id = ?', [req.params.id])
  if (!found.length) return res.status(404).json({ error: 'Candidate not found.' })
  if (!['discovered', 'extracted'].includes(found[0].status)) {
    return res.status(409).json({ error: 'This candidate is already reviewed or rejected.' })
  }
  try {
    const page = await fetchReadablePage(found[0].url)
    const facts = await extractWithOpenRouter(page, {
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL,
    })
    await query(
      `UPDATE school_candidates
       SET title = ?, url = ?, url_hash = ?, facts = ?, status = 'extracted', error = NULL
       WHERE id = ?`,
      [
        page.title || found[0].title,
        page.sourceUrl,
        createHash('sha256').update(page.sourceUrl).digest(),
        JSON.stringify(facts),
        req.params.id,
      ],
    )
    const rows = await query(
      `SELECT id, city, title, url, snippet, status, facts, error, discovered_at, updated_at
       FROM school_candidates WHERE id = ?`,
      [req.params.id],
    )
    res.json({ candidate: rows[0] })
  } catch (error) {
    await query(
      'UPDATE school_candidates SET error = ? WHERE id = ?',
      [String(error.message || error).slice(0, 1000), req.params.id],
    )
    throw error
  }
})

app.patch('/api/admin/candidates/:id', async (req, res) => {
  if (!UUID.test(req.params.id)) return res.status(400).json({ error: 'Candidate ID is invalid.' })
  const status = req.body.status
  if (!['reviewed', 'rejected'].includes(status)) return res.status(400).json({ error: 'Status must be reviewed or rejected.' })
  const [update] = await pool.execute(
    `UPDATE school_candidates SET status = ?
     WHERE id = ? AND (? <> 'reviewed' OR status = 'extracted')`,
    [status, req.params.id, status],
  )
  const rows = await query(
    `SELECT id, city, title, url, snippet, status, facts, error, discovered_at, updated_at
     FROM school_candidates WHERE id = ?`,
    [req.params.id],
  )
  if (!rows.length || (status === 'reviewed' && update.affectedRows === 0)) {
    return res.status(409).json({ error: 'Extract and review the source before marking it reviewed.' })
  }
  res.json({ candidate: rows[0] })
})

app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(502).json({ error: error.message || 'The school data request failed.' })
})

app.listen(port, () => console.log(`School data API listening on http://localhost:${port}`))
