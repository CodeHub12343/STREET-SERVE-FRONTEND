# Street Serve — Development Plan & Progress Report

**Prepared for:** James Bowser, Creative Design Networks
**Prepared by:** Lead Developer, Street Serve
**Date:** 13 November 2026
**Platform:** Street Serve — "Businesses on the Move"

> **How to read this report.** It is written in plain language. Anything technical is kept in a separate file, *DEVELOPMENT_PLAN_TECHNICAL.md*, for anyone who wants the detail. I based "what is built" on the actual software, and "what you want" on your messages to me. I have not invented any dates, prices or promises. Where something is a suggestion from me rather than something you asked for, I say so. Where I could not confirm something works for real people, I say so too.

**What the labels mean**

| Label | Meaning |
|---|---|
| ✅ **Working** | Built, and it passed our automatic checks |
| 🔍 **Needs real-world testing** | Built, but it has not yet been tried with real money, real vendors or real phones |
| 🟡 **Partly done** | Some of it exists, some is missing |
| 🔧 **Being worked on** | In progress now |
| ⬜ **Not started** | Nothing built yet |
| ⛔ **Waiting on something** | Cannot move forward until a decision, account, approval or document arrives |

---

## 1. Summary

**What Street Serve is.** A website and phone app where customers find mobile businesses (food trucks, ice cream trucks, mobile detailers, groomers and more) on a live map, join their line, order, pay, tip and leave reviews. It also lets people who have no money for stock start selling by borrowing products (consignment) or renting equipment until they own it.

**Where we are.** Most of what you have asked for is already built. This includes:

- the live map, ordering and payments
- **Pay It Forward** (buying something for someone else to pick up)
- **optional discounts** (vendors choose whether to give one)
- consignment, rent-to-own and the shelter program
- sponsorship packages, including the Ice Cream Giveaway
- **Franchise Mode** (one owner running many trucks)
- postcard marketing tools

The software is far past an early prototype.

**The honest picture.** The biggest risk now is not missing features. It is that **nothing has been tested with real money and real vendors yet**, some legal paperwork is unfinished, and a few things you asked for have not been started.

**One thing to know.** I ran our automatic checks today. 17 out of 980 failed, in three groups:

- **Sponsorship purchase checks (6 failures).** These most likely still test the old sponsorship price list, which was replaced by the new yearly packages. If so, the checks are out of date rather than the feature being broken, but this is not confirmed. A sponsorship is a money flow, so I will confirm it works properly before launch.
- **Loyalty and referral checks (7 failures).** The stamp cards, reward redemption and referral rewards are failing their checks. I don't know yet whether the checks or the feature is wrong, so treat these as unproven until I look.
- **Housekeeping checks (4 failures).** These include a count of features that have no safety check yet (70 now, against a limit of 39), and one that is designed to alert us when the legal paperwork status changes.

None of this has been traced to a root cause yet. It must be sorted out before launch.

**What stops us today:**

1. **Payments.** We need a live payment account set up and a real test of money moving. We also need your decision on which payment company to use.
2. **Legal documents.** The rent-to-own agreement is a placeholder until a lawyer writes the final version. Rent-to-own stays switched off for the public until then.
3. **Emails and text messages.** The app cannot yet send real emails or texts. Important notices (such as "your consignment is about to expire") currently go nowhere. We need to connect an email and text service.
4. **Postcards.** We need one missing login detail from PostcardMania and your reseller licence before we can sell postcards.

**Things you asked for that do not exist yet:** Spanish and other languages, watching ads to earn rewards, live video streaming, mailing consignment products with shipping costs, how-to videos on the site, and a sign-up area for big fleets like Mister Softee.

**What I recommend we do first:**

1. Decide the payment company and set up live payments.
2. Test everything with **one real ice cream vendor** and a real Pay It Forward giveaway.
3. Connect email and text messages, and get the lawyer started.
4. Add Spanish and put the how-to videos on the site.
5. Decide together what to do about the ad-watching idea (see Section 13).

---

## 2. What the Platform Is and What You Want From It

