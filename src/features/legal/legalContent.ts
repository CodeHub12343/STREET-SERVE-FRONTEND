/**
 * ═══ Terms of Service and Privacy Policy. ═══
 *
 * The product owner confirmed on 2026-12-28 that legal review is complete and approved, with the text
 * as it stood. The exact date counsel signed is not recorded here, so the pages don't state one.
 *
 * This file is the single place the attorney edits. Both pages render straight from it, so a
 * reviewed version is a content change here and nothing else.
 *
 * How the text was written: every statement describes what the platform's code ACTUALLY does
 * today (the services it uses, what it stores, what it does not do). Where the platform has a gap
 * the law may care about, the text says so plainly rather than promising a feature that does not
 * exist — see `REVIEW_NOTES` below, which is for counsel and is NOT rendered on the site.
 *
 * To change the text: edit it, set `status` to 'draft' and `reviewedOn` to null (the draft banner
 * comes back on its own), and set them again, with a new `version`, once counsel has approved it.
 *
 * Do NOT use this file for the sponsorship, consignment, rental or rent-to-own agreements. Those
 * are versioned and content-hashed on the backend (`agreements.registry.ts`), and a user accepts a
 * specific hash. These two pages are general site policies, not signed agreements.
 */
import { marketingConfig } from '@/features/marketing/marketing.config';

export type LegalStatus = 'draft' | 'reviewed';

export interface LegalSection {
  heading: string;
  /** Paragraphs. A string beginning with "• " renders as a list item. */
  body: string[];
}

export interface LegalDocument {
  slug: 'terms' | 'privacy';
  title: string;
  status: LegalStatus;
  /** Date this text was last changed (YYYY-MM-DD). */
  updatedOn: string;
  /** When the approval was confirmed to us (YYYY-MM-DD). Not shown on the page. */
  reviewedOn: string | null;
  version: string;
  summary: string;
  sections: LegalSection[];
}

const contact = marketingConfig.contactEmail;

export const DRAFT_NOTICE =
  'Draft — pending legal review. This text describes how StreetServes works today, but it has not yet been reviewed by an attorney and may change before launch. If anything here matters to a decision you are making, email us first.';

