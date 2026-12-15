import test from 'node:test'
import assert from 'node:assert/strict'
import { assertPublicWebUrl, discoverWithTavily, normalizeFacts } from './core.js'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const testDir = path.dirname(fileURLToPath(import.meta.url))

test('rejects local and private source URLs', async () => {
  await assert.rejects(assertPublicWebUrl('http://127.0.0.1/'), /private or reserved/i)
  await assert.rejects(assertPublicWebUrl('http://localhost/admin'), /private or local/i)
  await assert.rejects(assertPublicWebUrl('http://[::1]/'), /private or reserved/i)
  await assert.rejects(assertPublicWebUrl('http://192.0.2.10/'), /private or reserved/i)
  await assert.rejects(assertPublicWebUrl('https://school.example:8443/'), /non-standard web ports/i)
  await assert.rejects(assertPublicWebUrl('file:///etc/passwd'), /HTTP\(S\)/i)
})

test('allows globally routable IPv6 source URLs', async () => {
  const url = await assertPublicWebUrl('https://[2606:4700:4700::1111]/')
  assert.equal(url.hostname, '[2606:4700:4700::1111]')
})

test('requires every extracted school fact to have an exact source quote', () => {
  const facts = normalizeFacts({
    facts: [{ field: 'tuition', value: '₹1,20,000', quote: 'Annual tuition fee: ₹1,20,000' }],
  }, 'Admissions 2027. Annual tuition fee: ₹1,20,000.', 'https://school.example/fees')
  assert.deepEqual(facts, [{
    field: 'tuition',
    value: '₹1,20,000',
    quote: 'Annual tuition fee: ₹1,20,000',
    sourceUrl: 'https://school.example/fees',
  }])
})

test('rejects unsupported fields and fabricated evidence', () => {
  assert.throws(() => normalizeFacts({
    facts: [{ field: 'safetyVerified', value: 'true', quote: 'The school is safe.' }],
  }, 'Nothing about safety here.', 'https://school.example'), /invalid field|verified/i)
  assert.throws(() => normalizeFacts({
    facts: [{ field: 'tuition', value: '₹1,20,000', quote: '₹1,20,000' }],
  }, 'No fee was listed.', 'https://school.example'), /could not be verified/i)
})

test('Tavily discovery maps search results and ignores non-web URLs', async () => {
  const originalFetch = globalThis.fetch
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options, body: JSON.parse(options.body) }
    return {
      ok: true,
      json: async () => ({
        results: [
          { title: 'School', url: 'https://school.example/', content: 'Official school page.' },
          { title: 'Invalid', url: 'javascript:alert(1)', content: 'Ignore me.' },
        ],
      }),
    }
  }
  try {
    const results = await discoverWithTavily('Pune', 'test-key')
    assert.equal(request.url, 'https://api.tavily.com/search')
    assert.equal(request.options.method, 'POST')
    assert.equal(request.body.api_key, 'test-key')
    assert.equal(request.body.query, 'schools in Pune, India official website')
    assert.equal(request.body.max_results, 20)
    assert.deepEqual(results, [{
      title: 'School',
      url: 'https://school.example/',
      snippet: 'Official school page.',
    }])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('Tavily discovery reports missing credentials and provider errors', async () => {
  await assert.rejects(discoverWithTavily('Pune', ''), /TAVILY_API_KEY is not configured/)
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: false, status: 429 })
  try {
    await assert.rejects(discoverWithTavily('Pune', 'test-key'), /Tavily Search returned HTTP 429/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('Section C v3.0 contains exactly C01-C10 with max-two multi-select limits', () => {
  const questionsPath = path.join(testDir, '..', 'client', 'src', 'data', 'questions.json')
  const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf8'))
  const c = questions.filter(q => q.m === 'C')
  assert.deepEqual(c.map(q => q.id), ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10'])
  assert.ok(c.every(q => q.questionVersion === 'v3.0'))
  assert.ok(c.every(q => q.optionIds?.length === q.options.length))
  for (const id of ['C06', 'C09', 'C10']) {
    const q = c.find(item => item.id === id)
    assert.match(q.type, /max 2/)
  }
})