### 2.1 What it does
- **Find a business.** A live map shows mobile businesses and whether they are driving, parked or away. Customers can join a line, or "Wave Down" a business to ask it to come to them.
- **Order and pay.** Customers order, pay, add an optional tip, get a receipt, and can ask for a refund or report a problem.
- **Start selling without money.** Hubs hold products. A seller borrows them (consignment), sells them, then settles up and returns what is left. Rent-to-own lets someone work toward owning equipment.
- **Give back.** Pay It Forward lets customers buy something for someone else. There is also a shelter program and a sponsor program.
- **Help vendors grow.** Postcard marketing, paid advertising spots, flash sales, loyalty rewards, an AI income coach and a training academy.

### 2.2 Who uses it
Customers, vendors (truck owners), sellers, hubs (stock holders), franchise owners, sponsors and investors, shelter partners, and our own admin team.

### 2.3 How it makes money (as built)
- A small fee on sales, shown clearly to customers.
- Monthly plans for sellers, and paid advertising spots.
- A 10% margin on postcard marketing.
- Sponsorship sales.

We deliberately decided **not** to charge for anything the platform doesn't actually do. For example, we turned down running an insurance or loan marketplace.

### 2.4 Your goals, as I understand them from our chats
- Become "the first mobile business hub" and the next step in mobile business.
- Win big partners first: Mister Softee, Kona Ice, Mr. Penguin and Wonder Inc.
- **Discounts must never be forced.** Vendors who want to "trend" can choose to give one.
- **Pay It Forward comes first.** You said you want to sign up an ice cream truck and run a social media giveaway with it.
- Consignment, especially for your coffee: time limits, shipping costs, limits that grow as sellers prove themselves, and clear notes when items can't be returned.
- Sponsorships, including a Guinness World Record ice cream giveaway.
- Postcard marketing through PostcardMania.
- Spanish and other languages.
- Raise at least $100,000 to get started, with Rabbit Capital possibly working toward $10M.

---

## 3. What We Have Built On (in plain terms)

You don't need to know the technical names. Here is what matters.

| Part | In plain words | Status |
|---|---|---|
| **The app** | Works in a web browser and can be installed on a phone like an app. About 135 screens. | ✅ |
| **The engine behind it** | Handles everything the screens ask for: orders, money, accounts, messages. | ✅ |
| **Sign-in** | A trusted outside service handles log-ins and passwords. | ✅ |
| **Payments** | Built to use Stripe, which takes cards and pays vendors. Every payment is also written into a permanent record book so the numbers always add up. | ✅ built, 🔍 not yet tested with real money |
| **Live updates** | Queue positions and messages update as they happen. | ✅ |
| **Photo and file storage** | Uploaded photos (logos, artwork) are stored safely. | ✅ |
| **AI helper** | Writes friendly coaching messages. It never sets prices or decides rankings. | ✅ |
| **Emails and texts** | The app has a place to plug these in, but **no service is connected yet.** | ⛔ |
| **Safety** | Sign-in checks, limits on repeated requests, and tests that try to cheat the payment system. These tests are helpful, but they are **not** a professional security check. | 🟡 |
| **Speed** | We measured it. The map screen was close to its speed limit, so it needs watching as we grow. | 🟡 |
| **Where it lives** | A test setup is prepared. A final live setup has not been created. | ⛔ |

---

## 4. What Is Already Built

"Working" here means it is built and passed our automatic checks. It does **not** yet mean it has been proven with real customers.

