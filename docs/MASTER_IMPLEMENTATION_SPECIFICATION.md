# StreetServes — Master Implementation Specification

**Scope:** Futuristic redesign and map upgrade, StreetServes Rideshare, Pay It Forward transportation, the Great Ice Cream Giveaway, sponsorship revisions, social-sharing rewards, the Future Entrepreneurs youth program, content accuracy, tutorials, SEO, and launch readiness.
**Client:** James Bowser
**Date:** 22 December 2026
**Status:** Audit and blueprint only. No application code was changed to produce this document.
**Repositories audited:** `STREET-SERVE-APPLICATION` (frontend, 135 routes) and `STREET-SERVE-APPLICATION-BACKEND` (API, 48 modules).

> **How to read this.** §1 is the plain-language summary. §2 is the audit: what exists, what is broken, and what the live site says that isn't true. §3–§11 are the feature blueprints. §12–§18 cover data, security, video, SEO, roadmap, testing and estimates. §19 lists the decisions only James can make.
>
> Every claim about the codebase cites a file. Where the brief assumes something is missing but it already exists, the document says so. Reusing working code is cheaper and safer than rebuilding it.

**Labels used throughout**

| Label | Meaning |
|---|---|
| ✅ Built | Exists in code, connected to the backend, covered by tests |
| 🟡 Partial | Some of it exists; the gap is named |
| ⛔ Broken / false | Exists but is wrong, misleading, or not working on the live site |
| ⬜ Missing | Nothing exists |
| 🧭 Proposed | A recommendation in this document, not a client instruction |
| ❓ Decision | Needs James's answer (collected in §19) |

---

## Table of contents

1. Executive summary of James's requirements
2. Existing application audit
3. Feature-by-feature: existing vs requested
4. UI/UX redesign blueprint
5. Map upgrade architecture and visual specification
6. StreetServes Rideshare architecture
7. Pay It Forward transportation: financial and transaction architecture
8. The Great Ice Cream Giveaway: implementation blueprint
9. Revised sponsorship packages (about 20% more value)
10. Social-sharing rewards architecture
11. Future Entrepreneurs (youth consignment and fundraising) architecture
12. Database schema and API changes
13. Security, privacy and compliance assessment
14. Tutorial and promotional video production plan
15. SEO and performance plan
16. Phased implementation roadmap
17. Testing and acceptance criteria
18. Time estimates, dependencies and launch recommendations
19. Outstanding client decisions

---

## 1. Executive summary of James's requirements

### 1.1 What James asked for (client instructions)

From the WhatsApp screenshots and the December 17–20, 2026 messages:

1. **Visual upgrade.** "Maps need a big upgrade." "Icons should show and it should look futuristic." "Update images." "Everything looks too dark — can we brighten things up?" "Make sure all icons will show."
2. **Accuracy.** "Take all false information off the site and update the map."
3. **StreetServes Rideshare.** A marketplace that connects passengers with independent taxi companies and drivers. The required commission is **7%** (James corrected the earlier 1% on 18 December 2026). **100% of rideshare commission** goes to a Pay It Forward ride fund.
4. **The Great Ice Cream Giveaway.** A recurring Silicon Valley free-ice-cream campaign building toward an *anticipated* Guinness World Records attempt in June 2027: campaign page, customer and truck registration, event management, sponsors, and a campaign dashboard.
5. **Sponsorships.** "Make our sponsorship offers twenty percent more generous." This means more value at the same price, not higher prices.
6. **Social-sharing rewards.** Bring the HonestNeed sharing-rewards idea into StreetServes, so mobile businesses can pay people for promoting them.
7. **Future Entrepreneurs.** Youth consignment and fundraising with parental consent, a 1% commission, and progressive inventory levels. This is a **proposed future program** that needs legal review before any minor enrolls.
8. **Tutorial and promotional videos** for every major feature.
9. **SEO** and discoverability.

### 1.2 The five things to know before reading further

1. **The live site is showing invented businesses.** The "Nearby" list in James's screenshot (Wok This Way, Taco Loco, Cloud Scoop, Fix-It Mobile, 86 km away, "6 in line", "Up to 20% off") is hardcoded sample data from `src/lib/demo.ts`. It appears only when `NEXT_PUBLIC_MAP_DEMO=true`, so the production build has demo mode switched on. Demo mode also **disables sponsor payments**: `SponsorCheckout.tsx` shows "Demo mode: … payments are disabled". This is the single largest "false information" item, and fixing it is a configuration change plus honest empty states, not a redesign.
2. **The live site claims StreetServes is "Live in all states Nationwide."** That string is `marketingConfig.coverage` in `src/features/marketing/marketing.config.ts` and appears in the hero, the metrics strip, the announcement banner and the JSON-LD. It is not true.
3. **The two sponsorship price lists disagree.** The landing page sells annual tiers from $10,000 to $1,000,000 (`content.ts` → `sponsorshipTiers`). Clicking through to buy calls the backend, which sells **Community $99/mo, Launch partner $299/mo, Founding partner $999/mo** (`SPONSOR_TIERS` in the backend `config/constants.ts`). A sponsor who reads "$10,000" on one page reaches a checkout offering "$99/month" on the next.
4. **Much of what the brief asks for already exists.** It exists in pieces that the brief didn't know about:
   - Paid social sharing ("pings": vendor-funded budget, per-share tip, fraud gates, payout rail)
   - Pay It Forward community funds (custodial, never withdrawable, auditable)
   - Driver onboarding with document attestation and admin approval (Delivery Assist)
   - Sponsorship purchase, agreements, a fulfilment tracker and admin approval
   - An events model, vendor giveaways with daily caps, and identity verification

   Rideshare, the ice-cream campaign operations and sharing campaigns are therefore mostly *new product surface on existing infrastructure*. The youth program is the exception; nothing for minors exists.
5. **The June 2027 date sets the order.** June 2027 is about 23 weeks away. The full scope in this brief is roughly 30–38 developer-weeks for one full-stack developer (§18). The Ice Cream Giveaway and the accuracy fixes should go first. Rideshare and the youth program cannot both be production-ready by June, and the youth program shouldn't be, because it is legally gated.

### 1.3 Requirement conflicts found in the brief

| # | Conflict | Where | Recommended resolution |
|---|---|---|---|
| C1 | **Record category.** October messages say "most ice cream **given away** through a mobile app in 24 hours". The December campaign text says "most ice cream **sold** through a single mobile platform". The brief also says "track complimentary giveaways separately from **qualifying sales**". | `sponsorshipguinessfeature .md`; campaign text; live `content.ts` line 705 ("given away … in 24 hours") | ❓ James must confirm which category GWR is being asked about. The data model in §8 records both kinds of event separately either way. |
| C2 | Rideshare commission was 1%, then 7%. Voluntary top-ups up to 25% are also described. | Rideshare spec vs 18 Dec correction | Use 7% (latest instruction). Keep voluntary contributions as a separate, optional field. Drop the "25% illustrative retail commission" comparison unless it can be substantiated (§6.3). |
| C3 | "100% of rideshare commission is paid forward" means rideshare earns the company **nothing**, and card processing (~2.9% + 30¢) must still be paid by someone. | Rideshare §1, §8 | ❓ Decide who bears processing (§7.3). Rideshare operating costs must come from sponsorship and advertising revenue. |
| C4 | The brand is written "StreetServe" across the app and "StreetServes" by the client and the domain. | Every page title; `layout.tsx`; JSON-LD | ❓ Pick one. Recommend **StreetServes** to match the domain and the client's usage. |
| C5 | Launch city. The app says "Launching first in **Modesto, CA**". The Ice Cream Giveaway is **Silicon Valley**. | `marketing.config.ts` | ❓ Confirm the pilot market. The map's default centre and the demo data both point at Modesto. |
| C6 | The top annual tier is named "**Kingdom Legacy**". | `content.ts` `sponsorshipTiers` | ❓ Confirm this is StreetServes branding and not Sphere of Kings, which the brief says to keep separate. |
| C7 | The annual Diamond tier ($500K) includes **fewer postcards (20,000)** than Platinum ($100K, 50,000). Diamond and Kingdom Legacy have the same shout-out count (730). | `content.ts` | ❓ Likely a transcription error. Confirm before §9 increases are applied. |
| C8 | The giveaway **Silver package's** rate-card value ($2,900) is **lower than its price** ($3,000). | Backend `GIVEAWAY_SPONSOR_TIERS`; `content.ts` | The §9 increase fixes this. |

---

## 2. Existing application audit

### 2.1 Technology stack (verified from the repositories)

| Layer | Technology | Evidence |
|---|---|---|
| Frontend | Next.js 14.2 (App Router) PWA, React, TypeScript, styled-components 6, TanStack Query, Zustand | `package.json`, `src/app/`, `src/stores/` |
| Icons | `lucide-react` 0.454 (installed), **but marketing pages use emoji** | `content.ts` (`icon: '🎉'`, `'📦'`, `'🔒'` …) |
| Maps | Mapbox GL JS 3.7, `streets-v12` repainted at runtime with a custom palette | `src/components/map/Map.tsx`, `src/lib/map/basemap.ts` |
| Auth | Clerk (frontend) with JWT verification on the backend (`jose`) | `@clerk/nextjs`; backend `integrations/auth/verifier.ts` |
| Backend | Node 20 + Express 4 + TypeScript + Zod + OpenAPI generation | backend `package.json`, `src/openapi.ts` |
| Database | MongoDB (Mongoose 8) with `migrate-mongo` migrations | backend `src/modules/*/*.model.ts` |
| Cache, queues, realtime | Redis (ioredis), BullMQ workers and schedulers, Socket.IO with a Redis adapter | backend `src/jobs/`, `src/realtime/` |
| Payments | Stripe (PaymentIntents, Connect payouts, Identity) behind a gateway interface | backend `integrations/stripe/` |
| Identity verification | Stripe Identity / Persona, provider-agnostic; only references stored | backend `integrations/kyc/index.ts` |
| File storage | S3-compatible presigned uploads | backend `integrations/storage/` |
| Email/SMS | Provider interface whose **default adapter only logs**: no real sends yet | backend `integrations/messaging/index.ts` |
| Push | Web Push (VAPID) | frontend `env.ts` `vapidPublicKey` |
| AI | Gemini, as a narration layer over deterministic rules | backend `integrations/gemini/` |
| Print (postcards) | Print gateway with a fake adapter; vendor credential outstanding | backend `integrations/print/` |
| Hosting | Vercel (frontend, Node 24.x pinned); backend host not in this repo | commits `44b7139`, `891057f` |
| Quality gates | Vitest, Playwright, axe, Lighthouse CI, bundle budgets, reachability and route-coverage gates, a CVE gate | `scripts/`, `lighthouserc.json`, `e2e/` |

**Recommendation:** keep this stack. Nothing in the brief needs a different framework, database or provider. Every new feature below fits the existing module pattern (`model → repository → service → controller → routes → Zod schema`) and the existing ledger.

### 2.2 Roles and permissions

`ROLES` (backend `config/constants.ts`): `customer`, `seller`, `vendor`, `hub`, `shelter_admin`, `sponsor`, `driver`, `admin`, `ops_finance`. Self-grantable roles: `seller`, `vendor`, `hub`. `driver` is granted only after vetting.

The brief adds these roles:

| New role | Purpose | Self-grantable? |
|---|---|---|
| `transport_operator` | Taxi company owner; manages drivers and vehicles | No (documents and approval) |
| `passenger_driver` | Capability on the existing `driver` profile, not a new role | No |
| `campaign_admin` | Runs giveaway events without full admin access | No |
| `guardian` | Parent or legal guardian, the adult contracting party | No (verified) |
| `youth_participant` | Adult-managed sub-profile, **not an independent login under 13** | No |
| `supplier` | Consignment supplier (can reuse `hub`) | Reuse `hub` |
| `org_coordinator` | School, church or team group campaigns | No |

### 2.3 Completed functionality (✅ built and tested)

Verified by module and route presence. Most were verified in earlier phase audits; see `audit/2026-08-*`.

- **Live map and discovery:** Mapbox basemap with the custom palette (Map Redesign Phase 1), glass header (Phase 2), pin elevation and status z-order (Phase 3, partial), non-modal DiscoverySheet (Phase 4), "Serve Near Me", category tabs, list view, business profile sheet
- **Ordering, payments, tipping, reviews, disputes, refunds;** queue and wave-down (`queue.model.ts`); bookings with availability windows
- **Consignment** (hubs, sellers, QR checkout, sale logging, returns), **Rent-to-Own** (gated off until attorney text lands), shelter program
- **Pay It Forward:** pooled community funds (`ledger/communityFund.ts`, never withdrawable), suspended items, anonymous by default
- **Boost** crowdfunding (capture into custody, automatic refunds), **postcards** (print gateway), ads and placements, flash sales, loyalty and referrals
- **Delivery Assist:** driver onboarding with licence and insurance *attestation* plus expiry, background-check status, emergency contact, admin approval, first-to-accept dispatch, live position, staged address disclosure
- **Franchise Mode** (brands, operators, payout split)
- **Sponsorship:** two programs (`platform`, `ice_cream_giveaway`), server-priced checkout, signed agreement before payment, logo upload, admin approve/reject with refund-on-reject, UTM impression attribution, public sponsor profile (Gold and above), sponsor campaign dashboard, **admin fulfilment tracker** that logs shout-outs, videos and postcards against the package
- **Paid social sharing ("pings"):** vendor prepaid budget via a real card charge, per-share tip, daily cap per sender, one paid tip per recipient per vendor, device dedupe, tip paid only when the *recipient converts*, payout to the sharer's connected account
- **Events** model (`modules/events`), vendor **giveaways** with atomic daily caps (`growth/giveaways.service.ts`), **pre-registration** (`sponsors.service.preregister`)
- **Identity verification** tiers (Bronze to Gold), notifications inbox with live push, mute and hourly ceiling
- **Platform safeguards:** idempotency middleware (race fixed), immutable ledger, integrity alerts, CVE gate, accessibility tests on money paths

