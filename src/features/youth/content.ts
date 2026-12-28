/**
 * Copy for `/future-entrepreneurs` — Phase 8A, Stage A of the youth program (master spec §11).
 *
 * Copy rules (checked by `src/test/copyClaims.test.tsx`, which scans this folder, and by
 * `youth.test.tsx`):
 *   • PROPOSED, not open. Nothing here may invite a young person to sign up, apply or start
 *     selling. The only action on the page is an adult interest list.
 *   • Money figures are illustrative and say so. No projection is presented as a result, and the
 *     brief's "nationwide impact" table is left out: it projects to a million participants, and
 *     StreetServes runs one pilot area.
 *   • Customer contributions are never described as tax-deductible.
 *   • No promise that participation is safe, free of cost or legally cleared — the page says what
 *     the program is designed to require, and that it launches only after legal review.
 */
export const youthContent = {
  eyebrow: 'Proposed program · Not yet open',
  name: 'StreetServes Future Entrepreneurs',
  slogan: 'Give young people an opportunity today, and they’ll create opportunities for others tomorrow.',
  h1: 'Small entrepreneurs. Big dreams.',
  intro:
    'We’re developing a program where young people, with the permission and supervision of a parent or legal guardian, could raise money by selling approved merchandise on consignment — without buying inventory up front.',
  notOpen:
    'This program is not open yet. It will launch only after an attorney has reviewed the consignment agreements, youth-participation rules and fundraising structure. Nobody can enrol a young person today. If you’re an adult who’d like to hear when it opens — a parent or guardian, a supplier, a sponsor or a school or organisation — join an interest list below.',
  howTitle: 'How it would work',
  how: [
    'A parent or guardian creates the account and applies on the young person’s behalf.',
    'The parent or guardian gives verified consent and passes identity verification.',
    'StreetServes reviews and approves the application.',
    'The young person picks products from approved suppliers; the parent or guardian approves each choice.',
    'The parent or guardian — not the young person — accepts responsibility for the inventory.',
    'Selling happens only through approved, supervised activities: school, church or organisation events and family networks.',
    'Product costs are repaid to the supplier first.',
    'What remains goes toward the approved fundraising goal.',
    'Unsold merchandise goes back to the supplier under the agreed terms — with no debt for anyone under 18.',
  ],
  goalsTitle: 'What young people could raise money for',
  goals: [
    'Sports teams and athletic equipment',
    'School supplies and educational expenses',
    'College savings',
    'Church and youth groups',
    'Community improvement projects',
    'Mission trips',
    'Charitable organisations',
    'Youth entrepreneurship',
    'Music and artistic development',
    'Family assistance',
    'Personal development opportunities',
    'Approved business start-up expenses',
  ],
  productsTitle: 'Proposed product categories',
  products: [
    { title: 'Clothing and apparel', body: 'Shirts, hats and accessories' },
    { title: 'Packaged snacks', body: 'Approved, sealed packaged foods only' },
    { title: 'Games and toys', body: 'Board games, puzzles and toys' },
    { title: 'Arts and crafts', body: 'Creative and educational kits' },
    { title: 'Seasonal products', body: 'Flowers, gifts and decorations' },
    { title: 'Educational products', body: 'Books and learning materials' },
  ],
  moneyTitle: 'Where the money would go',
  money:
    'The proposed platform commission is 1% of merchandise sales — separate from every other StreetServes fee. The plan is for that entire 1% to go into a restricted fund that helps other young people with shipping, supplies and starter inventory, with StreetServes’ operating costs paid from elsewhere. Customers could add a voluntary contribution toward a participant’s goal.',
  calculatorTitle: 'Illustrative fundraising calculator',
  calculatorNote:
    'Illustrative only — for a program that is not open. Card processing fees and sales tax are not included, and who covers card processing has not been decided. These are not projected results.',
  levelsTitle: 'Proposed inventory levels',
  levelsNote:
    'Proposed limits, not credit and not automatic. Each step up would need a parent or guardian’s approval, and a supplier could always set a lower limit.',
  levels: [
    { name: 'Junior Entrepreneur', max: '$50', unlock: 'Approved application' },
    { name: 'Community Entrepreneur', max: '$100', unlock: '1 completed consignment' },
    { name: 'Rising Entrepreneur', max: '$250', unlock: '2 completed' },
    { name: 'Advanced Entrepreneur', max: '$500', unlock: '3 completed, no open issues' },
    { name: 'Youth Business Leader', max: '$1,000', unlock: '5 completed, guardian re-approval and supplier authorisation' },
    { name: 'Sponsored Entrepreneur', max: '$5,000', unlock: 'Sponsor-funded inventory only, with admin approval' },
  ],
  safetyTitle: 'Designed around young people’s safety',
  safety: [
    'A parent or guardian holds the account, signs every agreement and controls all money. Young people never enter a contract or owe a debt.',
    'No door-to-door selling, no meeting strangers and no unsupervised selling.',
    'No young person ever appears on the live map, and no address, school or precise location is shown publicly.',
    'Public fundraising pages show a first name and last initial only.',
    'No messaging between young people and buyers — questions go to the parent or guardian.',
    'Approved product categories only; nothing restricted, dangerous or age-inappropriate.',
    'No recruitment commissions and no required purchases.',
    'For children under 13, the account is adult-managed, in line with children’s online privacy law.',
  ],
  sponsorTitle: 'Sponsor a young entrepreneur (proposed)',
  sponsorBody:
    'Sponsors could cover inventory, shipping, educational materials or other approved costs. Sponsorships are not on sale yet — join the sponsor interest list and we’ll be in touch when they open.',
  sponsorLevels: [
    { slug: 'starter_25', label: 'Starter Sponsor', amount: '$25' },
    { slug: 'supporter_50', label: 'Youth Supporter', amount: '$50' },
    { slug: 'entrepreneur_100', label: 'Entrepreneur Sponsor', amount: '$100' },
    { slug: 'community_builder_250', label: 'Community Builder', amount: '$250' },
    { slug: 'champion_500', label: 'Youth Champion', amount: '$500' },
    { slug: 'future_leader_1000', label: 'Future Business Leader Sponsor', amount: '$1,000' },
    { slug: 'development_partner_5000', label: 'Community Development Partner', amount: '$5,000+' },
  ],
  contributionsNote:
    'Customer contributions would be voluntary contributions toward a personal fundraising goal. They are not charitable donations for tax purposes unless a campaign is run by a qualifying nonprofit.',
  interestTitle: 'Join an interest list',
  interestLede:
    'For adults only. We’ll email you when the program opens or when we need partners. Please don’t include any details about a child — we don’t collect them at this stage.',
  closing: 'Start fundraising. Build your future. Help someone else build theirs.',
} as const;