| Feature | What it does | Status |
|---|---|---|
| **Live map** | Shows businesses and their status; list view; map of hubs with stock | ✅ 🔍 Needs a map account key and a phone test |
| **Lines and Wave Down** | Join a line, or ask a business to come to you | ✅ |
| **Ordering and receipts** | Menu, clear price breakdown, optional discount, optional round-up tip | ✅ 🔍 |
| **Fees** | Clear fee breakdown shown to customers | ✅ |
| **Optional discounts** | Vendors choose whether to give a discount | ✅ |
| **Payments and records** | Cards, refunds, disputes, and a permanent money record | ✅ 🔍 |
| **Pay It Forward** | A shared pool, buying a specific item to leave behind, pay-it-forward for suspended items, vendor-set discounts, 12-month expiry | ✅ 🔍 **Your top priority. Needs a real test** |
| **Giveaways** | Vendors can run giveaways with protection against cheating | ✅ |
| **Consignment** | Pick up stock by scanning a QR code, photos, log sales, return stock, settle up, expiry notices | ✅ for in-person pickup; ⬜ for mailed items |
| **Rent-to-own** | Payment plans, reminders, payoff, ownership transfer | 🟡 ⛔ Built, but switched off until the lawyer finishes the agreement |
| **Shelter program** | Partner shelters, training, payouts | ✅ 🔍 Legal review still needed |
| **Franchise Mode** | One owner manages many trucks, team members, and splits money between them. It can be turned off. | ✅ 🔍 Built 28 Oct; not yet used by a real franchise |
| **Sponsorships** | Public price list (no account needed), pay after signing in, logo review, delivery tracking, public sponsor list | ✅ 🔍 |
| **Ice Cream Giveaway sponsors** | Separate 90-day packages (from $3,000) on their own page | ✅ for selling packages; ⬜ for tracking the record |
| **Boost (postcard campaigns)** | Vendors raise money for postcard mailings | ✅ 🔍 |
| **Postcard marketing** | Targeting by area, artwork checks, quotes, resale records | 🟡 ⛔ Needs PostcardMania login detail and your reseller licence |
| **Paid advertising spots** | Businesses pay to be featured | ✅ (this is **not** the ad-watching idea) |
| **Seller tools** | Plans, earnings, taxes, training academy, badges | ✅ |
| **AI income coach** | Forecasts busy times and gives honest coaching | ✅ 🔍 |
| **Delivery help** | Drivers deliver orders | 🟡 The engine is built; screens need checking |
| **Messaging** | Chat with names, photos, online status, read receipts | ✅ |
| **Loyalty and referrals** | Rewards with protection against abuse | ✅ |
| **Admin tools** | Users, disputes, fraud, money checks | ✅ |
| **Phone install and accessibility** | Installable, works offline, checked for 3 public screens | ✅ for those screens; others still to check |
| **Landing page** | One switch changes it from "coming soon" to "live" | ✅ |

---

## 5. Where Development Stands Right Now

**Being worked on outside the software:** the how-to videos (you saw a draft on 26 Oct), the sponsorship and pitch decks, and the PostcardMania relationship.

**Most recent software work (28 Oct):** Franchise Mode, the Ice Cream Giveaway, pay-it-forward for suspended items, and a fix to get the site publishing correctly.

**Built, but waiting for real-world testing:**
- Real payments for orders, Pay It Forward, sponsorships and vendor payouts.
- The map on real phones, and sign-in on the live site.
- Franchise Mode with a real multi-truck business.
- The customer side of delivery.

