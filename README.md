# DC School Compass: demo build

The parent-facing assessment is a static React demo; family answers and demo admin edits use browser localStorage. An optional Node/MySQL school research API provides a review queue for public school sources. Research candidates do not appear in parent reports.

## Logins (demo)
| Who | Email | Password |
|---|---|---|
| Parent (one shared family account) | parent@compass.demo | parent123 |
| Admin | admin@compass.demo | admin123 |

Parents can also create their own account on the login page. Passwords sit in localStorage: **demo only, not real security.**

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # output: client/dist

## School source discovery (local MVP)
1. Create a MySQL 8.0+ database and copy `.env.example` to `.env`.
2. Set `DATABASE_URL`, `ADMIN_API_TOKEN`, `TAVILY_API_KEY`, and `OPENROUTER_API_KEY`. Choose an OpenRouter model in `OPENROUTER_MODEL`. Keep these values server-side; never add them to frontend environment variables or commit `.env`.
   Use a `mysql://` connection URL. Set `MYSQL_SSL=require` if your provider requires TLS.
3. Run `npm run db:migrate` once.
4. In separate terminals run `npm run dev:api` and `npm run dev`.
5. Sign in as the demo admin, open **Discover sources**, enter the admin API token in the page, then search a city and extract facts for candidate pages.

The API searches with Tavily, checks the target website's `robots.txt`, fetches bounded public HTML pages, and asks OpenRouter for explicit facts with verbatim quotes. Candidates can be marked reviewed or rejected in MySQL. “Reviewed” only records human review: candidates are **not** published to parents, verified as safe/recognised, or used in reports. This deliberate review-only first milestone keeps unverified facts and LLM output out of school matching. The demo admin login itself is not real authentication; the research API separately requires `ADMIN_API_TOKEN`.

The frontend can still be deployed as a static Netlify site, but this API needs a Node host and a persistent MySQL service. Production setup also needs a same-origin API route or carefully restricted CORS configuration. Search and model providers may charge for use. Check provider terms and source-site terms before crawling; do not bypass access controls.

Run the API unit tests with `npm test`.

## Deploy on Netlify
- Drag-and-drop: open app.netlify.com/drop and drop the `client/dist` folder, or
- Git: push this folder, Netlify reads `netlify.toml` (build `npm run build`, publish `client/dist`).

## Where things are
    client/src/data/questions.json   the versioned assessment question bank
    client/src/data/schools.js       7 FICTIONAL sample schools and their ratings
    client/src/data/meta.js          modules, domains, curricula, rating labels
    client/src/logic.js              hard filters, demo fit score, confidence, visit checklist
    client/src/pages/*               Landing, Auth, ParentHome, Questionnaire, Report, Admin*
    client/src/styles.css            all styling

## What is real vs demo
- Real: assessment questions and formats, including Section C v3.0 (exactly C01-C10), explicit "skipped / not observed" handling, hard filters (safety gate, admission year, age rule, budget + stretch rule, format, parent-communication language, must-haves), and source discovery/evidence-backed extraction API (requires credentials and MySQL).
- Demo only: school data and ratings (fictional); the "demo fit" number is illustrative and not a validated score. Section C priorities are not converted into a 0-100 match score or a universal board ranking; no commute filter (needs route times); logins and storage.
- Not built: publishing verified research candidates into parent reports, production authentication, second-parent mode (by decision: one shared account), evidence matrix for curricula, counsellor workflow.
