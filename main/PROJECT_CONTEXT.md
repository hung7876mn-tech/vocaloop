# Project Context - VocabLoop

Last updated: February 23, 2026

## 1. Project Overview
- Monorepo with 3 apps:
- `BE/`: NestJS API + PostgreSQL
- `FE/`: User-facing React + Vite app
- `ADMIN/`: Admin React + Vite app

Main goal: vocabulary learning with SRS, game modes, onboarding, and gamification (streak/XP/coins/Ponyo assistant).

## 2. Tech Stack
- Backend: NestJS 10, TypeORM, PostgreSQL, JWT auth
- Frontend: React 18, React Router 6, Axios, Vite 5
- Admin: React 18, React Router 6, Axios, Vite 5

## 3. Backend Domain Modules (`BE/src`)
- `auth/`: register/login/JWT guard + strategy
- `users/`: user profile + skill snapshots
- `dashboard/`: home stats aggregation
- `vocabulary-sets/`: CRUD sets
- `vocabularies/`: vocab CRUD, learning path, AI/LLM processing, static word datasets
- `games/`: game progress/history
- `ponyo/`: daily coach + feedback logic

## 4. Frontend Structure (`FE/src`)
- `App.jsx`: route map, private route, responsive sidebar/mobile nav orchestration
- `pages/`: core screens (`Home`, `Vocabularies`, `VocabularySets`, game pages, onboarding, score conversion, etc.)
- `components/`: shared UI (header, sidebar, modals, Ponyo studio, result modals)
- `styles/`: global + feature CSS (`index.css`, `styles/responsive.css`, gamification styles)
- `services/api.js`: Axios client + API service wrappers

## 5. Runtime Ports
- API: `http://localhost:3000`
- FE: `http://localhost:5173`
- ADMIN: `http://localhost:5174`

## 6. Current UX/Responsive Notes
Original behavior before this update had mobile breakpoints, but several key screens still broke due to:
- many inline desktop-first styles in `Vocabularies.jsx`
- header density on small screens
- horizontal overflow in data-heavy areas (vocab list/table-like layouts)
- inconsistent small-screen handling in home dashboard and set pages

## 7. Responsive + Design Adjustments Applied (this update)
- Added dedicated page stylesheet: `FE/src/pages/Vocabularies.css`
- Updated `FE/src/pages/Vocabularies.jsx` to attach stable class hooks for responsive control
- Strengthened global mobile rules in `FE/src/styles/responsive.css`:
  - global overflow safety
  - header compaction on tablet/mobile
  - home dashboard + learning path responsiveness
  - vocabulary set tabs/cards behavior on small screens
  - score table horizontal scroll handling
  - onboarding button/grid behavior on mobile
- Refined `FE/src/pages/VocabularySets.css`:
  - multi-line card titles
  - mobile tab scrolling
  - tighter small-screen card/layout behavior

## 8. Suggested Next Steps
- Add visual regression checks for key breakpoints: `1024`, `768`, `480`, `390` px
- Consider splitting heavy inline-style pages (`Home.jsx`, `Vocabularies.jsx`) into smaller presentational components
- Add an internal design token file (spacing/type scale) to avoid drift across pages
