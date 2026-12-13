# EduFlow — offline education management (Android)

Expo React Native + TypeScript + SQLite. Fully offline. Built on the DarziHub foundation (licensing, local SQLite, PIN lock, backup crypto, APK workflow).

## What it does
Students & admission · classes / courses / batches · attendance · fees (plans, installments, discounts, scholarships, receipts, dues) · exams & report cards · staff & salary · income / expenses · homework · announcements · events · certificates · promotion · reports (PDF / CSV) · backup & restore.

The **business type** chosen at first start (School, Academy, Coaching Centre, Tuition Centre, Computer Institute, Language Institute, Custom) sets terminology, modules, admission fields, fee plan, attendance rules, grading and dashboard. All of it stays editable in *More → Settings*.

## Architecture (where things live)
| Folder | Purpose |
|---|---|
| `src/config/` | **Configuration engine**: `templates.ts` (7 templates as plain data), `modules.ts` (module registry + dependencies, quick actions, reports), `engine.ts` (build / normalize / switch config, selectors). No screen checks "is this a school?" — they ask the resolved config. |
| `src/services/` | Pure business logic, no DB / UI: `fees.ts`, `exams.ts`, `attendance.ts`, `reportBuilders.ts`. |
| `src/db/` | SQLite schema + migrations (`schema.ts`), one repository per area, generic validated backup / restore (`backup.ts`). |
| `src/license/` | **Licensing (unchanged from DarziHub)**: Ed25519 signed, device-bound, trial, Hub kill-switch. |
| `src/ui/`, `src/screens/` | Design system (`kit.tsx`, lavender theme in `lib/theme.ts`) and shared screens. |
| `src/app/` | expo-router screens. Tabs: Home · Students · Attendance · Finance · More. |
| `tests/` | `npm test` — licensing, config engine, database, fees, exams, backup, documents. |

### Adding a business type
Add an entry to `TEMPLATES` in `src/config/templates.ts` and its id to `TemplateId` + `TEMPLATE_ORDER`. `tests/config.test.ts` checks every template automatically.

### Changing the database
Append a new SQL string to `MIGRATIONS` in `src/db/schema.ts` (never edit an old one). If you add a table, add it to `TABLES` (dependency order) so backup / restore covers it.

## Licensing (important)
* Project code `eduflow`; the **public** key is in `src/license/config.ts`.
* The **private** key and Hub registration JSON are NOT in this repo (`.license/` is git-ignored). Keep `eduflow.keys.json` safe — without it no new licenses can be issued. Paste `eduflow.project.json` into the License Hub to register the project.
* Features that licenses can switch on / off: see `src/license/permissions.json` (fees.collect, fees.plans, exams.results, staff.payroll, finance.reports, extras.manage, print.documents, backup.export).
* Never remove or bypass `LicenseGate` in `src/app/_layout.tsx`.

## Build
GitHub → Actions → **Build Android APK** → Run workflow. It runs typecheck + tests, builds a release APK and publishes it as a release.
Locally: `npm install --legacy-peer-deps`, `npm run typecheck`, `npm test`, `npx expo start`.