**Known issues and risks, in plain words:**
- **17 automatic checks fail** (see Section 1): sponsorship purchases, loyalty and referral rewards, and a few housekeeping checks. Until each is traced, I can't say those features are working. This is the first thing I will fix.
- **Legal paperwork is placeholder text.** Rent-to-own is switched off until a lawyer finishes it.
- **Screens built before the engine.** Parts of the app were first built with pretend data. Most have been connected to the real engine, but each screen must still be checked with real data.
- **Booking times** use one time zone only. That will show wrong times outside the pilot city until fixed.
- **Minimum postcard campaign ($100)** buys far fewer postcards than we expected (about 87 at today's price). It needs a decision from you.
- **Some rules were found "saved but never applied"** in earlier checks. We fixed them and added a guard, but it needs re-checking after each big feature.
- **A password-type code for a vendor was once shared in plain text.** It should be replaced with a new one, if that hasn't been done.
- **Website hosting:** the landing page started on one hosting service and later work targets another. We need to confirm which one is final.

**Overall:** the product is rich and well tested in the lab. The next stage is **proving it in the real world**, not adding more features.

---

## 6. What Still Needs To Be Done

| # | Task | Why it matters | Who asked |
|---|---|---|---|
| 1 | Final legal text for the four agreements | Needed before rent-to-own can go live; the main launch blocker | Me |
| 2 | Legal review of the features close to lending (spot me, shelter grants) | They already exist and could carry legal risk | Me |
| 3 | Connect an email and text service | Some notices are promises in the agreements | Me |
| 4 | Set up live payments and test a real payout | No real money has moved yet | You |
| 5 | Spanish and other languages | You asked; nothing exists yet | You |
| 6 | How-to videos on the site and in the menu | You asked several times | You |
| 7 | Mailed consignment with shipping costs both ways | Needed for your coffee consignment | You |
| 8 | Guinness record tracker (24-hour counter and proof) | The record needs evidence, not just sponsors | You (implied) |
| 9 | Sign-up area for big fleets to connect their trucks | Needed for Mister Softee, Kona Ice and others | You |
| 10 | Ad-watching rewards and user-submitted video ads | You asked; it needs a decision first | You |
| 11 | Live video streaming | You asked in May | You |
| 12 | Finish delivery screens | Engine is built; screens unclear | Me |
| 13 | Check every screen for people with disabilities | Only 3 public screens checked so far | Me |
| 14 | Check every screen against real data | Pretend data hid some mismatches | Me |
| 15 | Stress test, emergency practice, and a professional security test | Not done yet | Me |
| 16 | Fix time zones for bookings | Wrong times outside the pilot city | Me |
| 17 | Check the slogan "Businesses on the move" | I could not find those exact words in the app | You |
| 18 | Monitoring, alerts and backups for the live site | Needed before real users | Me |

---

## 7. Your Requests, Item by Item

| # | What you asked for | Status | Notes |
|---|---|---|---|
| R1 | Discounts are optional | ✅ | Vendors choose |
| R2 | A platform for all kinds of mobile businesses | ✅ 🔍 | Map, reviews, booking, promotions exist |
| R3 | A portal where companies connect their own systems | ⬜ | Franchise Mode works on our system, but there is no sign-up for outside fleets |
| R4 | Vendors can start a mobile store and sell on the move | ✅ | |
| R5 | A nicer map, not "black and plain" | 🟡 | First colour redesign done; the rest is planned |
| R6 | Slogan "Businesses on the move" | 🔍 | Please check the live site |
| R7 | Logo on the website | ✅ | |
| R8 | Sponsorship page that captures info after payment | ✅ | |
| R9 | Sponsorships in the menu, visible without signing up | ✅ | Payment needs an account |
| R10 | Sponsorship deck naming PostcardMania | ✅ | Delivered |
| R11 | Guinness record sponsors and menu link | 🟡 | Sponsor packages built; no record counter |
| R12 | Yearly sponsor packages | ✅ | Five levels, $10,000 to $1,000,000 |
| R13 | "Portal for Investment Partners (dividends)" button | 🔍 | I'm not sure which platform you meant |
| R14 | Pay It Forward with a pool and specific items | ✅ 🔍 | |
| R15 | Vendors set their own pay-it-forward discount | ✅ | |
| R16 | Pay It Forward must work before launch | ✅ 🔍 | Needs the real test |
| R17 | Tips offered after a sale, never demanded | ✅ | |
| R18 | Consignment with a time limit | ✅ | |
| R19 | Mailed consignment with shipping both ways | ⬜ | Not built |
| R20 | Consignment limits that grow with trust | 🔍 | Trust levels exist; need to confirm they control consignment |
| R21 | Some items marked non-returnable | 🔍 | Need to confirm it shows on consignment |
| R22 | Postcards by ZIP code and target groups | 🟡 | ZIP and radius done; neighbourhood targeting is not offered by the printer |
| R23 | Resell PostcardMania postcards | 🟡 ⛔ | Built; needs their login detail and your reseller licence |
| R24 | Earn commission on leads for food trucks | ⬜ | Needs your terms |
| R25 | Many vendors under one franchise | ✅ 🔍 | Franchise Mode |
| R26 | Users can set up giveaways | ✅ | |
| R27 | Spanish and other languages | ⬜ | Nothing exists |
| R28 | Live streaming from phones | ⬜ | |
| R29 | Watch ads to earn rewards; users submit videos | ⬜ | The existing ads are paid spots, not rewards |
| R30 | More ads watched, better rank, discount from 25% down to 10% | ⬜ | Conflicts with our "discounts are optional" rule (see Section 13) |
| R31 | How-to videos on the site and in the menu | 🔧 | Videos in production; no page for them yet |
| R32 | Pitch deck, one-pager, business plan | ✅ | Delivered |
| R33 | Connect delivery robots such as Coco | ⬜ | Starts as outreach, no software yet |
| R34 | Use your bank's payment system | ⛔ | Needs your decision |
| R35 | Target ice cream trucks first | ✅ | |
| R36 | "Ads Safe Code" idea | ⬜ | Not clear what it should do |
| R37 | Launch date | ⛔ | It has moved several times; none is confirmed now |
| R38 | Raise $100K minimum; Rabbit Capital $10M | ⛔ | Not in the software; nothing confirmed |

**I need your clarification on:** R13, R24, R36, and whether R29–R30 should still be built as you described.

---

## 8. Roadmap: What Comes Next

These times are **my rough suggestions** for one lead developer. They are not promises, and they assume the things each step depends on arrive on time.

| Phase | Area | What we'd do | Priority | Now | Depends on | Result | Rough time |
|---|---|---|---|---|---|---|---|
| **0 — Right now** | Live payments | Choose the payment company, set up live payments, replace shared codes, connect email and text | Critical | ⛔ | Your decision; business bank and company details | Real money moves in a safe test | 1–2 weeks |
| **0** | Real test | One real ice cream vendor, a Pay It Forward pool, a small live giveaway, order-to-payout run | Critical | 🔍 | Live payments | Proof it works; a list of fixes | 1–2 weeks |
| **0** | Legal | Lawyer writes final agreements and reviews lending-like features | Critical | ⛔ | Hiring a lawyer | Rent-to-own can switch on | Depends on lawyer |
| **0** | Fix failing checks | Find and fix the ~17 failing checks | Critical | 🔧 | None | All checks green again | A few days |
| **1 — Your requests** | Languages | Spanish first, language switch, all main screens | High | ⬜ | Translations | Spanish works end to end | 3–4 weeks |
| **1** | How-to videos | Video page and menu entry | High | 🔧 | Finished videos | Videos in the menu | About 1 week |
| **1** | Guinness record | 24-hour counter, verified redemptions, proof export | High | 🟡 | Guinness rules; a partner vendor | Record dashboard | 2–3 weeks |
| **1** | Mailed consignment | Shipping costs both ways, no-return items, growing limits | High | ⬜ | Your shipping rules | Mailed consignment works | 3–4 weeks |
| **1** | Fleet sign-up | Application form, our review, connect their trucks to the map | High | ⬜ | A partner to try it with | First outside fleet on the map | 4–6 weeks |
| **2 — Marketing income** | Postcards | Live login, first real order, margin check | High | ⛔ | PostcardMania detail; reseller licence | First resold campaign | 1–2 weeks |
| **2** | Partner commissions | Commission on leads for third parties | Medium | ⬜ | Your terms | Commission reports | 3–4 weeks after planning |
| **2** | Ad rewards | Reward viewers, accept user videos, if you approve a version | Medium | ⬜ | Your decision | Reward system or agreed alternative | 4–6 weeks after decision |
| **2** | Map redesign | Remaining map polish | Medium | 🟡 | Your review | Nicer map | 3–5 weeks |
| **3 — Before launch** | Testing | Stress test, professional security test, accessibility checks, emergency practice | Critical | ⬜ | A test setup like the real one | Signed-off checklist | 2–3 weeks plus outside testers |
| **3** | Running the site | Monitoring, alerts, backups | Critical | 🟡 | Hosting choice | Ready to operate | About 1 week |
| **3** | Tidy-up | Check screens against real data; fix time zones | High | 🟡 | None | Fewer surprises | 1–2 weeks |
| **4 — After launch** | Live streaming | Phone video streaming | Low–Medium | ⬜ | A streaming service; moderation plan | Basic streaming | 4–6 weeks |
| **4** | Vendor business tools | Group buying, equipment sharing, smart restocking, pop-up events | Medium | ⬜ | Real vendor data; your approval | One tool at a time | 3–5 weeks each |
| **5 — Long term** | Money products | Working-capital advances, insurance-like services | Low | ⬜ | Legal, licences, a plan | Decision first | Can't estimate yet |
| **5** | Growth | App store versions, new cities, robot partners | Low | ⬜ | Traction | Expansion | Can't estimate yet |

**Why this order**
1. **Money first.** Nothing matters if payments don't work in real life.
2. **Prove it before adding more.** Most things are built. Real-world proof is worth more than new features.
3. **Then your requested features,** ordered by how often you asked and what partners need.
4. **Then income from partners** once the legal and login items are ready.
5. **Then hardening and testing** before the public launch.

---

## 9. What Must Happen Before We Launch

**Setup**
- [ ] Live payment account approved, a payout tested, and a real payment received.
- [ ] Lawyer's text replaces every placeholder agreement, or the features that need it stay off.
- [ ] Email and text service connected, and a real notice delivered in a test.
- [ ] Live database set up and checked.
- [ ] Final website address, security certificate and hosting set up.
- [ ] Only then, switch the landing page from "coming soon" to "live".

**Testing**
- **Everyday use:** orders, lines, Wave Down, refunds, disputes and reviews.
- **Your key features:** Pay It Forward, giveaways, consignment, sponsor purchase through logo approval.
- **Outside services:** payments, sign-in, the map, file uploads, PostcardMania, email and text.
- **Safety and speed:** a professional security test; a stress test with several times the busiest day we expect; checks for people who use screen readers.

**After launch**
- Alerts when something looks wrong with money or speed.
- Automatic backups, and a practice restore.
- A written plan for support problems, and a practice run.

**Outside approvals:** the lawyer, a reseller licence for postcards, your company and bank details for the payment account, and any local rules for the launch city (Modesto, CA).

---

## 10. Money, Services and Third Parties

**This report does not set a budget.** I only list prices I actually know. Everything else says "quote needed" or "not verified".

| Service | What it's for | Must have? | Cost |
|---|---|---|---|
| Stripe | Card payments, taxes, ID checks | Yes (or another payment company) | Normal per-payment fees; not checked here |
| Clerk | Sign-in | Yes | Not checked |
| Database service | Stores all information | Yes | Not checked |
| Fast memory service | Speeds things up and runs background jobs | Yes | Not checked |
| Hosting for the engine | Runs the app | Yes | Test plan chosen; final plan to be chosen |
| Hosting for the website | Shows the site | Yes | Not checked |
| Mapbox | The map | Yes | Based on usage; not checked |
| File storage | Photos and artwork | Yes | Not checked |
| Email and text service | Sends notices | Yes | Not chosen yet |
| PostcardMania | Postcards | Optional (earns money) | **Known:** about $1.03 per postcard at our current rate (as of August); a better rate may be possible |
| AI service (Gemini) | Friendly wording | Optional | Not checked; the app works without it |
| Weather feed | Busy-time forecasts | Optional | Not checked |
| Lawyer | Agreements and legal review | Yes | Quote needed |
| Security tester | Professional security check | Yes before growing | Quote needed |
| Translators | Spanish and others | Yes if launching in Spanish | Quote needed |
| Streaming service | Live video | Optional, later | Quote needed |

**Your funding comments (not promises):** you said you need at least $100,000 and that Rabbit Capital may work toward $10M. I have not counted either as money we have.

**For growth later:** more servers, a plan for a larger database, faster delivery of photos and video, and round-the-clock alerts.

---

## 11. Long-Term Vision

- **A full business platform for mobile operators.** Group buying for wholesale prices, equipment sharing between vendors, smart restocking advice and pop-up events driven by local demand. I suggested these on 28 October. They are not approved yet.
- **Big fleets.** A sign-up and connection area to bring Mister Softee, Kona Ice and Mr. Penguin style partners onto the map.
- **Money products, carefully.** Working-capital advances are attractive but are close to lending, so they need lawyers and a plan first. We previously decided not to run insurance or loan marketplaces. Reopening that is a business and legal decision.
- **AI and automation.** More help for vendors; AI that checks artwork; translations reviewed by people. AI stays out of pricing and rankings.
- **Growth.** Launch city by city (already built in), app store versions, and more languages.
- **Creative Design Networks.** One sign-in and one payment setup shared across the platforms we build, plus shared sponsorships. We need to design this carefully so one platform's rules don't spill into another.

---

## 12. Suggested Order and Milestones

No calendar dates are given, because they depend on your decisions in Section 13 and on outside companies.

| Order | Work | Priority | Milestone |
|---|---|---|---|
| 1 | Payment decision, live payments, email and texts, replace shared codes, fix failing checks | Critical | **M1 — real money moves** |
| 2 | Real pilot with one ice cream vendor and Pay It Forward | Critical | **M2 — pilot proven** |
| 3 | Lawyer text and legal reviews | Critical | **M3 — rent-to-own and grants cleared** (outside our control) |
| 4 | Spanish and how-to videos | High | **M4 — your requests, first batch** |
| 5 | Guinness tracker, mailed consignment, fleet sign-up | High | **M5 — ready for partners** |
| 6 | Live postcard ordering | High | **M6 — first marketing income** |
| 7 | Stress test, security test, accessibility, readiness | Critical | **M7 — launch gate** |
| 8 | Public launch | — | **M8 — launch** |
| 9 | Ad rewards, commissions, streaming, vendor tools | Medium to Low | After launch |

---

## 13. Decisions I Need From You

For each one I've said what it affects.

1. **Which payment company?** Street Serve is built for Stripe. Using your bank's system instead would mean rebuilding the payment parts. *If Stripe:* should Street Serve have its own account using your bank account, or share one under Creative Design Networks?
2. **Launch date.** What should we aim for? It has moved several times. I won't promise a date until payments and legal items are ready.
3. **Ad-watching and video ads.** You asked that people earn rank and a discount (from 25% down to 10%) by watching ads, with users submitting videos. Earlier I advised against it because it invites cheating, adds legal and moderation work, and conflicts with "discounts are optional". *Do you want it:* as described, in a smaller form, or later?
4. **Guinness record.** Which vendor is the partner? What are the exact rules and dates? What proof does Guinness need?
5. **Mailed consignment.** Who pays shipping each way? What are the starting limits? Which items can't be returned?
6. **"Portal for Investment Partners (dividends)."** Which platform did you mean? Promising dividends can bring securities law into play, so we need legal advice before building.
7. **Commissions on leads for food trucks.** What are the terms, who pays whom, and how should it be reported?
8. **Fleet partners.** Which partner will try the connection first? Do they have their own tracking system, or will they use ours?
9. **Languages.** Spanish first, then which? Who will supply and check the translations?
10. **Slogan.** Should "Businesses on the move" replace the current line everywhere? Please look at the live site and tell me what you see.
11. **Postcards.** Can you get the missing PostcardMania login detail and confirm your reseller licence?
12. **Minimum postcard campaign.** Should we raise the $100 minimum so it buys a useful mailing?
13. **Next big phase.** Of working-capital advances, group buying, equipment sharing, smart restocking and pop-up events, which should come first?
14. **Live streaming.** Do you want it before launch, or after?

---

## 14. Conclusion and Next Steps

Street Serve is built further than it may feel. The main risks are **untested real money, unfinished legal text, and the first real vendor not yet signed up.** Most of what you asked for already exists: optional discounts, Pay It Forward, consignment, sponsorships, postcards, Franchise Mode and the giveaway. A smaller group does not: languages, ad rewards, mailed consignment, live streaming, fleet sign-up and the how-to videos.

**Do now:** choose the payment company, set up live payments, connect email and texts, start the lawyer, and run the one-vendor pilot.

**Next milestone:** **M2**, a proven pilot with real money, real notices and a real ice cream vendor.

**What I need from you first:** decisions 1, 2, 3 and 11 in Section 13.

**Direction:** prove it works, bring in partners, then grow into vendor business tools and big fleets.

---

### Limits of this report
- **I did not test with real accounts.** I did not run anything against real payments, real sign-ins, the real map or PostcardMania. Anything that depends on them is marked 🔍 or ⛔.
- **Earlier checks.** Where I did not re-run earlier work from August, I relied on our notes from that time. I only re-ran the main set of automatic checks today.
- **Your chat history.** It is about 20,000 lines across several platforms. I found the Street Serve requests by searching and reading the key messages. I may have missed a few, or included one that belongs to another platform.
- **No invented numbers.** I made up no budgets, deadlines or approvals. Durations are rough suggestions.
- **Private matters.** Personal topics in the chat are left out on purpose.

For technical details (file locations, test results, the technology used), see **DEVELOPMENT_PLAN_TECHNICAL.md** in the same folder.