### 2.4 Partially implemented (🟡)

| Area | What exists | What is missing |
|---|---|---|
| Map redesign | Phases 1, 2, 4; Phase 3 partial (`MAP_REDESIGN_SPECIFICATION.md`) | Zoom level-of-detail pins, category marker icons, native clustering, control rail, ≥768px side panel, rideshare and campaign layers |
| Ice Cream Giveaway | **Sponsorship side only:** packages, checkout, fulfilment tracker, sponsor dashboard, profile page | Customer registration, truck registration, event management, redemption tracking, record-attempt sales tracking, public campaign dashboard |
| Social-sharing rewards | Ping budget, tips, fraud gates, payouts; frontend budget and earnings hooks | Promotion *campaigns* (title, media, dates, type), sharer discovery feed, share-link generation per platform, FTC disclosure, approval queue, business expenditure report |
| Light theme | Full light palette exists (`src/styles/tokens.ts`) and follows the phone's setting | Phones set to dark mode always get the near-black theme. The toggle sits in Settings and the marketing footer only. Dark surfaces are `#0E0F12`. |
| Email/SMS | Provider interface and contractual-notice routing | No provider adapter installed. Notices are logged, not sent. |
| Driver vetting | Attestation, expiry, background-check status, admin decision | Document *upload* and review (it stores attestations, not files); company entity; vehicles |
| SEO | Page metadata, Organization and FAQPage JSON-LD, `robots.txt` | No `sitemap`, no `metadataBase` (Open Graph image URLs are relative), no canonical URLs, OG image is a 1024×1024 square named `1000020693.png` |

### 2.5 Broken or false on the live site (⛔) — fix first

| # | Finding | Evidence | Fix |
|---|---|---|---|
| F1 | **Invented businesses on the live map and Nearby list**, with fabricated distances, queue lengths ("6 in line") and discounts ("Up to 20% off") | Screenshot 3 matches `src/lib/demo.ts`, which only loads when `NEXT_PUBLIC_MAP_DEMO=true` | Set `NEXT_PUBLIC_MAP_DEMO=false` in the Vercel production environment. Add a build-time guard that fails a production build with demo on. Ship honest empty states (§5.7). |
| F2 | **Sponsor checkout disabled in production** by the same flag | `SponsorCheckout.tsx` `backendRequired = isMapDemo \|\| …` | Same fix as F1 |
| F3 | "**Live in all states Nationwide**" in the hero, metrics strip, banner and JSON-LD | `marketing.config.ts` `coverage` | Replace with the actual pilot area, or revert to prelaunch wording (❓ C5) |
| F4 | Investor section: "Consignment, rent-to-own, and direct-mail marketing **already shipped and in use**" | `content.ts` `sponsorPage.investors.points` | "Built" is true. "In use" is not, and Rent-to-Own is gated off for the public. Change to "built and in pilot preparation". |
| F5 | Investor section: "on one map, **in all states Nationwide**" | `content.ts` | Same as F3 |
| F6 | Annual tiers footnote: "**the full annual quantity is guaranteed**" | `content.ts` `sponsorshipTiers.footnote` | A guarantee with no fulfilment capacity behind it. Replace with "delivered per the schedule in your agreement". |
| F7 | Landing sponsorship prices ($10K–$1M/yr) ≠ checkout prices ($99–$999/mo) | `content.ts` vs backend `SPONSOR_TIERS` | ❓ Decide which list is real (§9.4). Make the backend the single source and have the landing page read it. |
| F8 | Giveaway tagline says StreetServes is "**pursuing the** Guinness World Records attempt" in a stated category | `content.ts` line 705 | GWR hasn't approved anything. Use "preparing for an anticipated Guinness World Records attempt, subject to approval" (§8.8). |
| F9 | Giveaway callout: "get your brand on **every cone** we hand out" | `content.ts` `giveawayCallout` | Not operationally committed. Use "featured across our giveaway events". |
| F10 | Trust section: "Payments processed by Stripe. Funds split automatically …" | `content.ts` `trust` | Live Stripe is not set up (Development Plan, 13 Nov). Fine to keep only once live payments are verified. Until then: "Payments will be processed by Stripe." |
| F11 | Footer links to **/terms** and **/privacy**, and **neither page exists** (404) | `content.ts` footer; no route under `src/app` | Required before any payment, and before any data from minors. Needs attorney-approved text. |
| F12 | Landing feature cards use **emoji as icons** (🎉📦✨🎁🔒🪪🧾⚖️). On Samsung and other Android phones they render in a different style, and James sees them as "icons not showing". The animated feature demos are abstract dots and circles. | `content.ts` `features.items[].icon`, `trust.tiles[].icon`; `FeatureDemos.tsx` | Replace with one SVG icon system (§4.4) |
| F13 | Map pins show **initials** (WT, TL) when no logo is uploaded. There are no category icons. | `MapPin.tsx` uses `Avatar` | Category marker system (§5.3) |
| F14 | Public contact is a personal Gmail address on every sponsor CTA | `marketingConfig.contactEmail` | ❓ Recommend a domain address (sponsors@streetserves.com) |
| F15 | The test suite had **17 of 980 checks failing** on 13 Nov (sponsorship purchase, loyalty/referral, housekeeping) | `docs/DEVELOPMENT_PLAN.md` §1 | Root-cause before launch. Current numbers are in §2.9. |

### 2.6 Missing (⬜)

- **Rideshare / passenger transport:** no model, route or UI mentions taxis, rides or passengers (searched both repos)
- **Pay It Forward *transportation* fund** (the custodial fund pattern exists; the transport scope does not)
- **Ice-cream campaign operations:** customer registration, truck enrollment, giveaway events, redemption counts, the record-attempt ledger, the public dashboard
- **Promotion campaigns for sharing rewards** (the reward engine exists; the campaign layer does not)
- **Anything for minors:** no date of birth, age gate, guardian link, consent record or COPPA handling anywhere
- Sitemap, canonical URLs, `metadataBase`, per-business structured data
- Terms and privacy pages
- Tutorial video content and a help-video surface (`/help` exists)
- Real photography: the repo contains **no photographs** (`public/` has only the logo and icons)

### 2.7 Security, accessibility and performance (current state)

- **Security:** strong for this stage. Idempotency race fixed, immutable ledger, default-deny feature gates, CVE gate with expiring exceptions, role gates tested with 403 assertions. **Not done:** third-party penetration test, load-test run, runbook drill (see the Phase 8 readiness list). New risk surfaces from this brief: minors' personal data, uploaded licences and insurance documents, fund-draining fraud on free rides, and sharing-reward farming.
- **Accessibility:** axe tests on money paths, AA-validated palette. Emoji icons lack consistent `aria-hidden` and label treatment (fix with §4.4).
- **Performance:** the map route's client bundle sits close to its 260 KB budget (238 KB after earlier lazy-loading). Every map addition in §5 must be lazy-loaded, and the bundle gate must run on every change (`scripts/check-bundle-budgets.mjs`).
- **Mobile:** the earlier overflow fixes (postcard wizard, hub inventory row) show the pattern. New pages must be tested at 360px width.

### 2.8 Content accuracy summary

The site's copy is mostly careful: illustrative labels, a "simulated preview" chip on the hero map, an empty partner band instead of fake logos. The false items are concentrated in three places: **configuration** (demo mode on, "Nationwide"), **investor and sponsor claims** (F4–F9), and **missing legal pages** (F11). The checklist in §17.4 covers every claim.

### 2.9 Test status at audit time

Both suites were run on 22 December 2026 without code changes; results are below.

| Suite | Result | Failures |
|---|---|---|
| Frontend (Vitest) | **485 / 486 passed**, 60 files | 1: `routeReachability.test.ts`. `/verify/complete` has no in-app link. The identity provider's redirect reaches it, so it needs an `EXTERNALLY_REACHED` allowlist entry with a reason. Not a user-facing bug. |
| Backend (Vitest) | **963 / 980 passed**, 65 files (6 files with failures) | **17**: the same count as the 13 Nov report. One confirmed: the route-coverage gate finds **70 untested routes against a ceiling of 39**, including the sponsor fulfilment and sponsor stats routes added for the giveaway. The other 16 weren't itemised in this run's captured output. The 13 Nov report attributed them to sponsorship purchase (6), loyalty/referral (7) and housekeeping (4). |

**Meaning:** nothing regressed since 13 November, and nothing was fixed. The route-coverage failure matters for this plan: the new sponsorship routes carry money and have no authorisation tests yet. Phase 1 closes all 18 failures.

---

## 3. Feature-by-feature: existing vs requested

| Requested | Exists today | Status | Reuse | New work |
|---|---|---|---|---|
| Futuristic, brighter UI | Dark and light themes, glass mixin, AA palette | 🟡 | `tokens.ts`, `glass.ts`, primitives | Brighter dark palette, light-first marketing, icon system, imagery |
| Map upgrade | Map Redesign Phases 1, 2, 4 and part of 3 | 🟡 | `Map.tsx`, `MapPin.tsx`, `DiscoverySheet.tsx` | Category markers, LOD, clustering, layers, desktop panel, honest empty states |
| Remove false info | Mostly honest copy | ⛔ | `content.ts` launch-state helper | F1–F15 |
| Rideshare: operator registration | Driver onboarding (Delivery Assist) | 🟡 | `driver_profiles`, admin decide, `live_sessions` | Company entity, vehicles, document uploads, fare tariffs |
| Rideshare: passenger booking | Wave-down dispatch, delivery first-to-accept | 🟡 (pattern only) | `queue.model.ts`, `delivery.service.ts` | Ride request, scheduling, group, accessibility, fare estimate |
| 7% commission | Fee registry with per-type rates | 🟡 | `FEE_TYPES`, fee cache | New `ride_connection` fee type at 700 bps |
| Pay It Forward ride fund | Community fund ledger (custodial, no withdrawal) | 🟡 | `ledger/communityFund.ts`, scope keys | `transport:<city>` scope, ride credits, reimbursement |
| Public impact dashboard | PIF impact endpoint with cached aggregates | 🟡 | `shared/cachedAggregate.ts` | Transport and campaign metrics |
| Ice cream: sponsorship | Full program | ✅ | `sponsors`, `sponsorFulfillment` | Benefit increases (§9) |
| Ice cream: registration, events, dashboard | Events model, vendor giveaways, pre-registration | 🟡 | `events`, `growth/giveaways`, `preregister` | Campaign module (§8) |
| Sponsorship +20% | Rate card in code | ✅ | `GIVEAWAY_SPONSOR_TIERS` | Data change and copy |
| Sharing rewards | Ping budget, tips, fraud gates, payouts | 🟡 | `growth/ping.service.ts` | Promotion campaigns, share links, review queue |
| Youth program | Consignment, hubs, agreements, KYC | ⬜ (minors) | Consignment lifecycle, agreements, community fund | Guardian model, consent, age handling, levels |
| Tutorials | `/help` route | ⬜ | `/help` | Video plan and help-video surface |
| SEO | Metadata, JSON-LD | 🟡 | Landing metadata | Sitemap, canonical, LocalBusiness and Event schema |

---

## 4. UI/UX redesign blueprint

### 4.1 Design direction

**Bright Night.** Keep the dark identity James likes in the screenshots (navy-charcoal, neon accents, orange actions), but lift every surface and make the light theme a first-class choice. The aim is "premium futuristic", not "black screen with orange buttons".

| Principle | Rule |
|---|---|
| Lift, don't flip | Raise dark surfaces from near-black to navy-charcoal. Contrast comes from layering, not from black. |
| Light on bright screens | Marketing pages default to the **light** theme. App screens follow the phone's setting, with a visible toggle in the header. |
| Neon is a signal | Cyan and violet glows mark live things only (live pins, live counts, active states), never decoration |
| Orange means act | `accentPrimary #C4410C` stays the only call-to-action colour (AA already validated) |
| One icon language | One SVG set, one stroke weight, one corner style (§4.4) |
| Real over rendered | Real photos of real participating trucks once they exist. Until then, clearly generic imagery, never "our partner" claims. |

### 4.2 Proposed dark palette lift (🧭 Proposed; validate with the existing contrast tests)

| Token | Current | Proposed | Why |
|---|---|---|---|
| `surfaceBase` | `#0E0F12` | `#111827` | Navy-charcoal instead of near-black: reads "night" rather than "off" |
| `surfaceRaised` | `#17181C` | `#1A2234` | Cards separate from the page by hue as well as value |
| `surfaceRaised2` | `#1E2027` | `#23304A` | Third elevation step for sheets and modals |
| `line` | `rgba(156,159,168,.16)` | `rgba(148,163,184,0.22)` | Visible card edges. The screenshots show cards bleeding into the page. |
| `glowLive` | — (new) | `#22D3EE` at 35% blur | Live pins and live counters only |
| `glowAccent` | — (new) | `#A78BFA` at 30% blur | Selected and featured states |
| `textSecondary` | `#9C9FA8` | Re-check ≥ 4.5:1 on the new surfaces (likely lift to `#A8B0BF`) | Grey-on-grey was most of the "too dark" effect |

Process: change `tokens.ts` → run the palette validator and existing AA tests → screenshot every route in both themes with the existing Playwright setup → review with James before merge. This is a token change, so every screen moves at once and nothing gets restyled component by component.

### 4.3 Brightness changes that aren't colour

- Marketing hero: light theme by default, with the map scene on a lighter basemap variant (it already uses `light-v11` in light mode via `getHeroMapStyle`)
- Add a **theme toggle to the marketing header and app header** (it is buried in Settings and the footer today)
- Card treatment: 1px visible border, a 2-layer soft shadow, and a 12–16px radius used the same way everywhere
- Section rhythm: alternate base and raised surfaces down the landing page so it doesn't read as one long black slab