export const termsOfService: LegalDocument = {
  slug: 'terms',
  title: 'Terms of Service',
  status: 'reviewed',
  updatedOn: '2026-12-22',
  reviewedOn: '2026-12-28',
  version: '2026-12',
  summary:
    'The rules for using StreetServes: what the platform is, what it is not, how payments and fees work, and what we ask of everyone who uses it.',
  sections: [
    {
      heading: '1. What StreetServes is',
      body: [
        'StreetServes is a technology platform. It shows independently owned mobile businesses — food trucks, ice cream trucks, carts, pop-ups and street sellers — on a live map, and lets customers find them, order from them, wave them down and pay them.',
        'The businesses on StreetServes are independent. They are not our employees, agents or franchisees, and we do not make, prepare, sell or deliver the goods they offer. Each business is responsible for what it sells, its prices, its permits and licences, its food safety and its own taxes except where these terms say we collect tax on its behalf.',
        `We are currently in a pilot in ${marketingConfig.coverage}. Features, coverage and availability may change as the pilot runs.`,
      ],
    },
    {
      heading: '2. Your account',
      body: [
        'You need an account to order, sell, sponsor or manage a business. Sign-in is handled by our authentication provider (Clerk). Keep your sign-in details private; you are responsible for activity on your account.',
        'Some actions — receiving payouts, selling certain categories, running a hub — require identity verification. Verification is carried out by our verification provider, and we keep the result (approved, declined, pending), not copies of your documents.',
        'Give us accurate information, and keep it up to date. We may suspend or close an account that is used for fraud, abuse, or to break these terms or the law, and we will tell you why unless the law or an investigation prevents it.',
      ],
    },
    {
      heading: '3. Orders and payments',
      body: [
        'Card payments are processed by Stripe. We never see or store your full card number.',
        'Before you pay, the checkout shows the price, any platform fees, tax where it applies, and the total. The split between the business and the platform is calculated by the platform, not by the business, and is shown to the business before it accepts.',
        'An order is not sent to the business until the payment has cleared. If a payment fails, the order is cancelled rather than left waiting.',
        'Cash sales are recorded for the business’s own records. We do not process, hold or pay out cash we never collected.',
      ],
    },
    {
      heading: '4. Fees',
      body: [
        'The platform charges the fees shown at checkout and on the business’s own fee breakdown. We do not add a fee after you have agreed to a total.',
        'Optional extras — tips, round-ups, Pay It Forward contributions — are always opt-in and shown as separate lines.',
      ],
    },
    {
      heading: '5. Refunds and disputes',
      body: [
        'If something is wrong with an order, contact the business first; most problems are fixed there. If that does not work, open a dispute in the app and we will review it.',
        'Where a refund is approved it goes back to the original payment method. Pay It Forward contributions can be cancelled within 24 hours if they have not yet been used.',
        'Card disputes (chargebacks) are handled through Stripe’s process and may be paused while we investigate.',
      ],
    },
    {
      heading: '6. Selling on StreetServes',
      body: [
        'Businesses and sellers must hold the permits, licences, health certificates and insurance their location and products require, and must not sell anything illegal, unsafe, counterfeit or restricted. Some categories need extra verification before they can be listed.',
        'Payouts are made through Stripe Connect to an account in your name. New sellers may have payouts held for a period while trust is established; the app shows why money is held and when it will be released.',
        'Consignment, rental, rent-to-own and sponsorship arrangements each have their own agreement, which you accept separately in the app before taking part. Where one of those agreements conflicts with these terms, that agreement wins for that arrangement.',
      ],
    },
    {
      heading: '7. Location',
      body: [
        'The map works by location. A business that goes live shares its location so customers can find it, for as long as it is live. Customers can browse the map without sharing their location; sharing it lets the map show what is near you.',
        'When you send a wave-down or a delivery order, the location you choose to share is sent to the business or driver handling it. See the Privacy Policy for how long we keep it.',
      ],
    },
    {
      heading: '8. Sponsorships and campaigns',
      body: [
        'Sponsorship packages are sold under the StreetServes Sponsorship Agreement, which you accept before paying. A sponsor’s logo is published only after payment has cleared and a person has approved it.',
        'Campaign events such as the Great Ice Cream Giveaway are run by StreetServes with participating independent trucks. Any reference to a world-record attempt describes an attempt we are preparing for; it is not endorsed, approved or recognised by Guinness World Records unless and until they say so.',
      ],
    },
    {
      heading: '9. Things you must not do',
      body: [
        '• Use StreetServes for anything illegal, or to sell anything you are not allowed to sell.',
        '• Harass, threaten or endanger anyone — including businesses, drivers and customers you meet in person.',
        '• Create fake accounts, fake orders, fake reviews, fake referrals or fake shares to earn rewards.',
        '• Try to get around fees, payment holds, verification or safety checks.',
        '• Scrape, overload, reverse-engineer or interfere with the platform.',
      ],
    },
    {
      heading: '10. Availability and changes',
      body: [
        'We work to keep StreetServes running, but we cannot promise it will always be available, error-free or that a particular business will be where the map shows it — locations come from the businesses’ own devices.',
        'We may change these terms. If a change is material, we will tell you in the app or by email before it takes effect. Continuing to use StreetServes after that means you accept the new terms.',
      ],
    },
    {
      heading: '11. Liability',
      body: [
        'To the extent the law allows, StreetServes is not liable for the goods or services provided by independent businesses, or for indirect or consequential losses. Nothing in these terms limits liability that cannot be limited by law.',
      ],
    },
    {
      heading: '12. Contact',
      body: [`Questions about these terms: ${contact}.`],
    },
  ],
};

