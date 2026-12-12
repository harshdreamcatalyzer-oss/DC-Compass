# DC School Compass: demo build

Static React app. No server, no database. Everything is stored in the visitor's browser (localStorage), so it deploys free on Netlify.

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

## Deploy on Netlify
- Drag-and-drop: open app.netlify.com/drop and drop the `client/dist` folder, or
- Git: push this folder, Netlify reads `netlify.toml` (build `npm run build`, publish `client/dist`).

## Where things are
    client/src/data/questions.json   the 48 questions (from Asset 1 v2.0)
    client/src/data/schools.js       7 FICTIONAL sample schools and their ratings
    client/src/data/meta.js          modules, domains, curricula, rating labels
    client/src/logic.js              hard filters, demo fit score, confidence, visit checklist
    client/src/pages/*               Landing, Auth, ParentHome, Questionnaire, Report, Admin*
    client/src/styles.css            all styling

## What is real vs demo
- Real: the 48 questions and formats, explicit "skipped / not observed" handling, hard filters (safety gate, admission year, age rule, budget + stretch rule, format, parent-communication language, must-haves), C25 weights.
- Demo only: school data and ratings (fictional); the "demo fit" number (a weighted average of admin ratings using the family's C25 split, not a validated score); no commute filter (needs route times); logins and storage.
- Not built: database, real auth, second-parent mode (by decision: one shared account), evidence matrix for curricula, counsellor workflow.