### 4.4 Icon system (fixes "icons should show")

- **Standard:** `lucide-react` (already installed; tree-shaken; 1.75px stroke; works the same on every device). Remove emoji from all UI chrome.
- Build one `<Icon name="…" size tone />` wrapper in `src/components/primitives/` with a typed name union. It sets `aria-hidden` by default and requires `label` when the icon stands alone.
- Add a **category glyph set** for the map and business cards: ice cream, food truck, coffee, taco, mobile mechanic, detailing, grooming, barber, retail, taxi, accessible taxi, hub, event, giveaway. Use Lucide glyphs where they fit, and a small custom SVG set drawn on the same 24px grid and stroke for the rest (ice-cream truck, taxi).
- Futuristic treatment: icon inside a 36–44px rounded tile with a faint gradient and an inner hairline. On live items, a soft `glowLive` halo.
- Mapping for the landing features:

| Feature | Current | Proposed Lucide icon |
|---|---|---|
| Block Party | 🎉 | `PartyPopper` |
| Consignment Selling | 📦 | `PackageOpen` |
| Smart Seller Assistant | ✨ | `Sparkles` |
| Gifting & Spot Me | 🎁 | `Gift` |
| Scheduling | (emoji) | `CalendarClock` |
| Verified payouts | 🔒 | `ShieldCheck` |
| Verified people | 🪪 | `BadgeCheck` |
| Transparent splits | 🧾 | `ReceiptText` |
| Disputes handled | ⚖️ | `Scale` |

- **Verification:** a Vitest test that renders every icon name and asserts an `<svg>`, plus Playwright screenshots on Chromium, WebKit and an Android emulator profile.
- Replace the abstract dot animations in `FeatureDemos.tsx` with real UI vignettes: small, live-rendered fragments of the actual screens (a wave-down card, a consignment split). Mark them as product previews.

### 4.5 Imagery plan (fixes "update images")

| Page | Current | Proposed | Source |
|---|---|---|---|
| Landing hero | Simulated map (labelled) | Keep the map; add a photo strip of real trucks below it | Test Day photography (with releases) |
| Ice Cream Giveaway | Text only | Hero photo of a truck and a happy crowd; event gallery as events happen | Commissioned at Test Day; generic stock clearly unbranded until then |
| Sponsorship | Text and tables | Mock-ups of the sponsor deliverables (postcard front/back, shout-out frame, logo on the map) | Design: these show what the sponsor buys |
| Rideshare | — | Independent taxi photography (no TNC branding) | Licensed stock until real operators join |
| Future Entrepreneurs | — | Illustration, not photos of children | Illustration avoids minors' image-rights issues entirely |
| Open Graph | 1024×1024 logo | 1200×630 per-page OG images | Generated with `next/og` |

**Asset rules:** WebP/AVIF through `next/image`; explicit width and height; descriptive `alt`; signed model and property releases for any real person or truck; never present stock or AI imagery as a real partner, event or customer.

**Asset replacement checklist:** logo master as SVG (rename `1000020693.png`) · favicon set (exists) · OG images × 8 pages · hero photo strip × 6 · giveaway hero and gallery · sponsor deliverable mock-ups × 4 · taxi imagery × 3 · youth illustrations × 4 · category glyphs × 14 · empty-state illustrations × 5.

### 4.6 Page-by-page recommendations

| Page / area | Key changes |
|---|---|
| Landing `/` | Light default; icon tiles; truthful coverage line; Ice Cream Giveaway hero band near the top; sponsorship section reading the backend price list; real photo strip; remove "Nationwide" |
| `/sponsor` | One price list (§9.4); comparison table; sponsor inquiry form posting to the backend (not `mailto:`) |
| `/sponsor/ice-cream-giveaway` | Revised packages (§9); before/after value; campaign milestones; "anticipated" record language; link to the public campaign page |
| New `/ice-cream-giveaway` | Public campaign page with four CTAs and a live dashboard (§8) |
| New `/ride` | Passenger home: request, schedule, wave down, ride credits (§6) |
| New `/drive/taxi`, `/operator` | Driver and company portals (§6) |
| New `/future-entrepreneurs` | Information plus an interest list only, until legal approval (§11) |
| Map `/map` | §5 in full |
| Vendor dashboard | Promotions and sharing-rewards tab (§10); giveaway participation tab (§8) |
| Admin | Queues: operator verification, campaign events, sharing-reward review, youth applications |
| `/terms`, `/privacy` | New; attorney text |
| Global | Header theme toggle; consistent cards; icon wrapper; 360px audit |

### 4.7 Responsive strategy

- Breakpoints stay as defined in `RESPONSIVE_STRATEGY.md`: phones ≤ 767, tablets 768–1023, desktops ≥ 1024
- Map: bottom sheet on phones; **side panel at ≥ 768px** (Map Redesign Phase 7)
- Tables (sponsor comparison, fee breakdowns): stacked cards below 640px; horizontal scroll with a sticky first column above
- Tap targets ≥ 44px; no fixed elements overlapping the bottom nav (OrbitNav plus sticky CTAs: the screenshots show "Get started free" stacked over content)
- **Acceptance:** Playwright screenshots of every public route at 360, 414, 768, 1024 and 1440px in both themes, with no horizontal overflow (assert `scrollWidth ≤ clientWidth`)

---

## 5. Map upgrade architecture and visual specification

The map is the product. `MAP_REDESIGN_SPECIFICATION.md` already holds a 7-phase plan; Phases 1, 2 and 4 are shipped. This section finishes that plan and adds what the brief needs: rideshare, the campaign, and honesty.

### 5.1 What "big upgrade" means here

1. **Every pin says what it is at a glance:** a category glyph, not initials
2. **Density is handled:** clustering and zoom level-of-detail, so pins don't overlap
3. **Layers:** vendors, taxis, giveaway events, hubs; each can be toggled
4. **Desktop is a real map app:** side panel, keyboard navigation
5. **Nothing fake:** no demo pins in production, real distances, an honest empty state when there's nothing near

### 5.2 Visual specification