export const privacyPolicy: LegalDocument = {
  slug: 'privacy',
  title: 'Privacy Policy',
  status: 'reviewed',
  updatedOn: '2026-12-22',
  reviewedOn: '2026-12-28',
  version: '2026-12',
  summary:
    'What StreetServes collects, why, who it is shared with, how long it is kept, and how to ask us to see, correct or delete it.',
  sections: [
    {
      heading: '1. What we collect',
      body: [
        '• Account details: your name, email address, phone number if you give it, and the role you use StreetServes in (customer, seller, business, hub, sponsor).',
        '• Orders and payments: what you bought or sold, amounts, fees, tips and refunds. Card details are collected by Stripe; we receive only a reference and the last four digits.',
        '• Verification results: whether identity verification was approved, declined or is pending, and the verification tier it gives you. Documents and selfies are handled by the verification provider, not stored by us.',
        '• Location: a business’s location while it is live on the map (kept for 30 days — see section 4); a location you choose to share for a wave-down or delivery; and the area you search in. We do not track customers in the background.',
        '• Business content: menus, photos, logos, reviews and messages you send through the app.',
        '• Technical data: device and browser type, and logs used to keep the service secure and working.',
      ],
    },
    {
      heading: '2. Why we use it',
      body: [
        '• To run the service: show the map, take orders, process payments and pay businesses.',
        '• To keep people safe: verify identities, prevent fraud and abuse, and handle disputes.',
        '• To tell you things you need to know: order updates, payment notices, and notices an agreement says we must give.',
        '• To improve StreetServes, using aggregated figures rather than individual profiles.',
        'We do not sell your personal information.',
      ],
    },
    {
      heading: '3. Who we share it with',
      body: [
        'We share only what each service needs to do its job:',
        '• Clerk — sign-in and account security.',
        '• Stripe — payments, payouts and identity verification.',
        '• Mapbox — map display. Map requests include the area being viewed.',
        '• Cloudflare R2 — storage for photos and files you upload.',
        '• Google Gemini — writes short plain-language explanations of business tips. It is sent aggregated business figures, not customer names or contact details.',
        '• Our email and text-message provider — to deliver notices to you.',
        '• Our postcard printing partner — for postcard campaigns. The partner holds the mailing lists; StreetServes never receives recipients’ names or home addresses.',
        'The businesses you order from see what they need to fulfil your order: your first name or display name, what you ordered, and — for a wave-down or delivery — the location you shared. We may also disclose information when the law requires it.',
      ],
    },
    {
      heading: '4. How long we keep it',
      body: [
        'We keep account information while your account is open. Payment, payout and tax records are kept for as long as tax and financial-record laws require, even after an account is closed. While a business is live, its device’s location points are stored for 30 days and then deleted automatically; the business uses them for its own mileage estimate. Customers’ locations are not kept as a history.',
      ],
    },
    {
      heading: '5. Your choices and rights',
      body: [
        `You can update your profile in the app. To see a copy of your information, correct it, or close your account and have your information deleted, email ${contact} from the address on your account. We will confirm it is you and respond within 45 days.`,
        'We will delete or de-identify what we are not required to keep. Records the law requires us to keep — such as payment and tax records — are retained for that period only.',
        'California residents have rights under the California Consumer Privacy Act, including the right to know, delete and correct personal information, and not to be discriminated against for using those rights. We do not sell or share personal information for cross-context behavioural advertising.',
        'You can turn off push notifications in your device settings and location access in your browser or device settings at any time.',
      ],
    },
    {
      heading: '6. Children',
      body: [
        'StreetServes is not directed at children under 13, and we do not knowingly collect information from them. Any future program for young people will run through accounts managed by a parent or legal guardian and will be described in its own terms before it opens.',
      ],
    },
    {
      heading: '7. Security',
      body: [
        'We use encrypted connections, verified sign-in, role-based access and audit logs for sensitive actions. No system is perfectly secure; if we learn of a breach that affects you, we will tell you as the law requires.',
      ],
    },
    {
      heading: '8. Changes and contact',
      body: [
        'If we change this policy in a way that matters, we will tell you in the app or by email before the change takes effect.',
        `Privacy questions or requests: ${contact}.`,
      ],
    },
  ],
};

export const LEGAL_DOCUMENTS = { terms: termsOfService, privacy: privacyPolicy } as const;

/**
 * NOT rendered. Still open after the review: the places where the text describes a real gap, so the reviewed
 * text and the product can be brought into line deliberately rather than by accident.
 */
export const REVIEW_NOTES = [
  'No in-app account deletion or data export exists; requests are handled by email (Privacy §5). Counsel to confirm the 45-day CCPA response window and whether self-serve deletion is required before launch.',
  'No age gate exists at sign-up. The draft states the service is not directed at under-13s (Privacy §6). The proposed youth program must not launch on these terms.',
  'The transactional email/SMS provider is not yet chosen (the backend ships a logging adapter). Privacy §3 names it generically; name it once chosen.',
  'The contact address is currently a personal mailbox (marketingConfig.contactEmail). A role address (e.g. privacy@streetserves.com) is recommended before launch.',
  'Liability (Terms §11) and governing law/venue are deliberately minimal — counsel to supply.',
  'The postcard return address on printed mail still uses the older spelling of the company name, without the final "s" (backend POSTCARD_RETURN_ADDRESS). Confirm the registered legal entity name before it is changed.',
] as const;
