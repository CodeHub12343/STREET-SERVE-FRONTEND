# Street Serve — Development Plan & Progress Report

**Prepared for:** James Bowser, Creative Design Networks
**Prepared by:** Lead Developer, Street Serve
**Report date:** 13 November 2026
**Platform:** Street Serve (StreetServe) — "Businesses on the Move"
**Repositories reviewed:** `STREET-SERVE-APPLICATION` (frontend) and `STREET-SERVE-APPLICATION-BACKEND` (backend)
**Client source material:** WhatsApp export (20 May – 12 Nov 2026), `chat.md`

> **How to read this report.** The codebase is the source of truth for what is *built*. Your messages are the source of truth for what you *want*. Where I could not confirm a workflow by reading code, it is marked **Requires verification**. Nothing here is a confirmed deadline, budget or approval unless you stated it. Proposed durations are labelled as proposals. Requirements that belong to Honest Need, Sphere of Kings or Creative Design Networks are left out unless they touch Street Serve's shared infrastructure.

**Status labels:** ✅ Completed · 🟡 Partially completed · 🔧 In progress · ⬜ Not started · 🔍 Requires verification · ⛔ Blocked

---

## 1. Executive Summary

**What Street Serve is.** A marketplace and live map for mobile businesses (food trucks, ice cream trucks, mobile detailers, groomers and so on) and for people who want to start selling on the move without buying inventory up front. Customers find a business on a live map, join its line, order, pay, tip and review. Sellers can also take stock on consignment, or rent products to own.

**Where it stands.** The platform is far past a prototype. The backend has 50-plus modules and about 330 source files. The frontend has about 135 pages across customer, vendor, seller, hub, admin, sponsor and franchise areas. The core marketplace, money handling, Pay It Forward, consignment, Rent-to-Own, postcards, sponsorships, Franchise Mode and the Ice Cream Giveaway are all built in code.

**Test status.** The backend suite has 68 test files and the frontend about 60. At the last recorded full run (August 2026) the backend passed 794 of 794 tests. I re-ran the backend suite on 13 Nov for this report: **963 of 980 tests passed; 17 failed across 6 of 65 test files.** One failure is the route-coverage gate (`test/routeCoverage.test.ts`), which fails when the number of API routes with no test exceeds its recorded baseline. That is consistent with the newest routes (Franchise Mode, giveaway, sponsor work, 28 Oct) being added without tests. The failing files are: `routeCoverage.test.ts` (70 untested routes against a baseline of 39), `enumReachability.test.ts` (stale `KNOWN_UNWRITTEN` entries), `agreementReadiness.test.ts` ("reports every agreement as NOT attorney-reviewed", which is designed to fail when M-1 status changes, so check it deliberately), `hardening.test.ts` (grandfathered static hub QR secret), `loyalty.test.ts` (7 tests: stamps, reward redemption, referral conversion and cap), and `phase8.test.ts` (6 sponsor-purchase tests: rate card, term pricing, approval, refund on refusal, expiry; likely stale after the annual-tier rewrite, unconfirmed). Root causes have not yet been diagnosed, so the earlier "all green" state no longer holds and fixing it is the first engineering task. Passing tests are automated, mocked-payment evidence, not proof that live money flows work.

**What is not done.** The remaining work is mostly about things the code cannot do by itself:

1. **Legal text.** The Rent-to-Own agreement text is a placeholder pending attorney review, and RTO acceptance stays disabled in production until it is replaced. Lending-adjacent features also need legal review.
2. **Money rails.** Real card payments, seller payouts and the PostcardMania order flow need production accounts and credentials.
3. **Messaging.** No email or SMS provider is installed. Contractual notices (consignment expiry, RTO reminders) currently only go to the log.
4. **Features you asked for that don't exist yet:** Spanish and other languages, user-submitted video ads and ad-watching rewards, mobile live streaming, mailed consignments with shipping costs, the how-to videos on the site, and a self-serve partner portal for fleets such as Mister Softee.

**Immediate priorities (proposed):**