| Element | Spec |
|---|---|
| Basemap | Keep `streets-v12` with the runtime repaint (decided; don't re-litigate). Dark theme: lift water and land toward navy to match §4.2. |
| Pin (full, zoom ≥ 14) | 44px circle: logo, or the category glyph on a category-tinted gradient. Status ring (driving = cyan glow, parked = solid, away = desaturated 55% at scale 0.8). Name label and ETA chip below. Tail anchor. |
| Pin (compact, zoom 12–14) | 28px glyph tile with status ring, no label |
| Pin (dot, zoom < 12) | 10px category-colour dot |
| Cluster | Native GeoJSON clustering. Count bubble with a category mix ring (proportional arcs). Tap zooms to expansion zoom. |
| Selected | Scales to 1.15 with a glow halo; camera eases to keep it above the sheet |
| Taxi pin | Distinct squircle silhouette (not a circle), so passengers never confuse a taxi with a vendor. Shown only for approved operators who are **currently on shift**. |
| Giveaway event | Pulsing ice-cream glyph during the event window; outline glyph when upcoming; hidden after it ends |
| Hub | Existing hub layer; glyph `Warehouse` |
| User location | Accuracy circle plus a heading cone. "Approximate" label when accuracy is over 100m. |
| Controls | One glass **control rail** (zoom ±, locate, pitch, layers) at bottom-right above the sheet. 44px targets. |
| Layer sheet | Toggles: Food · Services · Retail · Taxis · Giveaways · Hubs · "Open now only" |

### 5.3 Category marker system

- Data: the business `categoryId` → a category registry (`/catalog/categories` exists) gains `glyph` and `hue` fields
- The frontend `categoryVisual(categoryId)` returns `{ glyph, hue }`; an unknown category falls back to a neutral `Store` glyph (never initials)
- Logo vs glyph: a verified logo shows in the pin with a small category notch dot (Phase 3 §9.4); with no logo, the glyph fills the pin

### 5.4 Data honesty rules (hard requirements)

| Shown | Only when |
|---|---|
| A pin | A real `live_session` exists (vendor or approved taxi on shift), or a real scheduled event |
| "Driving / Parked" | It comes from that session's server state |
| ETA | Computed from real positions (existing logic). Otherwise hidden, never estimated. |
| Distance | Computed from the user's actual position. If location is denied, show "Distance unavailable", never a distance from a default city. |
| Queue length | From the real queue collection |
| Discount badge | An active flash sale or early-bird rule exists |
| Live tracking | A delivery or ride is in progress and the driver's app is reporting |

**Build guard:** fail `next build` when `VERCEL_ENV=production` and `NEXT_PUBLIC_MAP_DEMO=true`. Also show a persistent "Demo data" ribbon whenever demo mode is on in any environment.

### 5.5 Interaction model (mobile)

- One-finger pan, pinch zoom, two-finger tilt (pitch control kept)
- Tap a pin → profile sheet at half height; tap a cluster → zoom; long-press the map → "Request a ride from here" (rideshare, once enabled)
- Discovery sheet detents stay (peek/half/full); add a layer chip row at peek
- Header collapses on pan (Map Redesign Phase 2 remainder)

### 5.6 Desktop (≥ 768px)

- A left side panel (380px) replaces the bottom sheet: search, filters, results list and profile
- The list and the map stay in sync: hovering a row highlights its pin, and selecting a pin scrolls to its row
- Keyboard: arrow keys move through results, Enter opens, Esc closes

### 5.7 Location and empty states

| State | Message | Action |
|---|---|---|
| Permission not asked | "See who's serving near you" | Ask (after a user gesture, never on load) |
| Denied | "Location is off. Search by city or ZIP instead." | City/ZIP search; settings help link |
| Timeout | (Existing "cannot find you" message) | Retry, or search |
| No vendors within 25 km | "No one's serving near you right now. StreetServes is starting in [pilot area]." | View pilot area; follow for alerts; register a business |
| Outside the pilot region | Same, plus "Tell us where you are" (feeds the interest list) | — |

### 5.8 Technical approach

- Move pins from DOM markers to a **Mapbox GeoJSON source with symbol layers** for the dot and compact levels (performance at high density). Keep DOM markers only for full-size pins within the viewport (≤ 60) so the rich ring and label styling survives.
- Clustering: `cluster: true, clusterRadius: 50, clusterMaxZoom: 14`; cluster category mix through `clusterProperties`
- The layers module is **lazy-loaded**. Run the bundle gate after each change (the map route is the tightest budget).
- Realtime: existing `/live` socket namespace; taxis join with `actor_type: 'driver'` and a `capability: 'passenger'` flag. They are excluded from the vendor layer at the repository, as drivers already are.
- **Effort:** 3–4 weeks (§18)

---

## 6. StreetServes Rideshare architecture

### 6.1 Position and model

StreetServes is a **technology and connection platform**. Independent taxi companies and qualified independent drivers keep ownership and operational control of their businesses, vehicles, staff and lawful fares. StreetServes provides discovery, booking, payment collection, the Pay It Forward ride fund and the impact dashboard.

This extends the house rules already applied to delivery drivers (ADR-002 and ADR-004 in `audit/2026-08-community-network/`):

- **No assignment, no acceptance-rate pressure, no exclusivity, no driver score.** A declined request leaves no trace on the driver. These are what would turn an independent operator into a controlled worker.
- **The operator sets the rate** (within their legally applicable tariff). StreetServes never sets fares and never uses surge pricing.
- **StreetServes provides no insurance** and never says it does. It records the operator's own documents and their expiry.
- **The brief's own rule is enforced in code:** "Drivers should never be penalised, ranked lower or receive fewer ride opportunities because they choose to contribute only the minimum." Voluntary contribution data is *excluded from every ranking and dispatch query*, and a test pins this.

> ⚠️ **Legal gate (not optional).** Independent ownership does not by itself exempt a booking platform from transportation licensing. In California, taxi operation and dispatch are regulated locally (city or county), and app-based passenger platforms can fall under CPUC rules depending on the model. The rideshare spec itself says to obtain legal review before launch. Rideshare is built behind a **default-deny per-city feature gate** (the same mechanism that keeps Delivery Assist closed) and opens only city by city after counsel signs off. ❓ D-R1.

### 6.2 Actors and portals

| Actor | Portal | Core capability |
|---|---|---|
| Passenger | `/ride` (customer app) | Request, wave down, schedule, compare estimates, choose operator, track, credits, favourites, group, accessible, sponsor a ride, impact |
| Independent driver | `/drive/taxi` | Registration, documents, availability, service area, rates, accept/decline, earnings, commission and contribution breakdown, reimbursements, impact |
| Taxi company | `/operator` | Company profile, drivers, vehicles, documents, rates, fleet earnings, public impact profile |
| Admin | `/admin/transport` | Verification queue, document review, suspensions, expiries, disputes, fund oversight, reconciliation |

### 6.3 Pricing display

- Show **fare**, **7% connection fee**, **optional voluntary contribution**, **processing**, **driver net** as separate lines. Never combine them.
- **Drop the "25% illustrative retail commission" reference.** The spec itself says it is "not a verified industry-wide retail rate", and showing it next to the real 7% is an unsubstantiated comparative pricing claim. 🧭 If James wants a comparison, it needs a documented, sourced figure (❓ D-R4).

**Worked example (illustrative; processing shown separately and its payer is ❓ D-R2):**

| Line | $50.00 fare, minimum only | $50.00 fare, +3% voluntary |
|---|---|---|
| Fare charged to passenger | $50.00 | $50.00 |
| Required connection fee (7%) → ride fund | $3.50 | $3.50 |
| Voluntary contribution (driver-chosen) → ride fund | $0.00 | $1.50 |
| **Driver earnings before processing** | **$46.50** | **$45.00** |
| Total to Pay It Forward ride fund | $3.50 | $5.00 |
| Card processing (~2.9% + 30¢) | $1.75: payer ❓ | $1.75: payer ❓ |

If the driver bears processing: driver net $44.75 / $43.25. If the fund bears it: the fund receives $1.75 / $3.25. If the platform bears it from operating revenue: driver and fund unchanged, and StreetServes loses $1.75 per $50 ride. That last option grows with volume, so it has to be a conscious decision.

### 6.4 Passenger features

| Feature | Behaviour | Reuses |
|---|---|---|
| Request a ride | Pickup (GPS or address) and destination → estimates from on-shift operators within the service area → passenger picks one, or "first available" → broadcast → first to accept wins | Delivery broadcast and accept (`delivery.service.broadcast/accept`), offer sweep |
| Wave down a taxi | Notifies approved taxis on shift within ~800m that a passenger is hailing. No destination needed. | Wave-down (`queue.model.ts`, `targetType`) |
| Schedule a ride | Request with `scheduled_for`. Offered to operators X minutes before; reminder notifications. | Scheduling module, BullMQ delayed jobs |
| Compare estimates | Each operator's published tariff (base + per-mile + per-minute + fees) × route estimate. Clearly labelled **estimate**. | Mapbox Directions API (new) |
| Choose operator or driver | Pick from the estimate list; favourites first | Favorites module |
| Live tracking | Only when the driver's app is reporting. Otherwise "Tracking unavailable". | `live_sessions`, delivery tracking UI |
| Favourites | Save operators and drivers; "request my favourite" sends to them first with a short exclusive window, then falls back | Favorites |
| Group | One request for N vehicles; each vehicle is a child ride; payment split or single payer | New |
| Wheelchair-accessible | Filter: only vehicles flagged `wheelchair_accessible` (operator attestation plus admin check) | New vehicle field |
| Ride credits | Wallet view of the passenger's Pay It Forward credits | §7 |
| Free-ride notification | Push and in-app when an eligible credit becomes available | Notifications |
| Sponsor a passenger | Contribute to the city ride fund (anonymous by default) | PIF `ContributeSheet` pattern |
| Community impact | Public transport dashboard | §7.6 |

**Ride states:** `requested → offered → accepted → driver_arriving → on_trip → completed`. Exits: `cancelled_by_passenger`, `cancelled_by_driver`, `expired`, `no_show`. Every transition has a server timestamp and an audit entry. Cancellation-fee rules are ❓ D-R3.

### 6.5 Driver and company portal

| Capability | Details |
|---|---|
| Registration | Individual driver or company. Company: legal name, DBA, EIN (stored encrypted), business address, operating authority/permit number and jurisdiction, contact. Driver: licence class and expiry, permit/medallion (where the city issues one), years licensed. |
| Documents | Upload licence, city taxi permit, commercial auto insurance certificate, vehicle registration, inspection. Private bucket; per-document status `pending / approved / rejected / expired`; reviewer, reason and expiry captured. |
| Verification states | Entity: `draft → pending → approved → suspended → expired`, plus `rejected`. An expiry sweep auto-suspends dispatch when any required document lapses (extends `driver.service.suspendLapsed`). |
| Vehicles | Make, model, year, plate, seats, `wheelchair_accessible`, inspection expiry; assigned to a company; a driver selects the vehicle at shift start |
| Multi-driver companies | The company invites drivers (token invite, like Franchise `brand/accept`); company-level payout policy (company account or driver account) mirrors Franchise payout split |
| Availability | Go on shift / off shift (live session); service area as a polygon or a radius around a base |
| Rates | Operator-entered tariff with a legal attestation ("this is my lawful filed or posted rate"). Versioned; the version in force is snapshotted on each ride. |
| Requests | Offer list with pickup (coarse before acceptance, exact after), destination, estimate, passenger accessibility needs. Accept, or ignore (no decline counter). |
| Earnings | Per ride: fare, 7% fee, voluntary contribution, processing, net. Daily, weekly and monthly totals; payout history. |
| Pay It Forward | Lifetime contributions, funded rides completed, reimbursements received, "passengers helped" count |
| Public profile | Company name, logo, service area, accessibility, impact numbers (no personal data) |

### 6.6 Backend requirements

- **Module:** `src/modules/transport/` (operators, vehicles, documents, tariffs, rides, dispatch). Driver profiles are **extended**, not duplicated: add `capabilities: ['delivery','passenger']` and the passenger-specific fields.
- **Fee:** add `ride_connection` to `FEE_TYPES`, seeded at 700 bps in the fee registry (admin-configurable without a deploy), plus `ride_voluntary` as a non-fee contribution.
- **Payments:** PaymentIntent at request (authorise) → capture at completion for the final fare (≤ estimate + tolerance, or passenger re-consent). Connect transfer to the operator net of fees; the fee goes to the ride fund ledger account.
- **Feature gate:** `transport` per city, default-deny
- **Jobs:** offer expiry and rebroadcast; scheduled-ride release; document expiry sweep; reconciliation (§7.5)
- **Realtime:** `/live` namespace for positions; a `/rides` room per ride for state changes

### 6.7 User journeys (summary)

1. **Passenger, on-demand:** open `/ride` → allow location → destination → see 3 estimates → choose → pay method (credit applied automatically if eligible) → driver accepts → track → complete → receipt with fee breakdown and "your ride added $3.50 to the community ride fund" → rate.
2. **Driver onboarding:** sign up → choose "Independent taxi driver" → enter details → upload documents → wait for review (notification) → approved → set tariff and area → go on shift.
3. **Company:** register the company → documents → approved → add vehicles → invite drivers → set the payout policy.
4. **Funded ride:** an eligible passenger books → the server checks credit → the fund covers it (fully or partly) → the driver is paid the normal fare → the reimbursement is recorded against the fund (§7).

---

## 7. Pay It Forward transportation: financial and transaction architecture

### 7.1 Principles (inherited from ADR-005, already in production code)

- The ride fund is a **custodial liability**, booked to a dedicated ledger account. It is **never withdrawable** by anyone, and has no withdraw, cash-out or payout function. This is what keeps it from being a money-transmission service.
- All money movements are **double-entry ledger postings** on the immutable ledger. Balances are derived, never stored as a mutable number.
- Every funded ride links to: the fund scope, the ledger postings, the ride, the driver payout, and the funding sources consumed.

### 7.2 Accounts and scopes

| Account (new or extended) | Scope key | Credited by | Debited by |
|---|---|---|---|
| `community_fund_payable` (exists) | `transport:<city>` (new scope) | 7% connection fees, voluntary contributions, passenger sponsorships, corporate ride sponsorships | Funded-ride reimbursements; expiry policy (❓ D-P3) |
| `operator_payable` (extends the seller/vendor payable pattern) | operator id | Ride fare net of fee | Connect transfer |
| `processing_expense` or a fund debit | — | — | Processing, per ❓ D-R2 |
| `sponsor_restricted` (sub-scope) | `transport:<city>:sponsor:<id>` | Corporate sponsored-ride programs | Rides matching the sponsor's restriction (e.g. "rides to medical appointments in San José") |

**Driver-specific wallets: 🧭 recommend attribution, not separate balances.** The spec gives each driver their own wallet that funds "the driver's next eligible passenger". That invites the obvious fraud: the driver and a friend fabricate rides to recycle the driver's contributions back to the driver as reimbursed fares. Recommendation: contributions go into the **pooled city fund**, *labelled* with the contributing driver for the impact display ("your contributions helped 14 passengers"). Eligible passengers are matched by platform rules, never chosen by the driver. ❓ D-P1.

### 7.3 Funded-ride flow

1. The passenger requests a ride. The server computes the eligibility credit: `min(passenger's eligible credit, fare estimate, per-ride cap)`.
2. **Reserve** (two-phase, as in the existing PIF redemption): atomic `$inc` with a `$gte` balance guard on the fund scope, so the fund can never go negative.
3. The ride completes → **apply**: post `community_fund_payable[transport:city] → operator_payable[operator]` for the covered amount. Any remainder is charged to the passenger's card.
4. The ride is cancelled or expires → **release** the reservation.
5. The driver receives the **same fare** they would for a paid ride.
6. 🧭 **Recommendation: the 7% fee applies to funded rides too**, and flows back into the fund. Drivers are then indifferent between paid and funded rides, which removes the incentive to steer or fake funded rides, and it mirrors ADR-005's "normal fee at redemption" rule. ❓ D-P2.

Example: a $30 fully funded ride. The fund reserves $30 → the driver's payable is credited $30 − $2.10 (7%) = $27.90 → $2.10 returns to the fund. Net fund cost: $27.90.

### 7.4 Eligibility and credits

❓ **D-P4: who receives free rides?** The spec doesn't say. Options:
- (a) First-come, as the balance allows
- (b) Self-attested priority groups (seniors, medical trips, job interviews), the existing ADR-005 pattern, which uses self-attestation only and no documents
- (c) Partner-referred (shelters, clinics issue credits)
- (d) Lottery among opted-in passengers

🧭 Recommend **(b) and (c)**: they direct help where it matters and reuse the shelter and partner rails.

- **Partial credits:** applied as a discount on the next ride; residue stays as the passenger's credit until it expires (12 months, the ADR-005 precedent)
- **Caps:** per passenger per day (1, matching the existing one-help-per-day index), per month, and per ride (fare ceiling)
- **Fraud controls (reuse the ping fraud toolkit):** unique partial index `{passenger, day_key}`; device fingerprint; new-account hold (account age ≥ N days or a completed paid ride first); a driver can't serve funded rides for accounts linked to their own device or payment method; GPS trace plausibility (start and end distance vs fare); a per-driver funded-ride share cap with an admin review flag

### 7.5 Reconciliation and integrity

- Daily job: Σ fund postings = derived balance; Σ reserved + applied + released = reservations; every completed funded ride has exactly one apply posting; Stripe transfers match operator payables. Mismatches trigger integrity alerts (`jobs/integrityAlerts.ts` exists).
- Idempotency keys on every money endpoint (middleware exists)
- No negative balances (atomic guard); no duplicate payouts (unique index on `{ride_id, posting_kind}`)

### 7.6 Public impact dashboard (`/impact/rides`)

Real-time from ledger and ride aggregates, through `cachedAggregate`, with the cache invalidated on each posting:

| Metric | Source |
|---|---|
| Total completed rides | `rides` where `completed` |
| Participating companies / drivers | approved and active operators |
| Total commissions collected | Σ `ride_connection` postings |
| Voluntary contributions | Σ `ride_voluntary` postings |
| Free rides delivered | funded rides with coverage = 100% |
| Discounted rides delivered | 0 < coverage < 100% |
| Corporate sponsorship funding | Σ sponsor-scope credits |
| Remaining balance | derived fund balance (minus reservations) |

Each funded ride has a public, **anonymised** audit row: date, city, amount covered, funding sources, with no passenger identity. Projections like the spec's "nationwide impact calculator" appear only on a marketing page labelled **"Illustrative — not results"**, never on the dashboard.

**Corrected illustrative tables at 7%** (20 rides/day × $30, as in the spec):

| Rate | Daily | Monthly (30 d) | Annual (360 d) |
|---|---|---|---|
| 7% (required) | $42 | $1,260 | $15,120 |
| 10% (7% + 3% voluntary) | $60 | $1,800 | $21,600 |
| 15% | $90 | $2,700 | $32,400 |

Nationwide illustration at 7% (1,000 drivers × 20 × $30 × 360 days): $216,000,000 volume; $15,120,000 to the fund; ≈ 504,000 rides of $30, **before** processing costs and the funded-ride fee recycling in §7.3.

---

## 8. The Great Ice Cream Giveaway: implementation blueprint

### 8.1 What exists vs what's needed

| Exists (✅) | Needed (⬜) |
|---|---|
| `/sponsor/ice-cream-giveaway`: four packages, comparison, agreement, checkout, Diamond contact-only | Public campaign page `/ice-cream-giveaway` with the four CTAs |
| Sponsor dashboard, public sponsor profile (Gold+), admin fulfilment tracker | Customer registration; truck registration and approval |
| Events model with nullable attendance (`modules/events`) | Giveaway events: dates, locations, trucks, capacity, eligibility |
| Vendor giveaways with atomic daily caps (`growth/giveaways.service.ts`) | Redemption logging per event (complimentary) |
| Pre-registration endpoint and count | Record-attempt sales ledger (qualifying, kept separate) |
| Landing callout and nav dropdown | Public live dashboard; admin reporting; milestones |

### 8.2 New module: `src/modules/campaigns/`

Generic enough to reuse for future campaigns. The Ice Cream Giveaway is campaign `ice-cream-2027`.

| Entity | Key fields |
|---|---|
| `campaigns` | slug, name, status (`draft/active/paused/closed`), region, starts/ends, record_attempt `{ status: 'anticipated'\|'application_submitted'\|'approved'\|'withdrawn', category_text, gwr_reference, window_start, window_end }`, milestones[] |
| `campaign_truck_enrollments` | campaign_id, business_id, status (`applied/approved/rejected/withdrawn`), permits confirmed, insurance confirmed, service areas, available dates |
| `campaign_registrations` | campaign_id, user_id or contact (email/phone, hashed for dedupe), ZIP (not address), consent flags (SMS/email), source UTM, created_at |
| `campaign_events` | campaign_id, title, kind (`test_day/giveaway/sponsored_giveaway/record_attempt`), location (public point or area), starts/ends, truck_ids[], sponsor_ids[], capacity (nullable), eligibility text, status (`scheduled/live/completed/cancelled`) |
| `campaign_redemptions` | event_id, truck_id, registration_id (nullable for walk-ups), quantity, recorded_by, recorded_at, method (`qr/manual`), **kind: `complimentary`** |
| `record_attempt_sales` | event_id, order_id (a real paid order), truck_id, quantity, paid_at, **kind: `qualifying_sale`**, verification_status |

**Separation rule (hard):** complimentary redemptions and qualifying sales are **different collections**, and every dashboard figure names its kind. No query, endpoint or UI sums across them. A test asserts that no aggregate pipeline reads both.

### 8.3 Flows

- **Register for Free Ice Cream:** name, email or phone, ZIP, consent → confirmation → event reminders. Optional account; a QR "giveaway pass" for faster redemption.
- **Register Your Ice Cream Truck:** existing business → "Join the Giveaway" (or create a business first) → confirm permits and insurance (attestation) → admin approves → appears on the event roster.
- **Become a Campaign Sponsor:** goes to the existing `/sponsor/ice-cream-giveaway` checkout.
- **Join the World Record Challenge:** an interest list for the June 2027 attempt (customers, trucks, volunteers, witnesses). Wording stays "anticipated" until GWR approval is recorded in `record_attempt.status`.
- **At an event:** the truck operator opens the event → scans a pass QR, or taps "+1 walk-up" → the redemption is recorded (idempotent per tap) → the live count updates.
- **Admin:** create and edit events, assign trucks and sponsors, open and close an event, export CSV, see fulfilment progress for sponsors.

### 8.4 Public campaign dashboard

| Metric | Source | Shown as |
|---|---|---|
| Ice creams given away | Σ `campaign_redemptions.quantity` (complimentary) | "Free ice creams given away" |
| Participating trucks | approved enrollments | count |
| Registered customers | registrations | count |
| Campaign sponsors | approved sponsorships in program `ice_cream_giveaway` | logos (existing roster) |
| Communities served | distinct event areas with ≥ 1 redemption | count and list |
| Upcoming / completed events | `campaign_events` | list with dates |
| Milestones | `campaigns.milestones` | timeline ("The Road to June 2027") |
| Record-attempt sales | `record_attempt_sales` | **Only shown during an approved attempt window**, on its own panel, labelled "Qualifying sales (pending verification)" |

Before the first real event every count is **0**, shown as "0. First giveaway coming soon", never seeded numbers. Demo data is allowed only in non-production environments, with a visible ribbon.

### 8.5 Guinness World Records preparation (operational, not code)

- GWR sets the evidence requirements once a category is accepted. These commonly include independent witnesses, timed logs, photo and video evidence, and auditable transaction records. 🧭 The `record_attempt_sales` ledger, immutable timestamps and CSV export are built so they can satisfy a records audit; final requirements come from GWR. ❓ D-G1, D-G2.
- Load: a 24-hour record attempt may produce bursts. Run the planned load test (backend `LOAD_TEST_PLAN.md`) at the expected attempt rate before June.

### 8.6 Copy rules (enforced by a copy-rule test, like the existing CR tests)

- Use: "anticipated", "proposed", "preparing for", "subject to Guinness World Records approval"
- Forbidden until approval is recorded: "official attempt", "approved by Guinness", "Guinness-certified", the GWR logo
- Always show the disclaimer: *"The proposed world record attempt, final event date and qualifying sales requirements are subject to Guinness World Records approval. Complimentary giveaways are tracked separately from qualifying record-attempt sales."*

### 8.7 Phrase corrections in current live copy

| Current | Replace with |
|---|---|
| "pursuing the Guinness World Records attempt for most ice creams given away through one mobile platform in 24 hours" | "preparing for an anticipated Guinness World Records attempt in June 2027, subject to approval" (and set the category after ❓ D-G1) |
| "get your brand on every cone we hand out" | "your brand featured across our giveaway events" |
| "your brand rides along" | "your brand is part of the journey to June 2027" |

### 8.8 Effort

2.5–3.5 weeks, including the public page, dashboard, admin and the truck event tool (§18).

---

## 9. Revised sponsorship packages (about 20% more value)

### 9.1 Method

- **Prices stay the same.** James asked for more generous packages, not price changes.
- Value is measured with the **existing rate-card unit values** already in `GIVEAWAY_SPONSOR_TIERS` and `content.ts`: shout-out **$25**, giveaway video **$100**, postcard **$2**, spotlight video **$250**. No new unit prices are invented.
- Additions favour **low-marginal-cost, deliverable** items (shout-outs, spotlight videos, featured placements) over postcards, which have real print and postage cost. The postcard unit cost is not yet priced (`BOOST_POSTCARD_UNIT_COST_CENTS = 0`).

### 9.2 Great Ice Cream Giveaway: before and after (90 days)

| Benefit | Silver $3,000 | Gold $5,000 | Platinum $10,000 | Diamond $25,000 |
|---|---|---|---|---|
| Shout-outs | 10 → **20** | 30 → **45** | 60 → **80** | 120 → **150** |
| Giveaway videos | 14 (same) | 20 → **24** | 40 → **48** | 80 → **96** |
| Postcards | 500 → **550** | 1,000 (same) | 2,500 → **3,000** | 5,000 → **6,500** |
| Spotlight videos | 0 → **1** | 0 → **1** | 1 → **2** | 3 → **4** |
| Reporting | Final | Final → **Monthly** | Monthly | Monthly |
| Logo, profile, recognition, co-brand, exclusivity | unchanged | unchanged | unchanged | unchanged |

**Value added (at existing unit values):**

| | Silver | Gold | Platinum | Diamond |
|---|---|---|---|---|
| Shout-outs | +$250 | +$375 | +$500 | +$750 |
| Videos | — | +$400 | +$800 | +$1,600 |
| Postcards | +$100 | — | +$1,000 | +$3,000 |
| Spotlight videos | +$250 | +$250 | +$250 | +$250 |
| Monthly reporting (existing $250 line) | — | +$250 | — | — |
| **Added value** | **+$600** | **+$1,275** | **+$2,550** | **+$5,600** |
| Rate-card value before | $2,900 | $6,000 | $12,600 | $27,250 |
| **Rate-card value after** | **$3,500** | **$7,275** | **$15,150** | **$32,850** |
| Increase | +20.7% | +21.3% | +20.2% | +20.6% |
| Value ÷ price after | 1.17× | 1.46× | 1.52× | 1.31× |

Notes:
- **Silver currently gives a sponsor less rate-card value ($2,900) than they pay ($3,000).** After the change it is $3,500.
- Platinum's existing "dedicated spotlight" and "co-branded giveaway" remain included but unvalued, as today. Only the *added* spotlight video is valued.

### 9.3 Operational dependencies (must be true before selling the new packages)

| Item | Capacity check |
|---|---|
| Videos | A full roster (e.g. 2 Silver, 2 Gold, 1 Platinum, 1 Diamond) needs ≈ 28 + 48 + 48 + 96 = **220 videos in 90 days, ≈ 17 per week**, plus spotlights. ❓ D-S2: who produces them, and to what format? |
| Postcards | Print and mail vendor contracted (open item MB-8); unit cost known; distribution list and areas documented |
| Shout-outs | Channels named in the agreement (which accounts, follower counts) |
| Tracking | The existing fulfilment tracker counts each deliverable. Extend its tier definitions with the new quantities (data change). |
| Agreement | Benefit quantities are rendered from the tier table into the sponsorship agreement |

### 9.4 Annual platform sponsorship: the price-list conflict comes first

Two lists are live (F7):
- **Landing page:** Silver $10K, Gold $50K, Platinum $100K, Diamond $500K, Kingdom Legacy $1M per year
- **Checkout/backend:** Community $99/mo, Launch partner $299/mo, Founding partner $999/mo

❓ **D-S1:** Which is the real offer? 🧭 Recommendation: if the annual tiers are current, move them into the backend (`SPONSOR_TIERS`, `priceMode: 'annual'`). Make the top two tiers contact-only (as Diamond is for the giveaway). Self-serve card payments of $100K+ are unusual, and these tiers imply negotiated terms. The landing page should then **read** the backend list instead of keeping its own copy.

**+20% proposal for the annual tiers (quantities only; they have no per-item rate card yet):**

| Tier | Shout-outs | Videos | Postcards |
|---|---|---|---|
| Silver $10K | 100 → 120 | 48 → 58 | 5,000 → 6,000 |
| Gold $50K | 365 → 438 | 100 → 120 | 10,000 → 12,000 |
| Platinum $100K | 730 → 876 | 200 → 240 | 50,000 → 60,000 |
| Diamond $500K | 730 → 876 | 300 → 360 | 20,000 → 24,000 ⚠️ (C7) |
| Kingdom Legacy $1M | 730 → 876 | 365 → 438 | 500,000 → 600,000 |

⚠️ 600,000 postcards a year is a major print and postage commitment (≈ 50,000 a month). It needs a costed print contract before it is offered, and the C7 inconsistency needs fixing first.

### 9.5 Pages and process changes

- Cards, comparison tables and detail tables render from **one tier source** (the backend), showing "was / now" during a launch window (🧭 optional)
- **Sponsor inquiry form:** replace the `mailto:` links with a form (`POST /sponsors/inquiries`: name, company, tier, budget, message) → admin inbox and a notification. A `mailto:` silently fails on devices with no mail app.
- Verify end to end: purchase → agreement → pay → admin approve → fulfilment tracker shows the new quantities → sponsor dashboard. Resolve the failing sponsorship tests (F15) as part of this.

---

## 10. Social-sharing rewards architecture

### 10.1 Starting point: the reward engine already exists

The ping system (`growth/ping.service.ts`) is a working, fraud-hardened paid-sharing engine:
- The vendor funds a **prepaid budget** by card; it is credited only when the payment succeeds
- A **per-share tip** set by the vendor
- **Gates:** budget solvency, per-sender daily cap (10), one paid tip per recipient per vendor, device dedupe
- A tip is paid **only when the recipient converts** (new or dormant user, acts within 24h, not the sender, not the sender's device)
- **Payout:** the tip moves budget → sharer payable → Connect transfer; it stays a visible payable if the sharer hasn't onboarded

This answers the hardest requirement, "do not falsely claim a share was verified". The system never verifies the *post*. It verifies the **outcome**: a real new person arrived through the sharer's link and did something. That is what a business actually pays for, and it's the honest design.

### 10.2 What to add: promotion campaigns

| Entity | Fields |
|---|---|
| `promotion_campaigns` | business_id, type (`going_live/popup/special_offer/giveaway/event/announcement`), title, description, media[] (image/video via the storage module), starts_at, ends_at, reward_per_conversion_cents, budget_cap_cents (draws on the ping budget), qualifying_action (`visit_profile/follow/order/wave/claim_offer`), max_rewards_per_sharer, status (`draft/pending_review/live/paused/ended`), rules_version |
| `share_links` | campaign_id, sharer_id, code (unique), created_at |
| `share_events` | link_id, kind (`intent/click`), platform (`copy/sms/whatsapp/facebook/x/instagram_story/tiktok/native`), device hash, at |
| `share_conversions` | link_id, recipient_user_id, action, at, eligibility result and reason |
| `share_rewards` | conversion_id, amount, status (`pending_review/approved/rejected/paid/held`), reviewer, ledger posting id |

**Rules are data, not code:** reward amounts, caps, qualifying action, review threshold and allowed platforms are campaign fields within admin-set platform bounds, so no deploy is needed to change them.

### 10.3 Verification vocabulary (shown to everyone exactly like this)

| Status | Meaning | Paid? |
|---|---|---|
| **Shared (unverified)** | The participant tapped a share button. We can't see whether they posted. | No |
| **Link clicked** | Someone opened the participant's unique link | No |
| **Qualified** | A new person completed the campaign's qualifying action | Eligible |
| **Approved** | Passed fraud checks (auto, or admin review above a threshold) | Yes → payout |
| **Rejected** | Failed a rule (reason shown) | No |

Platform notes: the Web Share API, WhatsApp, SMS and copy-link are all intent-only. Facebook's share dialog doesn't return proof of posting. Instagram and TikTok have no web share-to-feed. That is why reward eligibility is attached to **link outcomes on every platform**, and why the UI never says "verified share".

### 10.4 Compliance

- **FTC endorsement disclosure:** a sharer who is paid for promoting a business must disclose it. Pre-fill share text with "#ad" or "Paid partner" and show the rule before a sharer joins. ❓ D-SH3 confirms the wording with counsel.
- **Tax:** reward payouts go through Stripe Connect, which handles 1099 thresholds for connected accounts
- **Age:** sharers must be 18 or older to earn rewards (minors handled only through §11)

### 10.5 Workflows

1. **Business:** Vendor dashboard → Promotions → New → type, copy, media, dates → reward per qualified conversion, cap, qualifying action → fund or confirm the budget → publish. Optional admin review for the first campaign → followers notified (existing notifications, respecting mutes and the hourly ceiling).
2. **Participant:** "Earn by sharing" feed (live campaigns near them, with the reward shown up front) → Join → unique link → share sheet with the disclosure pre-filled → status timeline → reward history → payout.
3. **Reward approval:** conversion qualifies → auto-approve under the threshold; above it, or when fraud signals fire → admin review queue → approve or reject → ledger posting → payout job.
4. **Business reporting:** per campaign: shares (intent), clicks, conversions, rewards paid, cost per conversion, remaining budget; CSV export.

**Effort:** 2–3 weeks (§18).

---

## 11. Future Entrepreneurs (youth consignment and fundraising) architecture

### 11.1 Status and gating

This is a **proposed future program**. 🧭 Recommendation: build it in two stages.

- **Stage A (now, ~1 week):** public information page, the illustrative calculator (clearly labelled), and interest lists for guardians, suppliers, sponsors and organisations. **No minor accounts, no inventory, no money.**
- **Stage B (after counsel, ~6–8 weeks):** the full program below, behind a default-deny feature gate. It opens only with written legal sign-off covering COPPA, California child-labour and work-permit rules, door-to-door and street-sales rules for minors, consumer-protection and product-safety rules, and the consignment agreements. ❓ D-Y1.

### 11.2 Core design rule: the guardian is the account holder and the contracting party

- **The guardian creates the account.** The youth is a **managed participant profile** under the guardian's account, not an independent user. For under-13s this is how COPPA verifiable parental consent is handled: the guardian is the one giving consent and providing the data.
- The guardian passes identity verification (existing KYC, Silver tier or higher) and attests to guardianship. ❓ D-Y2: document proof of guardianship, or attestation?
- **All agreements, inventory acceptance, payment accounts and withdrawals are the guardian's.** Stripe Connect can't onboard minors, and minors must never enter contracts or hold debts here.
- **The youth can log in only with guardian-created, limited credentials** (13+), and sees their campaign, products and progress. They have no payout access and no messaging with strangers.

### 11.3 Data minimisation (privacy by design)

| Data | Rule |
|---|---|
| Youth name | First name plus last initial on public pages |
| Age | Store **birth year** (or age band) only, to enforce limits |
| Address and precise location | Never collected for the youth; never shown publicly |
| Photos | Optional; guardian-approved; no faces of other children |
| Public fundraising page | Goal, category, progress, products, a QR code. No school name unless an org campaign opts in. No location. |
| Contact | All buyer contact goes through the platform to the **guardian** |
| Retention | Delete youth data at program exit plus N days (❓ D-Y5) |

### 11.4 Workflow mapped to existing modules

| Step | Implementation | Reuse |
|---|---|---|
| 1. Application | The guardian creates the youth profile and campaign (goal, category) | New `youth_profiles`, `fundraising_campaigns` |
| 2. Consent | Versioned e-consent (`agreements` module, `assertAccepted('youth_guardian')`) | Agreements clickwrap |
| 3. Review | Admin queue: approve or reject with reasons | Admin triage stream |
| 4. Product selection | The youth proposes; **the guardian approves** | Consignment catalogue (hubs = suppliers) |
| 5. Inventory responsibility | **The guardian** accepts the consignment checkout | Consignment checkout (the guardian is the party) |
| 6. Selling | Approved activities only (§11.6) | — |
| 7. Supplier reimbursement | Settlement pays the supplier cost first | Consignment settlement split |
| 8. Proceeds | Credited to the guardian's payable, tagged to the youth campaign | Ledger |
| 9. Returns | Consignment return flow, **no fee, no debt** | Returns (but see §11.5) |

### 11.5 Money rules (different from adult consignment)

- **Commission:** a new fee type `youth_consignment` at **100 bps (1%)**. It is separate from the rideshare 7% and from adult consignment (8–10%).
- **The 1% goes to a restricted youth fund:** `community_fund_payable` scope `youth:<program>`. Never withdrawable; it funds participants' shipping, supplies and starter inventory.
- **No debt, no interest, no collections against minors.** Adult consignment's cash-sale path creates an unsecured seller debt (`consignment_cash`). **That path is disabled for youth.** Youth sales are card or QR only, so the money is collected at the point of sale and no shortfall can arise. Unreturned or damaged stock is handled between the supplier and the **guardian** under the agreement, with sponsor-funded loss cover as an option. ❓ D-Y3.
- **Processing cost:** 1% of $20 is $0.20, but card processing on $20 is about $0.88. ❓ D-Y4: who pays processing? The spec says "covered separately", which means sponsors or operating revenue.

**Illustrative transaction (processing and tax excluded, as in the spec):** retail $20.00 − supplier $8.00 − commission $0.20 = **$11.80** youth proceeds; + optional $5.00 customer contribution = **$16.80** raised.

### 11.6 Safety rules (encoded, not just written)

- No door-to-door selling, no meeting strangers, no unsupervised selling. Selling activities come from a **guardian-approved list** (school event, church event, family network, organisation table) with a responsible adult named.
- **No public location sharing**: youth never appear on the live map.
- No messaging between youth and buyers. Buyer questions go to the guardian.
- Restricted merchandise: an allow-list of categories only (no food requiring permits unless packaged and approved, nothing age-restricted). Suppliers attest to product-safety compliance (e.g. CPSIA for children's products).
- **No recruitment commissions and no required purchases** (a test checks that no youth flow contains a payment from the youth side)
- Contributions are labelled **"voluntary contributions — not tax-deductible"** unless the campaign is run by a qualifying nonprofit organisation (org portal). ❓ D-Y6.

### 11.7 Levels (proposed limits, never automatic credit)

| Level | Max inventory value | Unlock condition (🧭 proposed) |
|---|---|---|
| Junior Entrepreneur | $50 | Approved application |
| Community Entrepreneur | $100 | 1 completed consignment, ≥ 80% sold or returned in good condition |
| Rising Entrepreneur | $250 | 2 completed |
| Advanced Entrepreneur | $500 | 3 completed, no open issues |
| Youth Business Leader | $1,000 | 5 completed + guardian re-approval + supplier authorisation |
| Sponsored Entrepreneur | $5,000 | **Sponsor-funded inventory only** + admin approval |

Every level increase needs explicit guardian approval (step-up), and a supplier can always set a lower limit.

### 11.8 Portals

Youth · Guardian · Supplier (hub dashboard extension) · Sponsor (extends the sponsor module with `program: 'future_entrepreneurs'`, using the $25–$5,000+ levels as one-time contributions to the restricted fund or to a named participant) · Customer (buy, contribute) · School/Organisation (group campaigns; roster of participants under their guardians) · Admin (applications, suppliers, inventory, disputes, compliance) · Finance (commission and fund) · Pay It Forward (public fund report).

---

## 12. Database schema and API changes

All new collections follow the house conventions: snake_case fields, `created_at`/`updated_at` timestamps, `defineModel`, Zod schemas feeding OpenAPI, the immutable plugin on money rows, and `migrate-mongo` migrations.

### 12.1 New and extended collections

| Collection | Module | Key indexes |
|---|---|---|
| `driver_profiles` (**extend**) | delivery → shared | `capabilities`, `status` |
| `transport_operators` | transport | `{status}`, `{owner_user_id}` unique |
| `operator_members` | transport | `{operator_id, user_id}` unique |
| `vehicles` | transport | `{operator_id}`, `{plate, state}` unique |
| `operator_documents` | transport | `{subject_type, subject_id, doc_type}`, `{expires_at}` |
| `fare_tariffs` | transport | `{operator_id, version}` unique |
| `rides` | transport | `{status, city}`, `{passenger_id, created_at}`, `{driver_id, status}`, 2dsphere on pickup |
| `ride_offers` | transport | `{ride_id, driver_id}` unique; TTL on expired |
| `ride_credit_reservations` | transport | `{ride_id}` unique; `{passenger_id, day_key}` unique partial (live) |
| `campaigns` | campaigns | `{slug}` unique |
| `campaign_truck_enrollments` | campaigns | `{campaign_id, business_id}` unique |
| `campaign_registrations` | campaigns | `{campaign_id, contact_hash}` unique |
| `campaign_events` | campaigns | `{campaign_id, starts_at}`, 2dsphere |
| `campaign_redemptions` | campaigns | `{event_id, recorded_at}`, idempotency key unique |
| `record_attempt_sales` | campaigns | `{event_id}`, `{order_id}` unique |
| `promotion_campaigns` | growth | `{business_id, status}`, `{status, ends_at}` |
| `share_links` | growth | `{code}` unique, `{campaign_id, sharer_id}` unique |
| `share_events` | growth | `{link_id, at}`; TTL 180 d |
| `share_conversions` | growth | `{link_id, recipient_user_id}` unique |
| `share_rewards` | growth | `{conversion_id}` unique, `{status}` |
| `sponsor_inquiries` | sponsors | `{status, created_at}` |
| `youth_profiles` | youth | `{guardian_user_id}` |
| `guardian_links` | youth | `{guardian_user_id, youth_profile_id}` unique |
| `youth_consents` | youth (via agreements) | `{youth_profile_id, agreement_version}` |
| `fundraising_campaigns` | youth | `{slug}` unique, `{youth_profile_id}` |
| `youth_levels` | youth | `{youth_profile_id}` unique |

**Ledger additions:** fund scopes `transport:<city>`, `transport:<city>:sponsor:<id>`, `youth:<program>`. Fee types `ride_connection` (700 bps), `youth_consignment` (100 bps). Posting kinds `ride_fee`, `ride_voluntary`, `ride_fund_reimbursement`, `share_reward`, `youth_fund_fee`. Add each to `NORMAL_BALANCE`: omitting one is already a compile error.

### 12.2 API surface (new endpoints, grouped)

| Group | Endpoints |
|---|---|
| Transport — operator | `POST /transport/operators`, `GET/PATCH /transport/operators/:id`, `POST /transport/operators/:id/members/invite`, `POST /transport/operators/:id/vehicles`, `POST /transport/documents` (presigned), `PUT /transport/operators/:id/tariff`, `POST /transport/shift/start\|end` |
| Transport — passenger | `POST /rides/estimate`, `POST /rides`, `GET /rides/:id`, `POST /rides/:id/cancel`, `POST /rides/hail` (wave down), `GET /rides/mine`, `GET /ride-credits/mine` |
| Transport — driver | `GET /rides/offers`, `POST /rides/:id/accept`, `POST /rides/:id/arrived\|start\|complete`, `POST /rides/:id/position` |
| Transport — admin | `GET /admin/transport/queue`, `POST /admin/transport/documents/:id/decide`, `POST /admin/transport/operators/:id/suspend` |
| Ride fund | `POST /ride-fund/contributions`, `GET /impact/rides` (public), `GET /impact/rides/ledger` (public, anonymised) |
| Campaigns | `GET /campaigns/:slug` (public), `GET /campaigns/:slug/stats` (public), `POST /campaigns/:slug/registrations`, `POST /campaigns/:slug/trucks`, `GET /campaigns/:slug/events`, `POST /campaign-events/:id/redemptions`, admin CRUD for events, enrollments and exports |
| Sharing | `POST /promotions`, `PATCH /promotions/:id`, `GET /promotions/feed` (near me), `POST /promotions/:id/join` → link, `GET /s/:code` (redirect + click), `GET /share-rewards/mine`, `GET /admin/share-rewards/queue`, `POST /admin/share-rewards/:id/decide`, `GET /promotions/:id/report` |
| Sponsors | `POST /sponsors/inquiries`, `GET /admin/sponsors/inquiries` |
| Youth (Stage B) | `POST /youth/profiles`, `POST /youth/:id/consent`, `POST /youth/:id/campaigns`, `POST /youth/campaigns/:id/products/approve`, `GET /f/:slug` (public page), `POST /youth/campaigns/:id/contributions`, admin review endpoints |
| Youth (Stage A) | `POST /interest` with `program: 'future_entrepreneurs'` and role |

Every write endpoint takes an idempotency key, has a rate limit, a Zod schema, an authorisation check and an audit write. New pages are added to the route-coverage and reachability gates.

### 12.3 Third-party integrations

| Need | Service | Status |
|---|---|---|
| Directions and ETAs for fare estimates | Mapbox Directions / Matrix API | **New usage** on the existing Mapbox account; check the pricing tier |
| Live payments | Stripe (production) | **Not yet live**: launch blocker |
| Email/SMS | e.g. Postmark + Twilio (adapter interface exists) | **New subscriptions** |
| Document scanning | ClamAV or an S3 malware scan | **New** |
| Background checks (taxi) | Checkr or equivalent; may be satisfied by city permits | ❓ D-R5 |
| Postcards | PostcardMania (credential outstanding) or another vendor | Pending |
| Video hosting (tutorials) | YouTube (unlisted) or Mux | **New** |
| GWR | Guinness World Records application | James to submit |

### 12.4 Background jobs

Ride offer expiry and rebroadcast (30s) · scheduled-ride release (1m) · document expiry sweep (daily) · ride-fund reconciliation (daily) · credit expiry (daily) · share-reward auto-approval and payout (5m) · promotion end (5m) · campaign event open and close (1m) · campaign stats cache refresh (event-driven + 60s) · youth consent re-confirmation reminders (monthly).

### 12.5 File storage

Private bucket for licences, insurance, permits and registrations: server-side encryption, presigned uploads, content-type and size validation, malware scan before review, access limited to admins and the owner, every access logged, retained per policy. Public bucket for campaign media, logos and business images, processed through image optimisation.

---

## 13. Security, privacy and compliance assessment

| Area | Risk | Control |
|---|---|---|
| Authentication | Account takeover on payout accounts | Clerk MFA required for operators, guardians and admins; step-up for payout changes |
| Authorisation | Cross-tenant access (operator to operator, guardian to youth) | Ownership checks in services; tests that assert 403 (house pattern) |
| Validation | Injection, mass assignment | Zod on every route; narrow update schemas |
| Uploads | Malware, PII leakage | Private bucket, scan, presign, MIME sniff, size caps |
| Rate limiting | Hail and share spam, registration floods | Per-user and per-IP limits on hail, ride, share and registration endpoints; CAPTCHA on public registration |
| Money | Double charge, negative fund, duplicate payout | Idempotency (fixed race), atomic guards, unique indexes, reconciliation |
| Fund fraud | Collusive fake funded rides | §7.4 controls; per-driver funded share cap; review queue |
| Share fraud | Self-referral farms | Existing ping gates + conversion requirement + review threshold |
| Location | Exposing passengers or minors | Staged address disclosure (pattern exists); youth never on the map; coarse public data |
| Minors | COPPA, CCPA/CPRA (under-16 data), child labour, contracting | §11: guardian-held accounts, minimal data, legal gate |
| Verification documents | Sensitive PII | Encrypted, least access, retention limits, access log |
| Audit | Repudiation | `writeAudit` on every state change in the new modules |
| Pen test | Unknown unknowns | Third-party pen test before rideshare and youth launch (open item 9.17) |
| Legal pages | No terms or privacy at all (F11) | Attorney text **before** any payment |

**Compliance items needing counsel (not code):** transportation licensing and dispatch rules per city; GWR terms and use of the GWR name; sponsorship agreement deliverables; FTC endorsement disclosure wording; youth program (COPPA, California labour code, product safety, charitable-solicitation and tax wording); privacy policy; terms of service.

---

## 14. Tutorial and promotional video production plan

### 14.1 Rules

- **Record only from the production build with demo mode off**, after Phase 2 (the redesign changes every screen). Videos recorded on today's UI would be out of date within weeks.
- Each video is 60–120 seconds, has captions (WCAG), shows only test accounts with consenting people, and never shows real customer data.
- Each video covers one task. The title is the task ("How to register your ice cream truck").
- A feature that isn't live gets **no tutorial**, and a promotional video may describe it only as "coming soon".

### 14.2 Tutorial inventory (no major feature omitted)

| # | Audience | Tutorial | Live today? |
|---|---|---|---|
| T1 | Everyone | What is StreetServes? (map, wave, order) | Yes |
| T2 | Customer | Create an account and verify your identity | Yes |
| T3 | Customer | Find businesses on the map: filters, list, profile | Yes (after Phase 2) |
| T4 | Customer | Wave down a vendor and join a line | Yes |
| T5 | Customer | Order, pay, tip and track | Needs live Stripe |
| T6 | Customer | Book a service appointment | Yes |
| T7 | Customer | Pay It Forward: buy for the next person, use a gift | Yes |
| T8 | Customer | Gifting and Spot Me | Yes |
| T9 | Customer | Reviews, disputes and refunds | Yes |
| T10 | Customer | Notifications and privacy settings | Yes |
| T11 | Vendor | Register your mobile business and documents | Yes |
| T12 | Vendor | Go live, set location, manage the queue and orders | Yes |
| T13 | Vendor | Menus, Today's Special, flash sales | Yes |
| T14 | Vendor | Boost campaigns and postcards | Postcards pending vendor |
| T15 | Vendor | Franchise Mode: run multiple trucks | Yes |
| T16 | Vendor | Promotions and sharing rewards | After Phase 7 |
| T17 | Sharer | Earn by sharing: links, disclosure, rewards | After Phase 7 |
| T18 | Seller | Consignment: reserve, sell, return | Yes |
| T19 | Hub | Run a consignment hub | Yes |
| T20 | Seller | Rent-to-Own | After attorney (M-1) |
| T21 | Driver | Delivery Assist | Gated |
| T22 | Taxi driver | Register, upload documents, go on shift | After Phase 3 |
| T23 | Taxi company | Register a company, vehicles, drivers | After Phase 3 |
| T24 | Passenger | Request, schedule and wave down a ride | After Phase 3 |
| T25 | Passenger | Ride credits and sponsoring a ride | After Phase 4 |
| T26 | Sponsor | Choose a package, sign, pay, upload a logo | Yes (once demo mode is off) |
| T27 | Sponsor | Your sponsor dashboard and reports | Yes |
| T28 | Ice cream | Register for free ice cream and redeem at an event | After Phase 5 |
| T29 | Ice cream | Register your truck and log giveaways at an event | After Phase 5 |
| T30 | Admin | Verification queues, sponsor fulfilment, campaign events | Internal |
| T31 | Guardian | Future Entrepreneurs: consent and supervision | After legal approval |
| T32 | Youth | Your fundraising page | After legal approval |

### 14.3 Script template

```
TITLE: How to register your ice cream truck for the Great Ice Cream Giveaway
LENGTH: ~90s  |  AUDIENCE: ice cream truck owners  |  PREREQ: a StreetServes business account
[0–8s]  HOOK (presenter or VO over a truck shot): "Want your truck at the next
        StreetServes free ice cream day? Here's how to sign up in two minutes."
[8–25s] SCREEN: streetserves.com/ice-cream-giveaway → tap "Register Your Ice Cream Truck".
        VO: "Start on the giveaway page and tap Register Your Ice Cream Truck."
[25–55s] SCREEN: select your business → confirm permits and insurance → choose
        available dates → submit.  VO walks each field; callout: "We'll review
        within X business days."
[55–75s] SCREEN: notification "You're approved" → event roster → "Log a giveaway"
        button at the event.  VO: "On the day, tap +1 for each free ice cream."
[75–90s] CTA: "Every cone counts toward the road to June 2027. Register today."
        DISCLAIMER card (§8.6 text).
RECORDING: 1080×1920 phone capture (Android + iOS), 60fps, test account
"Demo Creamery (test)", clean status bar, captions burned in + .srt.
```

### 14.4 Promotional concepts

1. **"Your city is open for business"** (60s, brand): the map at dusk; trucks lighting up; wave, order, smile; ends on the URL.
2. **"The Road to June 2027"** (45s, campaign): Test Day footage, counter rising, trucks, sponsors' logos (approved only), "anticipated record attempt" end card.
3. **"Every Ride Gives Back"** (45s, rideshare; after launch): a driver, a passenger, a funded ride, the fund dashboard.
4. **"Sponsor the smiles"** (30s, B2B): what a sponsor actually receives (postcard, shout-out, logo on the map) with rate-card figures labelled as proposed.
5. **"Give young people an opportunity today"** (after legal approval only; illustration, no minors filmed).

**Production roadmap:** scripts (1 week) → record T1–T13 and T26–T27 after Phase 2 → T28–T29 before Test Day → the remainder as each phase ships. Host on YouTube or Mux and embed in `/help`, with a video sitemap entry.

---

## 15. SEO and performance plan

| Item | Action |
|---|---|
| `metadataBase` | Set to `https://streetserves.com` in the root layout so OG and Twitter URLs are absolute (currently relative, which breaks link previews) |
| Canonical | `alternates.canonical` on every public page |
| Sitemap | `src/app/sitemap.ts`: landing, sponsor pages, campaign, impact pages, public business profiles (**approved and active only**), public sponsor profiles, public operator profiles |
| Robots | Keep the admin and API disallows; add the dashboards, `/pay`, `/verify`, `/s/` (share redirects) and youth pages (`noindex` on youth pages) |
| Titles and descriptions | Unique per page, ≤ 60 and ≤ 155 characters; brand per ❓ C4 |
| Structured data | `Organization` (exists; fix `areaServed`), `FAQPage` (exists), `FoodEstablishment`/`LocalBusiness` on business profiles (no `aggregateRating` unless the reviews are real and on-page), `Event` for giveaway events, `Offer` for sponsorships |
| OG images | `next/og` per page, 1200×630 |
| Local SEO | Location landing pages **only where real active vendors exist** (e.g. "/san-jose/food-trucks" once ≥ N real listings), never thin or duplicated templates |
| Performance | `next/image` everywhere; lazy-load map layers and campaign media; keep the map route under its 260 KB budget; Lighthouse CI thresholds (exist) on new public pages; fonts subset and preloaded |
| Measurement | Search Console and analytics (privacy-respecting) after launch |

---

## 16. Phased implementation roadmap

The brief numbers the phases 1–10. This section keeps that numbering but **recommends a different build order**, driven by the June 2027 date and the legal gates:

> **Recommended order:** 1 → 6 → 2 → 5 → 8A → 7 → *(campaign hardening)* → 3 → 4 → 9 (continuous) → 10 → 8B (after legal sign-off)

Why: Phases 1, 6 and 5 are what James, sponsors and Andy's ice-cream pilot see first, and they don't need any new legal approval. Rideshare (3, 4) needs city-by-city legal clearance that takes calendar time anyway. Youth (8B) is legally gated by design.

### Phase 1: Audit fixes and stabilisation

| | |
|---|---|
| **Objectives** | Remove every false claim; turn demo mode off in production; restore sponsor checkout; one sponsorship price list (pending D-S1); legal pages in place (attorney text); SEO basics; green test suites |
| **Reuse** | `content.ts` launch-state helper `v()`; `marketingConfig`; existing honest empty-state patterns |
| **Frontend** | F1–F14 fixes; demo-mode production build guard plus ribbon; `/terms`, `/privacy` routes; `metadataBase`, `sitemap.ts`, canonical; fix the `/verify/complete` reachability allowlist |
| **Backend** | Root-cause the failing sponsorship and loyalty tests (F15); sponsor inquiry endpoint |
| **Database** | `sponsor_inquiries` |
| **API** | `POST /sponsors/inquiries` |
| **Third parties** | Vercel env change; attorney for terms and privacy |
| **Security** | Verify no demo fixtures are bundled into production (tree-shake check) |
| **Testing** | Copy-rule test for forbidden claims ("Nationwide", "guaranteed", "approved by Guinness"); build-guard test; both suites green |
| **Depends on** | D-S1, C4, C5 decisions |
| **Effort** | ~2 developer-weeks |
| **Done when** | Production shows no sample businesses; every claim in §17.4 passes; sponsor checkout completes in test mode end to end; both suites green |

### Phase 2: UI/UX and map upgrade

| | |
|---|---|
| **Objectives** | Brighter palette, icon system, imagery, responsive audit, map §5 |
| **Reuse** | Tokens, glass mixin, primitives, `Map.tsx`, `MapPin.tsx`, `DiscoverySheet.tsx`, the Map Redesign spec |
| **Frontend** | Token lift (§4.2); `<Icon>` primitive plus category glyphs; landing icon replacement; theme toggle in headers; map LOD, clustering, control rail, layer sheet, desktop side panel; empty and denied states; image pipeline |
| **Backend** | Category registry gains `glyph` and `hue` |
| **Database** | Category fields (migration) |
| **API** | `/catalog/categories` returns glyph and hue |
| **Third parties** | Photographer for Test Day (releases); stock licences |
| **Security** | — |
| **Testing** | Contrast validator; icon render test; Playwright screenshots at 5 widths × 2 themes; overflow assertions; bundle gate |
| **Depends on** | Phase 1 |
| **Effort** | ~4 weeks |
| **Done when** | James approves before/after screenshots; every icon renders on Android Chrome, iOS Safari and desktop; map route within budget; AA contrast passes |

### Phase 3: Rideshare and independent operator registration

| | |
|---|---|
| **Objectives** | Operators, drivers, vehicles, documents, tariffs, passenger booking, dispatch, tracking |
| **Reuse** | `driver_profiles`, delivery dispatch and accept, wave-down, `live_sessions`, Franchise invites, payments gateway, feature gates |
| **Frontend** | `/ride`, `/drive/taxi`, `/operator`, `/admin/transport`, taxi map layer |
| **Backend** | `modules/transport`; fee type `ride_connection` (700 bps); payment authorise and capture; expiry sweeps |
| **Database** | §12.1 transport collections |
| **API** | §12.2 transport groups |
| **Third parties** | Mapbox Directions; malware scanning; background checks (D-R5); counsel per city |
| **Security** | Document privacy; staged address disclosure; no ranking by contribution (test-pinned) |
| **Testing** | State machine; fee breakdown at 7%; ranking-independence test; document expiry suspension; cross-operator 403s |
| **Depends on** | Phase 1; D-R1–D-R5 |
| **Effort** | ~6–7 weeks |
| **Done when** | In a test city with the gate open: a driver registers → is approved → goes on shift → a passenger requests → accept → complete → the receipt shows correct lines → the operator payout is correct |

### Phase 4: Pay It Forward transportation

| | |
|---|---|
| **Objectives** | Ride fund, credits, funded rides, reimbursements, public dashboard |
| **Reuse** | `communityFund.ts` (reserve/apply/release, no-withdrawal surface test), the ping fraud toolkit, `cachedAggregate`, integrity alerts |
| **Frontend** | Credits wallet; funded-ride checkout line; sponsor-a-ride sheet; `/impact/rides`; driver impact panel |
| **Backend** | `transport:<city>` scope; eligibility engine (D-P4); reconciliation job |
| **Database** | `ride_credit_reservations`; ledger posting kinds |
| **API** | Ride-fund contributions; public impact endpoints |
| **Third parties** | — |
| **Security** | Collusion controls (§7.4); unique indexes; reconciliation alerts |
| **Testing** | Fund can't go negative under concurrency; funded ride pays the driver the full fare; fee recycles (D-P2); reconciliation catches seeded drift |
| **Depends on** | Phase 3; D-P1–D-P4 |
| **Effort** | ~2.5–3 weeks |
| **Done when** | Every funded ride traces to its postings and sources; the dashboard equals the ledger; seeded drift raises an alert |

### Phase 5: Ice Cream Giveaway campaign

| | |
|---|---|
| **Objectives** | Public campaign page, registrations, truck enrollment, events, redemptions, record-attempt ledger, dashboard, admin reports |
| **Reuse** | Sponsors module, fulfilment tracker, events model, giveaway cap pattern, pre-registration, notifications |
| **Frontend** | `/ice-cream-giveaway`; registration forms; truck event tool (+1 / scan); admin events; dashboard; map event layer |
| **Backend** | `modules/campaigns` |
| **Database** | §12.1 campaign collections |
| **API** | §12.2 campaigns |
| **Third parties** | Email/SMS provider for reminders (open item) |
| **Security** | CAPTCHA and rate limits on public registration; idempotent redemption taps; contact hashing |
| **Testing** | Complimentary and qualifying never summed (test); zero-state copy; "anticipated" copy rule; load test at the expected event rate |
| **Depends on** | Phase 1 (and Phase 2 for the map layer); D-G1–D-G3 |
| **Effort** | ~2.5–3.5 weeks |
| **Done when** | A rehearsal Test Day in staging records registrations → redemptions → live dashboard → CSV export, with correct figures |

### Phase 6: Sponsorship improvements

| | |
|---|---|
| **Objectives** | +20% value (§9), one price list, inquiry form, verified purchase flow |
| **Reuse** | `GIVEAWAY_SPONSOR_TIERS`, checkout, agreements, fulfilment tracker |
| **Frontend** | Cards, comparison and detail tables from one source; inquiry form |
| **Backend** | Tier data change; annual tiers moved to the backend (if D-S1 says so) |
| **Database** | — (tiers live in code by design) |
| **API** | `GET /sponsors/tiers` returns the revised quantities |
| **Third parties** | Print vendor quote for the postcard increases |
| **Security** | Server-side price derivation (exists) |
| **Testing** | Tier snapshot test; fulfilment counts match the tiers; the agreement renders the quantities |
| **Depends on** | James approves §9 (D-S3) |
| **Effort** | ~1 week |
| **Done when** | Every sponsorship surface shows the same revised numbers and a test purchase lands in the roster with the new fulfilment targets |

### Phase 7: Social-sharing rewards

| | |
|---|---|
| **Objectives** | Promotion campaigns on top of the ping engine (§10) |
| **Reuse** | Ping budget, tips, fraud gates, payout rail, notifications, storage |
| **Frontend** | Vendor Promotions tab; "Earn by sharing" feed; share sheet with disclosure; reward timeline; admin review queue; business report |
| **Backend** | Campaign and link layer; conversion attribution; approval workflow |
| **Database** | §12.1 sharing collections |
| **API** | §12.2 sharing |
| **Third parties** | — (no social APIs needed for the outcome-based design) |
| **Security** | Fraud gates; review threshold; 18+ for rewards |
| **Testing** | No reward without a qualified conversion; duplicate claims refused; "verified" never appears for intent-only shares (copy test); budget never overdrawn |
| **Depends on** | Phase 1; D-SH1–D-SH3 |
| **Effort** | ~2.5 weeks |
| **Done when** | A vendor publishes a campaign → a sharer shares → a new user converts → the reward is approved and paid → the vendor report reconciles to the ledger |

### Phase 8: Youth entrepreneurship

| | |
|---|---|
| **Objectives** | **8A:** information page, labelled calculator, interest lists. **8B:** the full program (§11) after legal sign-off. |
| **Reuse** | Consignment lifecycle, agreements, KYC, community fund, sponsors, admin triage |
| **Frontend** | 8A: `/future-entrepreneurs`. 8B: guardian, youth, supplier, org and admin portals; public fundraising page |
| **Backend** | 8B: `modules/youth`; `youth_consignment` fee; youth fund scope; disabled cash/debt path |
| **Database** | §12.1 youth collections |
| **API** | §12.2 youth |
| **Third parties** | Counsel (blocking); KYC for guardians |
| **Security** | Data minimisation; no map presence; no youth–buyer messaging; guardian-only money |
| **Testing** | A minor can never be the contracting party; no debt record is ever created for a youth; level limits enforced; public pages hold no PII |
| **Depends on** | **D-Y1 legal sign-off (blocks 8B)** |
| **Effort** | 8A ~1 week · 8B ~6–8 weeks |
| **Done when** | 8A: live, with zero enrollment paths. 8B: counsel's checklist is satisfied and verified by tests. |

### Phase 9: Content, tutorials and SEO

| | |
|---|---|
| **Objectives** | §14 videos, §15 SEO, copy refresh |
| **Effort** | ~1.5 developer-weeks (SEO, help-video surface) plus video production (external or James's team), rolling with each phase |
| **Done when** | Every live feature has a tutorial; the sitemap validates in Search Console; Lighthouse SEO ≥ 95 on public pages |

### Phase 10: End-to-end testing and launch preparation

| | |
|---|---|
| **Objectives** | §17 test matrix; load test; pen test; runbook drill; production Stripe; email/SMS live |
| **Effort** | ~2 weeks, plus ~1 week of *campaign hardening* before the June 2027 window |
| **Done when** | §17 acceptance criteria pass and the six "needs a person" items (pen test, load run, drill, screen-reader pass, attorney text, legal review) are closed by people, not commits |

---

## 17. Testing and acceptance criteria

### 17.1 Quality standard

A feature is complete only when the **whole journey** works against the real backend (demo off): UI → API → validation → persistence → side effects (ledger, notifications) → error handling. A correct-looking screen doesn't count.

### 17.2 Test matrix

| Area | Unit / service | E2E (Playwright) | Manual |
|---|---|---|---|
| Registration and auth (all roles) | ✓ | ✓ | |
| Business and driver verification, document expiry | ✓ | ✓ | Admin review |
| Map rendering, permissions (granted/denied/timeout), LOD, clustering | ✓ | ✓ (mocked geolocation) | Real devices |
| Discovery and filtering | ✓ | ✓ | |
| Ride booking, cancellation, no-show, scheduled | ✓ | ✓ | Test-city pilot |
| 7% fee arithmetic (cents, rounding) | ✓ property tests | | |
| Ride fund: reserve/apply/release, concurrency, reconciliation | ✓ | ✓ | |
| Campaign registration, redemption idempotency, dashboard | ✓ | ✓ | Rehearsal Test Day |
| Sponsorship purchase → approval → fulfilment | ✓ | ✓ | |
| Sharing: eligibility, duplicates, approval, payout | ✓ | ✓ | |
| Youth: consent, guardian authority, limits, no debt | ✓ | ✓ | Counsel checklist |
| Notifications (push, inbox, email, SMS) | ✓ | | Real devices |
| Icons on Android Chrome, iOS Safari, desktop | ✓ render test | ✓ screenshots | Samsung device |
| Navigation and every CTA (reachability gate) | ✓ | ✓ | |
| Layouts at 360/414/768/1024/1440 × 2 themes | | ✓ | |
| Accessibility (axe + screen reader on money paths) | ✓ | ✓ | NVDA/VoiceOver |
| Performance (bundle, Lighthouse) | ✓ gates | ✓ | |

### 17.3 Financial acceptance examples

- $50.00 fare, 7% → fee $3.50, driver $46.50 (before processing per D-R2); +3% voluntary → $1.50 more to the fund; driver $45.00
- $30.00 funded ride with fee recycling → driver $27.90, fund net −$27.90
- $20.00 youth sale, $8.00 supplier, 1% → $0.20 fund, $11.80 proceeds; +$5.00 contribution → $16.80
- Giveaway Diamond rate-card value after the revision = $32,850 at the §9.1 unit values

### 17.4 Content accuracy checklist (all must pass before launch)

- [ ] No sample business, review, queue, distance or discount in production
- [ ] Coverage statement matches the real active area
- [ ] No "guaranteed", "in use", "Nationwide" without evidence
- [ ] GWR wording follows §8.6; disclaimer present
- [ ] All financial examples are labelled illustrative
- [ ] One sponsorship price list on every surface
- [ ] Every "live" or "available" feature label matches its feature gate
- [ ] Terms and privacy pages exist and are linked
- [ ] No partner, sponsor, truck, driver or testimonial shown without written approval
- [ ] "Voluntary contribution", never "tax-deductible donation" (unless qualified)
- [ ] One brand spelling (C4)

---

## 18. Time estimates, dependencies and launch recommendations

### 18.1 Estimates (one experienced full-stack developer, already familiar with this codebase)

| Phase | Developer-weeks |
|---|---|
| 1 Stabilisation and accuracy | 2 |
| 6 Sponsorship | 1 |
| 2 UI and map | 4 |
| 5 Ice Cream Giveaway | 3 (2.5–3.5) |
| 8A Youth information and interest | 1 |
| 7 Sharing rewards | 2.5 |
| Campaign hardening (load test, rehearsal) | 1 |
| 3 Rideshare | 6.5 (6–7) |
| 4 Ride fund | 3 (2.5–3) |
| 9 SEO and help surface | 1.5 |
| 10 Final testing and launch | 2 |
| 8B Youth full program (after legal) | 7 (6–8) |
| **Total** | **≈ 34.5 (30–38)** |

These are build estimates. External calendar time (attorney review, GWR application, city licensing, print vendor, photography) runs in parallel and is often longer.

### 18.2 Indicative calendar (starting Monday 4 January 2027)

| Window | Work | Milestone |
|---|---|---|
| 4 – 15 Jan | Phase 1 | Site truthful; checkout live in test mode |
| 18 – 22 Jan | Phase 6 | Revised sponsorships on sale |
| 25 Jan – 19 Feb | Phase 2 | Bright redesign and new map |
| 22 Feb – 12 Mar | Phase 5 | Campaign platform ready |
| ~late Mar | — | **First StreetServes Test Day** (needs live Stripe, email/SMS, trucks enrolled) |
| 15 – 19 Mar | Phase 8A | Future Entrepreneurs interest page |
| 22 Mar – 9 Apr | Phase 7 | Sharing rewards live (drives giveaway reach) |
| 12 – 16 Apr | Campaign hardening | Load test at the attempt rate; rehearsal |
| 19 Apr – 4 Jun | Phase 3 | Rideshare in one test city (legal permitting) |
| **June 2027** | — | **Anticipated record attempt** (no rideshare work during the attempt window) |
| Jun – Jul | Phase 4 + Phase 10 | Ride fund live; launch readiness |
| After counsel | Phase 8B | Youth program |

### 18.3 Launch recommendations

1. **This week:** turn demo mode off in production and correct "Nationwide". These are the two fixes James will notice immediately, and they're configuration plus copy.
2. **Don't take sponsor money** until the terms, privacy and sponsorship agreement text are attorney-approved and live Stripe is verified with a real low-value transaction.
3. **Sell the revised giveaway packages** only once video and postcard capacity is confirmed (§9.3).
4. **Open rideshare one city at a time,** behind the gate, after counsel.
5. **Andy's $1,000 pilot:** 🧭 scope it as the Phase 5 campaign platform for one Test Day (registration, truck tool, live counter, sponsor logos). It is the most visible, least legally exposed slice, and it directly serves his record-attempt interest. ❓ D-G3.

---

## 19. Outstanding client decisions

| ID | Decision | Why it matters | Recommendation |
|---|---|---|---|
| C4 | Brand: "StreetServe" or "StreetServes"? | Every title, the logo, SEO | StreetServes (matches the domain) |
| C5 | Pilot market: Modesto or Silicon Valley? | Map centre, coverage copy, campaign | Silicon Valley if the giveaway leads |
| C6 | Is "Kingdom Legacy" StreetServes branding? | Scope separation from Sphere of Kings | Rename if it's not StreetServes |
| C7 | Annual Diamond postcards (20,000 < Platinum's 50,000)? | Tier logic | Correct before applying +20% |
| D-S1 | Which platform sponsorship list is real: $10K–$1M annual, or $99–$999 monthly? | Checkout and landing disagree today | One list, from the backend |
| D-S2 | Who produces sponsor videos and shout-outs, and on which channels? | +20% depends on capacity | Name the team and channels in the agreement |
| D-S3 | Approve the §9.2 benefit increases? | Phase 6 | Approve as proposed |
| D-R1 | Legal review of taxi dispatch and booking per city | Rideshare cannot open without it | Start now; it is calendar-bound |
| D-R2 | Who pays card processing on rides: driver, fund, or StreetServes? | Driver net and fund size | Driver (shown as its own line), or StreetServes via sponsorship revenue |
| D-R3 | Cancellation and no-show fees? | Driver fairness | Small fee after a grace period, paid to the driver |
| D-R4 | Keep a "retail commission" comparison? | Advertising substantiation | Drop it |
| D-R5 | Background checks: platform-run, or rely on city permits? | Cost and safety | Rely on city permits where they include checks; otherwise Checkr |
| D-R6 | Voluntary contributions: driver-set %, passenger round-up, or both? | UI and ledger | Both, separately labelled |
| D-P1 | Driver wallets: separate balances, or attribution on a pooled fund? | Fraud | Attribution on a pooled fund |
| D-P2 | Does the 7% apply to fund-paid rides? | Incentives | Yes, recycled to the fund |
| D-P3 | What happens to unspent fund money? | Liability | Stays in the city fund; credits expire after 12 months back to the fund |
| D-P4 | Who is eligible for free rides? | Purpose of the fund | Self-attested priority groups + partner referrals |
| D-G1 | Exact GWR category: given away, or sold? 24 hours, or another window? | Data model emphasis and all campaign copy | Confirm with GWR before printing materials |
| D-G2 | GWR application status and evidence requirements | Claims and preparation | Submit the application; record the reference |
| D-G3 | Scope of Andy's $1,000 pilot | Sets Phase 5's MVP | One Test Day campaign platform |
| D-G4 | Giveaway eligibility (one per person per event? age?) and geography | Redemption rules | One per registered person per event; walk-ups allowed up to capacity |
| D-SH1 | Who funds sharing rewards: the business only, or sponsors too? | Ledger scope | Business-funded (existing budget); sponsor-funded later |
| D-SH2 | What counts as a qualifying action per campaign type? | Reward integrity | Follow or visit for going-live; claim for offers; order for specials |
| D-SH3 | Disclosure wording for paid sharers | FTC | "#ad" or "Paid partner", confirmed by counsel |
| D-Y1 | Legal sign-off for the youth program | Blocks Phase 8B | Engage a California attorney now |
| D-Y2 | Proof of guardianship: document or attestation? | Safety vs friction | Attestation + KYC; documents for custody edge cases |
| D-Y3 | Responsibility for lost or damaged consigned stock | No debt against minors | Guardian under agreement; sponsor-funded loss pool |
| D-Y4 | Who pays processing on youth sales? | 1% doesn't cover it | Sponsors or operating revenue |
| D-Y5 | Youth data retention period | Privacy | Delete 90 days after exit, except financial records the law requires |
| D-Y6 | Nonprofit partner for tax-deductible campaigns? | Donation wording | Only via a qualifying organisation |
| D-O1 | Production email/SMS provider, and a sponsor-facing domain email | Notices and trust | Postmark + Twilio; sponsors@streetserves.com |
| D-O2 | Production payments go-live date | Everything with money | Before the first Test Day |

---

*This document reflects the repositories as of 22 December 2026. When the code changes, re-check the audit sections against it before relying on them.*
