# Sabbaq (سبّاق, formerly Quizate) — project brief

Read this first in every session and keep it current. Update it whenever a decision changes.

The product is **Sabbaq** (سبّاق), formerly the working name "Quizate"; the repo and subdomain stay "quizate" until
the owner confirms. The product name lives in one constant, `PRODUCT` in
`packages/shared/src/product.ts`; never type it anywhere else in code or UI strings.

## Product

Free, 13+ (guardian consent for 13-17; cash prizes 18+ only), Arabic-first (then English, then Urdu) 1v1 trivia game for Saudi Arabia. Two players are matched
(nearest first, then nationwide), answer the same 10 questions under a server timer, and earn points. A monthly
leaderboard ranks qualified players. An engagement layer (XP levels, ranked ladder, daily loop, Mirror Challenge,
later clubs and team modes) drives retention. Revenue: sponsored questions/campaigns, ads, corporate SaaS. Cash prizes
(top 10 of Classic 1v1, SAR 55,000/month by default) are BUILT but DISABLED behind a feature flag until legal
clearance.

Source of truth: `docs/BRD.md` (v1.1), `docs/REGULATORY.md`, `docs/ENGAGEMENT.md`. Cite BR-/FR-/NFR- IDs in commits,
PR descriptions and tests. BRD section 8 lists the owner's open decisions; until one is closed, build the default as
configuration and do not invent values the documents do not give.

