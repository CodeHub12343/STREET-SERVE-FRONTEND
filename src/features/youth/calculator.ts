/**
 * The Future Entrepreneurs fundraising calculator — ILLUSTRATIVE ONLY.
 *
 * It shows how the proposed money split would work (client brief §5–6, master spec §11.5), using
 * the numbers a visitor types in. It is not a forecast, not an offer, and the program is not open.
 * Card processing and sales tax are excluded, as in the brief; who covers card processing is an
 * open decision (D-Y4), and the page says so beside the result.
 *
 * Everything is whole cents so the figures add up exactly:
 *   revenue      = retail × units
 *   supplier     = cost × units                       (repaid to the supplier first)
 *   commission   = 1% of revenue, rounded half-up      (proposed; to a restricted youth fund)
 *   proceeds     = revenue − supplier − commission     (toward the young person's goal)
 *   contributions= average contribution × units        (voluntary, from customers)
 *   total raised = proceeds + contributions
 */

/** Proposed platform commission on youth merchandise sales: 1% (100 basis points). */
export const YOUTH_COMMISSION_BPS = 100;

export const CALCULATOR_LIMITS = {
  maxRetailCents: 100_000,
  maxUnits: 10_000,
  maxContributionCents: 100_000,
} as const;

export interface CalculatorInput {
  retailCents: number;
  costCents: number;
  units: number;
  avgContributionCents: number;
}

export interface CalculatorResult {
  revenueCents: number;
  supplierCents: number;
  commissionCents: number;
  proceedsCents: number;
  contributionsCents: number;
  totalRaisedCents: number;
}

export type CalculatorError = 'cost_above_retail' | 'out_of_range';

/** "$12.5" / "12.50" / "" → cents, or null when it is not a valid amount. */
export function parseDollars(value: string): number | null {
  const v = value.trim().replace(/^\$/, '').replace(/,/g, '');
  if (v === '') return 0;
  if (!/^\d+(\.\d{0,2})?$/.test(v)) return null;
  const [whole, frac = ''] = v.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

export function parseUnits(value: string): number | null {
  const v = value.trim().replace(/,/g, '');
  if (v === '') return 0;
  return /^\d+$/.test(v) ? Number(v) : null;
}

export function validate(input: CalculatorInput): CalculatorError | null {
  const { retailCents, costCents, units, avgContributionCents } = input;
  if (
    retailCents < 0 ||
    retailCents > CALCULATOR_LIMITS.maxRetailCents ||
    costCents < 0 ||
    units < 0 ||
    units > CALCULATOR_LIMITS.maxUnits ||
    avgContributionCents < 0 ||
    avgContributionCents > CALCULATOR_LIMITS.maxContributionCents ||
    !Number.isInteger(units)
  ) {
    return 'out_of_range';
  }
  if (costCents > retailCents) return 'cost_above_retail';
  return null;
}

export function calculate(input: CalculatorInput): CalculatorResult {
  const revenueCents = input.retailCents * input.units;
  const supplierCents = input.costCents * input.units;
  // Half-up rounding of revenue × 1%, in integers (no float).
  const commissionCents = Math.floor((revenueCents * YOUTH_COMMISSION_BPS + 5_000) / 10_000);
  const proceedsCents = revenueCents - supplierCents - commissionCents;
  const contributionsCents = input.avgContributionCents * input.units;
  return {
    revenueCents,
    supplierCents,
    commissionCents,
    proceedsCents,
    contributionsCents,
    totalRaisedCents: proceedsCents + contributionsCents,
  };
}

/** The brief's own worked example: $20 retail, $8 cost. */
export const EXAMPLE_INPUT: CalculatorInput = {
  retailCents: 2_000,
  costCents: 800,
  units: 100,
  avgContributionCents: 0,
};