1. Lock the payment gateway decision (Stripe vs. your bank's gateway) and complete production onboarding.
2. Run an end-to-end pilot with one real ice cream vendor, the Pay It Forward giveaway and live money.
3. Install the messaging provider, finish the attorney review, and replace the placeholder agreements.
4. Ship multi-language support and the how-to videos, which you have asked for several times.
5. Settle the ad-watching question, because my earlier recommendation conflicts with your idea and needs your decision.

**Long-term direction.** Grow from a map and marketplace into a business platform for mobile operators. That means vendor financing, group buying, equipment sharing, event-driven pop-ups, and corporate fleet integrations with the franchises you are courting.

---

## 2. Platform Overview and Objectives

### 2.1 What the platform does
- **Live discovery.** A map of mobile businesses with status (driving, parked, away), live location and a line to join. Customers can also "Wave Down" a business to ask it to come to them.
- **Commerce.** Menu or product ordering, itemized pricing (base price, optional discount, round-up tip), receipts, refunds and disputes.
- **Marketplace for people without capital.** Consignment ("Uber for sellers, Airbnb for inventory"): hubs hold stock, sellers check it out, sell, settle and return it. Rent-to-Own lets a seller work toward owning equipment.
- **Community and giving.** Pay It Forward (leave a purchase behind for someone else), a shelter program and a sponsor program.
- **Growth tools for vendors.** Boost (direct mail), postcards, paid placements, flash sales, loyalty, an AI income coach and an Academy.

### 2.2 Users
| Group | What they do |
|---|---|
| Customers | Find, queue, order, pay, tip, review, pay it forward |
| Vendors / business owners | Run a mobile business, go live, manage menu, orders, line, payouts, ads, postcards |
| Sellers | Take consignment stock or RTO equipment, sell, settle |
| Hubs | Hold and hand out inventory |
| Franchise brand owners | Run multiple vendors under one brand |
| Sponsors / investors | Buy sponsorship packages, view the public roster |
| Shelter partners | Take part in the shelter program |
| Admins | Moderate, reconcile money, handle disputes and fraud, manage sponsors |

### 2.3 Business model (as built)
A platform fee on marketplace sales, set in a fee registry that is disclosed to customers. Seller subscription plans and paid placements. Boost and postcard margin (10%). Sponsorship sales. Referral and processor rebates were accepted in my earlier design review. Insurance, loan marketplaces and processing-fee markups were declined, so the platform never charges for something it does not do.

### 2.4 Your stated objectives (from the chat)
- Become "the first mobile business hub" and "the next evolution of mobile business" for food trucks, ice cream trucks, mobile detailers, mechanics, groomers and medical services.
- Win franchise partners first: Mister Softee, Kona Ice, Mr. Penguin and Wonder Inc.
- **Discounts must be optional.** Vendors who want to "trend" give a discount; nobody is forced to.
- Pay It Forward is the marketing engine. You said Street Serve cannot go live without it, because you plan to sign up an ice cream truck and run a social media giveaway.
- Consignment matters for your own coffee offering, with time limits, shipping costs, credit limits that grow with credibility, and non-returnable items clearly stated.
- Sponsorships on the site, including a Guinness World Record ice cream giveaway.
- Postcard marketing through PostcardMania as a resold service.
- Use Spanish and other languages.
- Raise at least $100,000 to get the platform going, with Rabbit Capital discussing $10M.

---

## 3. Technical Architecture and Existing Infrastructure

### 3.1 Frontend (`STREET-SERVE-APPLICATION`)
- **Next.js 14 (App Router), React 18, TypeScript**, built as an installable **PWA** (Serwist service worker, offline page).
- State and data: TanStack Query, Zustand, Zod. Styling with styled-components. Maps with Mapbox GL. Icons with lucide.
- **Clerk** for sign-in. **Stripe.js / React Stripe** for payment forms. **socket.io-client** for live updates. QR scanning and generation for hub checkout.
- Route groups: `(auth)`, `(customer)`, `(dashboard)` (vendor, hub, shelter), `(seller)`, `(admin)`, `(marketing)`, plus `brand/`, `pay/`, `payouts/`, `verify/`, `offline`.
- **Quality gates in `package.json`:** typecheck, lint, a reachability check (every built feature must be linked from somewhere), a dependency vulnerability gate, unit tests, bundle-size budgets, a PWA check, Playwright end-to-end tests on several device profiles, Lighthouse, and Storybook.
- A **demo mode** (`NEXT_PUBLIC_MAP_DEMO`) lets the UI run without a backend. It is useful for design review and e2e tests, but it means some screens have only been exercised against fake data.

### 3.2 Backend (`STREET-SERVE-APPLICATION-BACKEND`)
- **Node 20, Express, TypeScript**, with **MongoDB (replica set required for money transactions)** via Mongoose, **Redis** and **BullMQ** for background jobs and scheduled sweeps, **Socket.IO** for realtime (queue, notifications, live, messages).
- Separate **API** and **worker** processes from one Docker image. Deployment blueprint in `render.yaml` (staging, region Oregon, one API instance by design because of Socket.IO session affinity).
- Observability: pino logs, Prometheus metrics, OpenAPI generation, health and readiness endpoints.
- **Modules (`src/modules`)**: identity, vendors, catalog, livemap, queue, orders, payments, salepayments, ledger, refunds, disputes, reviews, messaging, notifications, consignment, rto, shelter, payforward, sponsors, sponsorFulfillment, brands, boost, postcards, ads, delivery, promotions, loyalty, growth, academy, earn, ai, trust, tax, subscriptions, scheduling, wishlists, fulfilment, backoffice, admin, agreements and others.
- **Migrations:** 22 `migrate-mongo` files. **Tests:** 68 files in `test/` using an in-memory MongoDB and fake gateways.

### 3.3 Authentication and authorization
Managed auth (Clerk) verified at the edge by JWKS, with a webhook for user sync. Role and permission model (customer, vendor, seller, hub, admin and more), module gating for vendors, and a trust-band system whose bands are upside-only. Startup refuses to boot without auth configuration outside test.

### 3.4 Payments and money
Stripe Connect (destination charges, application fee), Stripe Tax (optional) and Stripe Identity or Persona for KYC. An **immutable double-entry ledger** with reconciliation and integrity alerts. Idempotency middleware on money routes. Custodial rails for Pay It Forward pools, crowdfund-style Boost campaigns and shelter payouts.

### 3.5 Email, SMS and notifications
In-app notifications and web push exist. `src/integrations/messaging` defines an email and SMS provider interface, but **only a logging adapter is installed**. Nothing is actually emailed or texted until Postmark, Twilio or similar is wired in.

### 3.6 Storage, AI and other integrations
Cloudflare R2 (S3-compatible) for uploads with presigned URLs. Gemini as a language layer over a deterministic engine (it is never used for pricing or ranking). Weather feed for the demand forecaster. PostcardMania DirectMail v3 client in `src/integrations/print`.

### 3.7 Security, performance and scalability
- Tests for authorization and money-path attacks (`authz.test.ts`, `moneyPathAttacks.test.ts`). These are **not** a penetration test.
- Dependency vulnerability gate with expiring exceptions. Helmet, CORS allowlist, rate limiting and validation on every route (Zod).
- A Redis fee cache and a recorded performance baseline. The map route used about 95% of its budget when last measured.
- `LOAD_TEST_PLAN.md` projects about 55 requests per second at peak and recommends testing at 4× that. **The load test has not been run.**
- Scaling beyond one API instance requires forcing WebSocket-only transport first (documented in `render.yaml`).

---

## 4. Completed Development and Existing Functionality

"Complete" below means the code path exists end to end and has automated tests. It does **not** mean it has been exercised with live payments or real users.

| Area | What it does | Roles | Evidence | Status |
|---|---|---|---|---|
| Live map and vendor status | Pins, live/parked/away, list view, hub inventory map, demand tiles | Customer, vendor | `modules/livemap`, `(customer)/map`, `(dashboard)/vendor`, `(dashboard)/hub/inventory-map` | ✅ 🔍 Needs a Mapbox token and a real device test |
| Queue and Wave Down | Join a line, request a business to come to you | Customer, vendor | `modules/queue`, `(customer)/queue`, `(customer)/wave`, `vendor/wave-downs` | ✅ |
| Ordering and receipts | Menu, itemized pricing, optional discount, round-up tip, order tracking | Customer, vendor | `modules/orders` (`tip_cents`), `(customer)/order/*` | ✅ 🔍 Live payment unverified |
| Fees | Fee registry, itemization, customer fee disclosure | All | `fees.test.ts`, `feeDisclosure.test.ts` | ✅ |
| Optional discounts | Discount is optional, per your instruction | Vendor | `discounts.test.ts` | ✅ |
| Payments and ledger | Stripe Connect charges, immutable ledger, refunds, disputes, reconciliation | All, admin | `modules/payments`, `ledger`, `refunds`, `disputes`, `(admin)/admin/ledger` | ✅ 🔍 Test mode only |
| Pay It Forward | Customer-funded pool, buy a specific item to leave behind, suspended-item pay it forward, vendor discount settings, 12-month expiry | Customer, vendor | `modules/payforward`, `(customer)/pay-it-forward`, `vendor/pay-it-forward` | ✅ 🔍 Your top launch gate; needs a live pilot |
| Giveaways | Vendors set a giveaway; redemption anti-fraud | Vendor, customer | `vendor/giveaways`, `promotions` | ✅ |
| Consignment | Hub checkout by QR, photos, sale logging, return, settlement, expiry notices, fraud signals, analytics | Seller, hub | `modules/consignment`, `(seller)/seller/checkout/*`, `(dashboard)/hub/*` | ✅ for in-person; ⬜ for mailed items (see §7) |
| Rent-to-Own | Immutable ledger, disclosure, instalment sweeps, state machine, payoff, ownership transfer | Customer, vendor | `modules/rto`, `(customer)/rto/*`, `(admin)/admin/rto` | 🟡 ⛔ Built, but acceptance is blocked in production until attorney text lands |
| Shelter program | Shelter partners, custody payout rail, training | Shelter | `modules/shelter`, `(dashboard)/shelter`, `admin/shelters` | ✅ 🔍 Legal review of grants pending |
| Franchise Mode | A brand owner runs multiple vendors, members, splits and payouts; can be turned off | Brand owner | `modules/brands`, `brand/[brandId]/*`, `vendor/franchise` | ✅ 🔍 Built 28 Oct; not yet used by a real franchise |
| Sponsorships | Public rate card with no account needed, sign-in then checkout, five annual tiers ($10K–$1M), logo review, fulfilment tracking, public roster | Sponsor, admin | `modules/sponsors`, `sponsorFulfillment`, `(marketing)/sponsor/*`, `admin/sponsors` | ✅ 🔍 |
| Ice Cream Giveaway program | Separate 90-day sponsor packages (from $3K), own page and roster, promoted on the landing page | Sponsor | `sponsor/ice-cream-giveaway`, `IceCreamGiveawayPage.tsx` | ✅ for sales; ⬜ for record tracking (see §7) |
| Boost (direct mail) | Campaign, fee-aware postcard estimate, live vendor rate (103¢ per piece as of the audit) | Vendor | `modules/boost`, `vendor/boost` | ✅ 🔍 |
| Postcards (PostcardMania resale) | Targeting by list counts (no consumer PII stored), artwork prepress, quote, wholesale resale ledger | Vendor, admin | `modules/postcards`, `integrations/print`, `vendor/postcards`, `admin/postcard-artwork` | 🟡 ⛔ Ordering needs the API secret and reseller licence |
| Paid placements and ads | Advertisers buy featured or CPM placements | Vendor | `modules/ads`, `vendor/ads` | ✅ (advertiser side only, see §7) |
| Seller tools | Plans, membership, earnings, balance, tax, analytics, Academy, badges, certifications | Seller | `(seller)/*`, `modules/academy`, `earn`, `tax` | ✅ |
| AI Income Coach | Demand forecast (statistical, not machine learning), coaching that can say no | Vendor, seller | `modules/ai`, `hub/ai`, `seller/ai` | ✅ 🔍 |
| Delivery Assist | Driver engagements, staged address disclosure | Customer, driver | `modules/delivery` | 🟡 Backend built; frontend coverage unclear 🔍 |
| Messaging and presence | Counterparty names, avatars, online status, read receipts | All | `modules/messaging`, `(customer)/messages` | ✅ |
| Loyalty and referrals | Tiers, referral anti-abuse | Customer | `modules/loyalty`, `growth`, `(customer)/rewards` | ✅ |
| Admin and back office | Users, disputes, fraud, reconciliation, notices, categories | Admin | `(admin)/admin/*` | ✅ |
| PWA and accessibility | Offline page, installable, axe tests, 3 device profiles | All | `e2e/`, `LAUNCH_READINESS.md` | ✅ for 3 public screens; per-screen coverage for vendor/seller/admin is a tracked follow-up |
| Landing page | Prelaunch/live switch via one env var, preregistration, sponsor rate card | Public | `(marketing)`, `marketing.config.ts` | ✅ |

---

## 5. Current Development Status

**Work in progress (outside this repo):** the how-to video production, the sponsorship and pitch decks, and the PostcardMania relationship. You previewed a how-to video draft on 26 Oct.

**Most recent commits (28 Oct):** Franchise Mode, the Ice Cream Giveaway, suspended-item Pay It Forward, and a Vercel build lint fix. An untracked file, `sponsorshipguinessfeature .md`, sits in the repo root and appears to be the brief for the Guinness work.

**Awaiting verification:**
- Live Stripe flow for orders, Pay It Forward, sponsorships and payouts.
- The Mapbox map on real phones, and Clerk sign-in in production.
- Franchise Mode with a real multi-truck brand.
- Delivery Assist from the customer's side.

**Known technical issues and risks:**
- **Placeholder agreements.** The four legal agreement texts are placeholders. RTO is gated off in production until replaced.
- **Contract drift.** Frontend and backend were built partly in parallel. Request shapes were reconciled in July (`API_CONTRACT_RECONCILIATION.md`), but response shapes still need checking screen by screen against the real backend, not demo data.
- **Realtime gap.** The vendor dashboard polls every 10–12 seconds because the frontend socket and backend namespaces were not fully joined when last checked. 🔍 Confirm this is still the case.
- **Booking hours** are stored as minutes from midnight UTC (a pilot simplification), which will show wrong times outside the pilot's time zone.
- **`BOOST_MIN_GOAL_CENTS` ($100)** buys about 87 postcards at the live rate, not the ~500 originally assumed. Needs your product decision.
- **Tracked defect class:** "stored but never enforced". Several rules were found written to the database but never checked at runtime. A CI check for this exists, but the class is worth re-auditing after each large feature.
- **Credential hygiene.** An earlier audit noted a vendor credential had been shared in plain text. Rotate it and keep secrets only in the host's secret store. 🔍 Confirm this has been done.
- **Hosting split.** The landing page was first on Netlify (`street-serve.netlify.app`); recent commits target Vercel. Confirm which is canonical.

**Overall position.** Feature-rich and well tested in isolation, but **not yet proven with real money, real vendors or real devices**. The next stage is verification and onboarding, not more features.

---

## 6. Outstanding Tasks and Required Improvements

| # | Task | Why it matters | Source |
|---|---|---|---|
| 6.1 | Attorney-reviewed text for the four agreements (RTO and others) | Required to switch RTO on; the single launch blocker | Developer |
| 6.2 | Legal review of debt, "spot me" and shelter grants | They are lending-adjacent and already ship | Developer |
| 6.3 | Install an email/SMS provider | Consignment and RTO notices are contractual; today they only log | Developer |
| 6.4 | Production Stripe Connect onboarding and a payout test | No real money has moved | You (gateway questions) |
| 6.5 | Multi-language support (Spanish first) | You asked for it; there is **no** i18n code today | You |
| 6.6 | How-to videos on the site and in the menu | You asked at least three times | You |
| 6.7 | Mailed consignments with shipping costs (to and back) | Needed for your coffee consignment; not in the data model | You |
| 6.8 | Guinness record tracker (24-hour counter, verified redemptions, exportable evidence) | The record needs evidence, not only sponsors | You (implied) |
| 6.9 | Fleet integration portal ("apply to connect your system") | Needed for Mister Softee and Kona Ice style partners | You |
| 6.10 | Ad-watching rewards and user-submitted video ads | Requested; a design conflict needs your decision (§13) | You |
| 6.11 | Mobile live stream | Requested in May; no code | You |
| 6.12 | Vendor-side delivery UI and driver app flows | Backend exists; coverage unclear | Developer |
| 6.13 | Per-screen accessibility tests for vendor, seller and admin; manual screen-reader pass | Axe covers only 3 public screens | Developer |
| 6.14 | Response-shape audit against the real backend | Demo mode hid mismatches | Developer |
| 6.15 | Load test, runbook drill, third-party penetration test | Not yet run; the in-repo money-path attack tests are not a penetration test | Developer |
| 6.16 | Local time-zone handling for booking hours | UTC shortcut breaks outside the pilot | Developer |
| 6.17 | Slogan check: "Businesses on the move" | You asked twice; I could not find that exact wording in the frontend source 🔍 | You |
| 6.18 | Monitoring, alerts and backup configuration for production | Needed before real users | Developer |

---

## 7. Client Requirements and Requested Features

All line references are to `chat.md`. Items tied to other platforms are excluded.

| # | Your requirement | Ref | Status | Evidence and notes |
|---|---|---|---|---|
| R1 | Discounts are not mandatory; discount only if a vendor wants to "trend" | L6431, L6795 | ✅ | `discounts.test.ts` |
| R2 | Mission: platform for every kind of mobile business; live GPS, profiles, reviews, scheduling, promotions | L6433 | ✅ 🔍 | Map, reviews, booking and promotions all exist |
| R3 | Business portal for companies to connect their systems | L6483 | ⬜ | Franchise Mode covers brands on our own system, but there is no API or intake portal for a fleet like Mister Softee |
| R4 | Vendors start a mobile store and sell products on the move | L7482 | ✅ | Vendor register, menu, products |
| R5 | Map should look good, not "black and plain" | L7482, L8908 | 🟡 | Phase 1 of the map redesign (basemap palette) shipped; Phases 2–7 deferred |
| R6 | Slogan: "Businesses on the move" | L7484, L8906 | 🔍 | Exact phrase not found in frontend source; confirm on the live site |
| R7 | Logo on the website | L7482 | ✅ | Real brand mark used (commit, 16 Aug) |
| R8 | Sponsorship page; info captured after payment | L7846 | ✅ | `sponsors`, `sponsorFulfillment` |
| R9 | Sponsorships and Investors in the menu on one page, visible without sign-up, payment requires sign-up | L12647–L12649 | ✅ | Commits 4 Sep and 24 Oct |
| R10 | Sponsorship deck, packages, PostcardMania named as partner | L17785–L17791 | ✅ | Deck delivered; not a code item |
| R11 | Guinness record ice cream giveaway sponsors with a menu dropdown | L17976–L17978 | 🟡 | Sponsor packages and page built; no record counter or evidence tool |
| R12 | Annual sponsor tiers | — | ✅ | Five tiers, $10K to $1M, on the landing page |
| R13 | Button for "Portal for Investment Partners (dividends)" on the sponsorship page | L19173 | 🔍 | Unclear which platform this was for. Needs your clarification |
| R14 | Pay It Forward: pool plus buy-specific-item-to-leave-behind | L17994 | ✅ 🔍 | Built, incl. suspended items |
| R15 | Pay It Forward discount settings chosen by the vendor (e.g. 10% or 20% of cost) | L7936, L17930 | ✅ | Vendor settings page |
| R16 | Pay It Forward must work before anything else | L8393, L9675 | ✅ 🔍 | Needs the live pilot in §8 |
| R17 | Tip after a sale, never asked for | L8711 | ✅ | `tip_cents`, round-up tip |
| R18 | Consignment with a time frame | L8629 | ✅ | Expiry and notices |
| R19 | Consignment by mail, with shipping costs both ways | L8649–L8651 | ⬜ | No shipping fields in the consignment model |
| R20 | Limits on how much a person may consign, growing with credibility | L8653 | 🔍 | Trust bands exist; confirm they drive consignment limits |
| R21 | Some consignments are non-returnable and say so | L8655 | 🔍 | Return policy exists (`rto.returnPolicy.ts`); confirm consignment display |
| R22 | Postcards: user picks quantity per ZIP, plus targets/niches | L7679 | 🟡 | ZIP and radius built; "neighborhood" targeting is deliberately not built because the vendor does not support it |
| R23 | Resell PostcardMania at their price | L8303 | 🟡 ⛔ | Resale built; needs the API secret (one value held, a key and secret pair is needed) and your reseller licence (L8321) |
| R24 | Commission and lead generation for food trucks, like the postcard deal | L7743 | ⬜ | No referral-commission module for third-party partners. Needs scoping |
| R25 | Multiple vendors under a franchise | L17879 | ✅ 🔍 | Franchise Mode |
| R26 | Users set up giveaways | L17897 | ✅ | `vendor/giveaways` |
| R27 | Spanish and other languages | L13035 | ⬜ | Zero i18n code in either repo |
| R28 | Mobile live stream for users | L2622 | ⬜ | No streaming code |
| R29 | Ad-watching earn system with user-submitted video ads | L18418 | ⬜ | `modules/ads` is paid placements by vendors, not a viewer-reward system |
| R30 | Ad-watching rank improves discount, "25% down to 10%" | L18503 | ⬜ | Loyalty tiers exist but are not driven by ad watching. Conflicts with the platform's discount rule (§13) |
| R31 | How-to videos on the site and in the menu | L17793, L17863 | 🔧 | Videos in production; no player or menu page in the repo yet |
| R32 | Pitch deck, one-pager and business plan | L7593, L13235 | ✅ | Delivered outside the repo |
| R33 | Connect delivery and vending robots (such as Coco); partner proposals | L18647 | ⬜ | Business development first. No code |
| R34 | Payment gateway: use your bank's gateway; use the same bank account for a Stripe account | L7928, L8966 | ⛔ | Needs your decision (§13) |
| R35 | Target ice cream trucks first | L8395 | ✅ | Giveaway and Franchise Mode serve this |
| R36 | Ads Safe Code idea for Street Serves | L2600 | ⬜ | Not scoped. Needs your clarification |
| R37 | Launch date | L6387, L9607 | ⛔ | The date has moved several times (30 Jul, 5 Sep). No current date is confirmed |
| R38 | Raise at least $100K; Rabbit Capital $10M | L6630, L17996 | ⛔ | Funding is outside the code; no confirmed commitment |

**Requirements that need your clarification:** R13, R24, R36, and whether R29–R30 should still be built as specified.

---

## 8. Upcoming Features and Development Roadmap

### 8.1 Roadmap table

Durations are **proposals only**, in working weeks for one lead developer plus the existing test and CI setup. They are not commitments and assume the dependencies below are met on time.

| Phase | Development Area | Tasks and Features | Priority | Current Status | Dependencies | Expected Deliverables | Estimated Duration |
|---|---|---|---|---|---|---|---|
| **0. Immediate** | Production readiness | Gateway decision; Stripe Connect production onboarding; secret rotation; confirm hosting; install a messaging provider | Critical | ⛔ | Your gateway decision; business bank and LLC details; provider accounts | Real money moving in a controlled test; notices actually delivered | 1–2 weeks |
| **0. Immediate** | Pilot | One real ice cream vendor, Pay It Forward pool, a small live giveaway, a full order-to-payout walk-through | Critical | 🔍 | Phase 0 payments | Verified end-to-end flow; defect list | 1–2 weeks |
| **0. Immediate** | Legal | Attorney text for the agreements; review of lending-adjacent features | Critical | ⛔ | Attorney engagement | RTO can be enabled; copy signed off | External; not estimable |
| **1. Requested features** | Languages | i18n framework; Spanish; language selector; translate core flows | High | ⬜ | Translation source; copy freeze | Spanish usable end to end | 3–4 weeks |
| **1** | How-to videos | Video player page, menu entry, per-role tutorials | High | 🔧 | Finished video files | Videos in the menu | 1 week |
| **1** | Guinness record | 24-hour counter, verified redemptions, evidence export | High | 🟡 | Guinness rules; a pilot partner | Record attempt dashboard | 2–3 weeks |
| **1** | Mailed consignment | Shipping fields, to/back fees, non-returnable flag, credit limits | High | ⬜ | Your shipping policy | Mailed consignment flow | 3–4 weeks |
| **1** | Fleet portal | Intake form, admin review, API key issuing, location feed ingestion | High | ⬜ | A partner willing to test | First external fleet on the map | 4–6 weeks |
| **2. Marketing and revenue** | Postcards | Production API credentials, first live order, margin check | High | ⛔ | PostcardMania secret; reseller licence | First resold campaign | 1–2 weeks |
| **2** | Partner commissions | Referral/lead-gen commissions for third-party partners | Medium | ⬜ | Your terms | Commission reporting | 3–4 weeks (after scoping) |
| **2** | Ad rewards | Viewer rewards and user-submitted video ads, if approved after §13 decision | Medium | ⬜ | Your decision on rules and funding of rewards | Reward system or a documented alternative | 4–6 weeks (after decision) |
| **2** | Map redesign | Phases 2–7 | Medium | 🟡 | Design review | Polished map | 3–5 weeks |
| **3. Launch preparation** | Testing | Load test, penetration test, screen-reader pass, per-screen axe, runbook drill | Critical | ⬜ | Staging with production-like data stores | Signed-off launch checklist | 2–3 weeks plus external testers |
| **3** | Operations | Monitoring, alerts, backups, support runbooks live | Critical | 🟡 | Hosting plan | Operable production | 1 week |
| **3** | Cleanup | Response-shape audit; time-zone handling; stale docs | High | 🟡 | None | Fewer production surprises | 1–2 weeks |
| **4. Post-launch** | Live streaming | Mobile live stream for vendors | Low–Medium | ⬜ | Streaming provider and moderation plan | Streaming MVP | 4–6 weeks |
| **4** | Vendor business tools | Group buying, equipment rental, predictive restocking, pop-up events | Medium | ⬜ | Real vendor data; your approval | One feature at a time | 3–5 weeks each |
| **5. Long-term** | Financial tools | Working-capital advances, insurance-adjacent services | Low | ⬜ | Legal and licensing; operations plan; earlier declined revenue ideas must be reopened | Decision first | Not estimable |
| **5** | Native apps, more cities, robots | App-store packaging, new pilot cities, robot integrations | Low | ⬜ | Traction; partner interest | Expansion | Not estimable |

### 8.2 Sequencing logic
1. **Money first.** Nothing else matters if live payments cannot settle.
2. **Verify before building.** Most of what you have asked for is built. Proving it works with a real vendor is worth more than adding features.
3. **Requested features next,** ordered by how often you asked and what blocks partner deals: languages and videos, then the Guinness tracker, then mailed consignment and the fleet portal.
4. **Revenue partners** (PostcardMania, commissions) as soon as the legal and credential items clear.
5. **Hardening and testing** before the public launch.

---

## 9. Launch and Deployment Requirements

**Before launch:**
- [ ] Production Stripe account verified, Connect onboarding tested, a real payout received.
- [ ] Attorney text replaces every placeholder agreement, or the features that depend on it stay off.
- [ ] A messaging provider is installed and a real contractual notice is delivered in a test.
- [ ] Production MongoDB (replica set) and Redis created; migrations run; `npm run launch:check` passes (it confirms categories, cities and fee schedules survived a reset).
- [ ] Production host set up. The blueprint is staging on Render with one API instance.
- [ ] Domains, SSL and CORS allowlist set.
- [ ] Switch the landing page with `NEXT_PUBLIC_LAUNCH_STATE=live` only when the above is done.

**Functional testing:** full order, queue, Wave Down, refund, dispute and review flows; Pay It Forward and giveaway redemption; consignment checkout, sale, return and settlement; sponsor purchase through logo review.

**Integration testing:** Stripe webhooks, Clerk webhooks, Mapbox, R2 uploads, PostcardMania, messaging provider, Gemini fallback.

**Security and performance:** third-party penetration test, dependency gate green, load run at about 4× the projected peak, accessibility pass on money paths.

**Monitoring and maintenance:** metrics and alerts for ledger integrity, queue depth and error rate; automated database backups with a tested restore; the support runbooks (`SUPPORT_RUNBOOKS.md`, `RUNBOOKS.md`) and a drill.

**External approvals:** attorney review, a reseller licence for postcards, your LLC and bank details for the payment account, and any city or state requirements for the launch city (Modesto, CA pilot).

---

## 10. Funding, Infrastructure, and Third-Party Requirements

**No budget is stated or implied by this report.** Prices below are only those already known; everything else is marked as needing a quote.

| Service | Purpose | Essential? | Cost status |
|---|---|---|---|
| Stripe (Connect, Tax, Identity) | Payments, tax, ID checks | Essential (or an alternative gateway) | Standard per-transaction fees; **not verified here** |
| Clerk | Sign-in | Essential | Plan price not verified |
| MongoDB Atlas (replica set) | Database | Essential | Not verified |
| Redis (managed) | Cache, queues, realtime | Essential | Not verified |
| Render (API and worker) | Hosting | Essential | Staging uses the "starter" plan; production plan to be chosen |
| Vercel or Netlify | Frontend hosting | Essential | Free or paid tier not verified |
| Mapbox | Map | Essential | Usage-based; not verified |
| Cloudflare R2 | Uploads | Essential | Not verified |
| Email/SMS provider (Postmark, Twilio or similar) | Notices | Essential | Not selected; not verified |
| PostcardMania DirectMail | Postcards | Optional (a revenue feature) | **Known:** 103¢ per piece at the account's current rate (size 68, as of the August audit); a negotiated rate could differ |
| Gemini | AI wording | Optional | Not verified; works without it |
| Weather feed | Demand forecast | Optional | Not verified |
| Attorney | Agreements and lending review | Essential | Quote needed |
| Penetration tester | Security | Essential before scale | Quote needed |
| Translation (human review) | Spanish and others | Essential if you launch bilingual | Quote needed |
| Streaming provider | Live stream | Optional, post-launch | Quote needed |

**Funding context from your messages (not commitments):** you have said you need a minimum of $100,000 for Street Serve and that Rabbit Capital may work toward $10M. I have not treated either as available funds.

**Growth infrastructure.** More than one API instance (after the WebSocket-only change), a read replica or sharding plan for the map and ledger, a CDN for media, and 24/7 alerting.

---

## 11. Long-Term Development and Expansion Strategy

- **Business platform for mobile operators.** Add group buying for wholesale prices, vendor-to-vendor equipment rental, predictive restocking and demand-driven pop-up events. These build on trust bands, earnings history and the demand forecaster already in place.
- **Corporate fleets.** The fleet portal and location-feed integration are the route to Mister Softee, Kona Ice and Mr. Penguin style partners.
- **Financial products, carefully.** Working-capital advances are attractive but lending-adjacent. They need legal review and operational planning first. Earlier design decisions declined an insurance marketplace and a loan marketplace; reopening them is a business and legal decision.
- **Automation and AI.** Extend the Income Coach and forecaster, use AI for artwork screening (a hook exists), and translate with human review. AI stays out of pricing and ranking decisions.
- **Scale.** Multi-instance realtime, city-by-city launch flags (already built), native app packaging, and international languages.
- **Creative Design Networks.** Shared sign-in, one Stripe setup for the platforms CDN builds (a question you raised), a shared sponsorship program, and cross-promotion. These need a deliberate shared-infrastructure design so one platform's rules do not leak into another's.

---

## 12. Development Priorities and Proposed Timeline

Dates are **proposed**, not confirmed. No calendar dates are given because they depend on your decisions in §13 and on third parties.

| Order | Work | Priority | Milestone it unlocks |
|---|---|---|---|
| 1 | Gateway decision, Stripe production, messaging provider, secret rotation | Critical | **M1 — real money moves** |
| 2 | Live pilot with one ice cream vendor and Pay It Forward | Critical | **M2 — pilot verified** |
| 3 | Attorney text and legal reviews | Critical | **M3 — RTO and grants cleared** (external) |
| 4 | Spanish, how-to videos | High | **M4 — requested features, wave 1** |
| 5 | Guinness tracker, mailed consignment, fleet portal | High | **M5 — partner-ready platform** |
| 6 | PostcardMania live ordering | High | **M6 — first marketing revenue** |
| 7 | Load test, penetration test, screen-reader pass, ops readiness | Critical | **M7 — launch gate** |
| 8 | Public launch (landing switch to live) | — | **M8 — launch** |
| 9 | Ad rewards, commissions, streaming, vendor business tools | Medium–Low | Post-launch phases |

---

## 13. Outstanding Decisions and Client Input Required

1. **Payment gateway.** Use Stripe, or your bank's gateway? The platform is built on Stripe Connect. A different gateway means rewriting the money rails. If Stripe, can Street Serve use its own account with your bank account, or share one under Creative Design Networks?
2. **Launch date.** What is the target? The date has moved several times and I will not hold a date until the payment and legal items clear.
3. **Ad-watching and video ads.** You asked for viewers to earn rank and a discount from 25% down to 10% by watching ads, with users submitting videos. My earlier design review declined video ads before profiles, because it adds fraud and compliance risk and conflicts with optional discounts. Do you want it built as specified, in a reduced form, or deferred?
4. **Guinness record.** Who is the partner vendor, what are the exact rules and dates, and what evidence will the record body need?
5. **Mailed consignment.** Who pays shipping each way, what are the starting limits, and which items are non-returnable?
6. **"Portal for Investment Partners (dividends)."** Which platform did you mean? Dividend language has securities implications, so this needs legal advice before any build.
7. **Commission and lead generation for food trucks.** What are the terms, who pays whom, and how do you want it reported?
8. **Fleet partners.** Which partner will test the integration first? Do they have a tracking system with an API, or will they use ours?
9. **Languages.** Spanish first, then which? Who supplies and reviews the translations?
10. **Slogan.** Should "Businesses on the move" replace the current tagline everywhere? Please confirm on the live site.
11. **Postcards.** Can you supply the PostcardMania API secret and confirm the reseller licence?
12. **Minimum Boost goal.** Raise the $100 minimum so it buys a useful mailing?
13. **Next big phase.** Of working-capital advances, group buying, equipment rental, predictive restocking and pop-up events, which first? (These were my proposals on 28 Oct and are not approved.)
14. **Live stream.** Is it still wanted before launch, or after?

---

## 14. Conclusion and Recommended Next Steps

Street Serve is built far enough that the main risk is no longer missing features. It is **unproven money, unfinished legal text and unconfirmed vendor onboarding**. Most of your core asks (optional discounts, Pay It Forward, consignment, sponsorships, postcards, Franchise Mode and the giveaway) already exist in code. A smaller group (languages, ad rewards, mailed consignment, live streaming, fleet integration, how-to videos) does not.

**Immediate actions:** decide the gateway, complete Stripe production onboarding, install the messaging provider, start the attorney review, and run the one-vendor pilot.

**Next milestone:** M2, a verified end-to-end pilot with real money, real notices and a real ice cream vendor.

**Resources and decisions needed from you:** §13 items 1, 2, 3 and 11 first.

**Direction:** verify, then onboard partners, then expand into the vendor business tools and corporate fleets.

---

### Appendix A — Limits of this analysis
- **Static inspection plus automated tests.** I did not run the app against production systems, a live database or real Stripe, Clerk, Mapbox or PostcardMania accounts. Anything depending on them is marked 🔍 or ⛔.
- **Earlier verification** (August 2026 builds and audits) is cited from project records where I did not re-run it. I re-ran only the backend test suite for this report.
- **Chat coverage.** The export is 20,000 lines across several platforms. I extracted Street Serve requirements by keyword and read the surrounding context for the key ones. A few requirements may have been missed or may belong to another platform.
- **No costs, budgets or dates** were invented. Estimates in §8 are proposals.
- **No secrets** are included. Personal matters in the chat are intentionally left out.

### Appendix B — Where to find more detail
`audit/` (marketplace spec, postcard marketing and community network audits), `LAUNCH_READINESS.md`, `API_CONTRACT_RECONCILIATION.md`, `VISION_GAP_ROADMAP.md`, `MAP_REDESIGN_SPECIFICATION.md`, and in the backend repo `SUPPORT_RUNBOOKS.md`, `LOAD_TEST_PLAN.md`, `DEPLOYMENT_STRATEGY.md`, `SECURITY_GUIDELINES.md` and `THIRD_PARTY_INTEGRATIONS.md`.