The build runs prompt by prompt from `docs/BUILD_PROMPTS.md`, one branch per prompt (`prompt-NN-<topic>`). The prompts
predate BRD v1.1: where they conflict (for example Prompt 3's phone-only sign-up and under-13 rule), BRD v1.1 and this
file win.

## Stack

- Monorepo: pnpm workspaces + Turborepo
- `apps/api`: NestJS (TypeScript strict), modular monolith, REST + WebSocket (socket.io)
- `apps/admin`: Next.js (App Router), Tailwind, RTL-first, admin + sponsor portals
- `apps/mobile`: Flutter (stable), Riverpod, go_router; locales ar (default), en, ur; RTL for ar/ur
- `apps/web`: the web sample version (see "Web demo")
- `packages/shared`: shared TS types, zod schemas, error codes; `packages/game`: game rules shared by web and API
- PostgreSQL 16 + PostGIS; Prisma for schema/migrations, raw SQL for geo queries
- Redis 7: matchmaking queues, sessions, leaderboards (sorted sets), rate limits, BullMQ jobs
- Object storage: S3-compatible (RustFS locally; see stack decisions)
- Tests: Vitest (api, admin, web, packages), Playwright (admin, web), flutter_test; k6 for load
- Local: docker compose. Deploy: containers, Saudi cloud region, Terraform (provider-neutral)

## Architecture rules (do not break)

1. The server is authoritative for timing, answers, scoring, ratings, eligibility and prizes. Never trust
   client-sent scores or timestamps.
2. Score, points, XP, coin and prize records are append-only ledgers. Corrections are new entries with reason, actor
   and approver. No UPDATE/DELETE on ledger tables.
3. All writes that move points, XP, coins or money are idempotent and transactional.
4. Every business default in BRD sections 3-4 and `docs/ENGAGEMENT.md` is configuration (config table + cache), not a
   constant in code. Changes are audited.
5. Feature flag `prizes.enabled` defaults to false in every environment. Prize endpoints must refuse to activate a
   campaign without an attached legal approval record. Never change this.
6. No in-app wallet, stored value, purchasable points or coins, paid attempts, paid entry or paid random rewards.
   Coins are earned only: never bought, gifted, traded, cashed or used as an entry fee. Points and XP have no cash
   value.
7. Age (owner decision, 15 Nov 2026): anyone 13+ with a Saudi mobile number (OTP) and a declared date of birth can
   sign up; under 13 is refused. Players aged 13-17 are `age_group='youth'` and play only once a guardian has
   consented (OTP to the guardian's mobile, consent record kept). Cash prizes only for ID-verified players aged 18+
   (`cash_eligible = age >= 18 AND id_verified`; an admin checks the ID and the IBAN certificate name at payout).
   Youth players compete on the same leaderboard and can win an in-kind youth award, never cash. Nafath stays
   optional at sign-in (`nafath_required=false`). One account per mobile number, and per national ID / Iqama once
   verified. Prize payouts only by bank transfer to the verified IBAN, and only once `prizes.enabled` is on with a
   legal approval record (rule 5).
8. Personal data stays in the Saudi region. Location is used only for an active queue ticket, rounded to ~1 km, and
   deleted when the match starts. Opponents see city + distance band only. National ID and IBAN are field-encrypted
   and never logged.
9. Sponsors only ever see aggregated data. No personal data in sponsor reports or exports.
10. Only Classic 1v1 ranked matches feed monthly ranked points and prizes. Engagement rewards, team modes and clubs
    never change monthly points.
11. Modules talk through service interfaces or domain events, never by reaching into another module's tables.
12. External providers (Nafath, IBAN verification, SMS/OTP, push, ads, payouts) sit behind interfaces with a fake
    implementation for local and test.

## API modules (`apps/api/src/modules`)

identity, consent, content, matchmaking, match, rating, leaderboard, progression, club, modes, fraud, sponsor, ads,
prize, config, audit, notification, analytics, admin

## Conventions

- Locales: ar (default), en, ur. Every user-facing string goes through i18n in all three. Urdu uses a Nastaliq font
  (Noto Nastaliq Urdu) with increased line height.
- Questions store text per language with a review status per language; a question is served in a language only when
  that language version is approved (FR-29: Urdu by a native reviewer).
- Errors: typed error codes from `packages/shared`; never leak stack traces.
- Time: store UTC; days and months computed in Asia/Riyadh.
- Money: integer halalas (SAR x 100); never floats.
- Migrations: one per change, reversible, with seed data for local only.
- Tests: unit tests for all business rules; integration tests against docker Postgres/Redis; every BR-xx has at least
  one test named after it.
- Commits: Conventional Commits, referencing BR/FR IDs.

## Definition of done

Lint + typecheck + tests pass; new config keys documented in `docs/CONFIG.md`; API changes in OpenAPI; audit log
written for every admin action; strings present in ar, en and ur; no TODOs in money, scoring or identity paths.

## Commands

`pnpm i` | `pnpm dev` | `pnpm test` | `pnpm lint` | `docker compose up -d` | `pnpm db:migrate` | `pnpm db:seed`

## Known ordering issues in the build prompts (decided 2026-10-30)

- Prompt 4 selects sponsored questions before campaigns exist (Prompt 9): use a `SponsoredQuestionSource` interface
  that returns none until Prompt 9.
- Prompts 5 and 7 need suspensions and fraud review cases before the fraud module (Prompt 8): call them through
  interfaces in `packages/shared` / module services, with a minimal implementation filled in by Prompt 8.
- Prompt 6's asynchronous practice opponent needs recorded matches; fall back to a bot until recordings exist.
- Prompt 2's 200 sample questions are local seed data only and must never reach staging or production.

## Stack decisions (Prompt 1, 2026-10-30)

- **NestJS 12 is ESM-only.** The API and `packages/shared` are ES modules (`"type": "module"`, `NodeNext`); relative
  imports end in `.js`. Following Nest 12's own template, the API is tested with **Vitest**, not Jest (Jest on ESM
  needs experimental flags). Unit tests: `src/**/*.spec.ts`; integration tests: `test/**/*.int-spec.ts`
  (`pnpm test:integration`, needs `docker compose up -d`).
- **TypeScript 6** (Nest 12's tooling needs >= 6; TypeScript 7, the native port, is not yet supported by the tools).
- **Local object storage is RustFS** (`rustfs/rustfs`, S3-compatible, Apache-2.0): MinIO no longer publishes community
  images. The API speaks only the S3 API, so this is a local choice.
- **API i18n** is a small service (`src/core/i18n`) over `src/i18n/{ar,en}.ts`, not nestjs-i18n (which needs
  class-validator; validation here is zod). A test keeps both dictionaries' keys equal; the admin app has the same test.
- **Environment vs configuration:** `src/core/env` validates infrastructure env vars only. Business defaults go to the
  `config` module (Prompt 10), never env vars.
- **Mobile:** strings in `lib/l10n/app_{ar,en}.arb` (Arabic is the template; `app_ur.arb` still to add); `appName`
  mirrors `PRODUCT` by hand because Dart cannot import the TS constant.
- **Owner's CLAUDE.md of 2026-10-30** listed Jest and MinIO; the decisions above (Vitest, RustFS) stand because
  Nest 12 is ESM-only and MinIO no longer publishes images.

## Web demo (owner decision, 2026-10-30)

- **Live (since 2026-10-30):** https://quizate.algo-nova.com on Vercel (project `quizate`). DNS: CNAME `quizate` in the Hetzner konsoleH zone
  `algo-nova.com`. Vercel deploys on every push to the tracked branch (`main`, or `demo-web` while it is tracked).
  The demo is a static export (`apps/web/out`); the root `vercel.json` holds the build settings and headers.
- The owner presents the product with a **web demo on Vercel** before the full build: `apps/web`, described in
  `docs/DEMO.md`, deployed per `docs/DEPLOY_VERCEL.md`. Player app at `/play`, admin console at `/admin`.
- It runs in the browser on sample data (`localStorage`, key `quizate-demo-v1`); no server, no real personal data.
  Every screen carries the "Sample version" chip. Opponents are sample players; real 1v1 needs the match server.
- Game modes: ranked 1v1 (counts for monthly points), practice vs bot (free, unranked), speed round (unranked).
- **Game rules live in `packages/game`** (pure TypeScript, tests named after BR IDs). The demo uses them now and the
  API must use the same package later, so rules are written once.
- Wording: the UI never says "demo" or "test"; it says "Sample version" (نسخة تجريبية). Cash prizes appear in
  the admin console, locked, as "planned", and as labelled sample winners on the honours board (27 Dec 2026).

- **Updated to BRD v1.1 (2026-10-30):**
  - Registration (owner decision, 2026-10-30): **mobile number** (mobile + `000000`, name, declared date of birth,
    city, consents) **or Nafath** (verified from the start, with the IBAN step). Nafath + IBAN are the check for
    payments: a mobile-only player verifies later from the account page (`components/player/Verify.tsx`), and the
    prize ranking (BR-15) counts only verified players with a verified IBAN. `identity.iban_required_at` (admin
    setting, default `prize`): `signup` hides the mobile option, `ranked` gates ranked play. IDs ending in 9 show the
    Nafath under-18 refusal. Signing out keeps the account on the device; the Sign in tab restores it.
  - Admin: one click into the console as super admin; other roles optional (production needs password + 2FA).
  - Urdu (FR-29): full UI dictionary `src/i18n/ur.ts` (draft, needs a native reviewer before go-live), Nastaliq font;
    questions show in Arabic with an "awaiting Urdu review" note until a reviewed Urdu text exists.
  - Engagement (FR-30): rules in `packages/game/src/engagement.ts` (XP, levels, ladder, streak + shields, daily
    claim, day seed); web helpers in `apps/web/src/lib/engagement.ts` (missions, badges, cosmetics, ladder road).
    Home: level/XP/coins/streak, daily claim, Mirror Challenge, missions, question of the day. `/play/ladder` is the
    road with rewards per division; `/play/mirror` the daily challenge. Elite = top 100 among players who reached
    the highest points tier (our reading; a 41-player sample would otherwise make everyone elite).
  - Partner gifts appear on the road locked: REGULATORY.md treats vouchers and products as prizes under the
    commercial-competition rules, so they wait for partner campaigns and legal approval. Coins and cosmetics work.
  - Image questions (`image` key, drawings in `src/data/images.tsx`): flags, and logo questions for fictional
    sample sponsors (`src/data/sponsors.ts`) that show the sponsor's message after the reveal. Real brands only with
    the brand's approval and its own uploaded logo.

## Progress

- [x] Prompt 1 — monorepo scaffold and local infrastructure (branch `prompt-01-scaffold`)
- [x] Web demo — `packages/game` and `apps/web` (branch `demo-web`)

## Sabbaq change request v3 (2026-11-15, branch `sabbaq-mvp`)

- Results and open questions: `SABBAQ_CHANGES.md`, `SABBAQ_QUESTIONS.md`. Where the request conflicts with the rules
  above (13+ age, cash eligibility, monthly Elo leaderboard), the request was followed and the conflict is listed in
  the questions; `prizes.enabled` still defaults to false.
- New rules in `packages/game`: `features.ts` (MVP flags), `age.ts`, `categories.ts`, `board.ts` (prize-zone and youth
  badges), `ghost.ts` (ghost opponent, invite codes), `sponsor.ts` (campaigns, events, report, funding); scoring,
  monthly rating, prizes and collusion rules extended in place. New config keys in `docs/CONFIG.md`.
- Palette tokens: `apps/web/src/app/globals.css` (`primary`, `action`, `highlight`, `bg`, `card`, `ink`, `info`).
- New pages: `/stats` (public live stats); `/admin/sponsors` and `/admin/prizes` rewritten.

## Full feature set (2026-12-07, branch `sabbaq-full-features`)

- `FEATURE_FLAGS` is the full original set under Sabbaq (engagement modes, nearby matching, IBAN API, Urdu on;
  `membership`, `nafath_required`, `ghost_counts_for_rating` off). `MVP_FEATURE_FLAGS` is the showcase's MVP baseline.
  Details in `SABBAQ_CHANGES.md`.

## Editions and honours board (2026-12-27, branch `sabbaq-editions`)

- `/play` runs in an edition chosen at `/play/edition`: `mvp` (`MVP_FEATURE_FLAGS`) or `full` (`FEATURE_FLAGS`), kept in
  `localStorage`. In player screens use `useEdition().on(flag)`, not `isOn`; a new `/play` screen that is not MVP needs its
  flag in `ROUTE_FLAG` (`apps/web/src/lib/edition.ts`).
- Honours board: rule in `packages/game/src/honours.ts`, append-only record `state.honours`, pages `/play/honours` and
  `/admin/prizes/honours`. Youth winners: nickname and award type only, never city or amount.
