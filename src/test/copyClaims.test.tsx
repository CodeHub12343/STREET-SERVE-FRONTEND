/**
 * Copy rules for everything a visitor reads before signing in.
 *
 * The site has shipped false claims before — "Live in all states Nationwide" while the platform
 * ran one pilot, sample businesses presented as real ones, a world-record attempt worded as if it
 * were sanctioned. Each was fixed once and could come back with one careless edit. These tests are
 * what stops it: they scan the marketing, legal and public-route source (code and string literals,
 * not comments — a comment explaining why a claim was removed is allowed to quote it).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LegalDocumentPage } from '@/features/legal/LegalDocumentPage';
import { DRAFT_NOTICE, LEGAL_DOCUMENTS } from '@/features/legal/legalContent';
import { giveawayCallout } from '@/features/marketing/content';
import { marketingConfig } from '@/features/marketing/marketing.config';
import { renderWithTheme, screen } from './test-utils';

const ROOT = join(__dirname, '..');
const SCANNED_DIRS = ['features/marketing', 'features/legal', 'features/campaigns', 'features/youth', 'features/sharing', 'features/transport', 'app/(marketing)'];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry) && !/\.(test|stories)\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

/** Source with block and line comments removed (but not the `//` inside `https://`). */
function withoutComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const FILES = SCANNED_DIRS.flatMap((d) => walk(join(ROOT, d))).map((file) => ({
  file: relative(ROOT, file).replace(/\\/g, '/'),
  code: withoutComments(readFileSync(file, 'utf8')),
}));

/**
 * Claims the site must not make. Each names WHY, because the failure message is what the next
 * person editing copy will read.
 */
const FORBIDDEN: { pattern: RegExp; why: string }[] = [
  { pattern: /\bnation\s*wide\b/i, why: 'StreetServes runs one pilot area; it is not nationwide.' },
  { pattern: /\ball (50 )?states\b/i, why: 'StreetServes runs one pilot area, not every state.' },
  {
    pattern: /\bguarantee(d|s)?\b/i,
    why: 'No outcome (earnings, sales, visibility, delivery) is guaranteed.',
  },
  {
    pattern: /\b(approved|endorsed|sanctioned|certified|verified|backed)\s+by\s+guinness\b/i,
    why: 'Guinness World Records has not approved or endorsed the campaign.',
  },
  {
    pattern: /\bguinness[\s-]+(approved|endorsed|sanctioned|certified)\b/i,
    why: 'Guinness World Records has not approved or endorsed the campaign.',
  },
  {
    pattern: /\bofficial\s+(guinness\s+)?world[\s-]+record\b/i,
    why: 'The record attempt is anticipated, not official.',
  },
  {
    pattern:
      /\b(world[\s-]+record[\s-]+holders?|broke\s+the\s+(guinness\s+)?world\s+record|set\s+a\s+(new\s+)?world\s+record)\b/i,
    why: 'No record has been set; the attempt has not happened.',
  },
  {
    pattern: /\btax[\s-]+deductible\b/i,
    why: 'Contributions are not described as tax-deductible without legal qualification.',
  },
];

describe('public copy makes no false claims', () => {
  it('scans a real set of files (the scan itself must not pass vacuously)', () => {
    expect(FILES.length).toBeGreaterThan(30);
    expect(FILES.some((f) => f.file === 'features/marketing/content.ts')).toBe(true);
  });

  it.each(FORBIDDEN)('never says $pattern', ({ pattern, why }) => {
    const hits = FILES.flatMap(({ file, code }) =>
      code
        .split('\n')
        .map((line, i) => ({ line, i }))
        .filter(({ line }) => pattern.test(line))
        .map(({ line, i }) => `${file}:${i + 1}  ${line.trim().slice(0, 140)}`),
    );
    expect(hits, `${why}\n  ${hits.join('\n  ')}`).toEqual([]);
  });

  it('qualifies every mention of Guinness as anticipated and subject to their approval', () => {
    // A file that names Guinness in copy must also carry the qualifier — so a new component cannot
    // mention the record attempt without the disclaimer travelling with it.
    const unqualified = FILES.filter(
      ({ code }) =>
        /guinness/i.test(code) && !/anticipated|subject to guinness|not endorsed/i.test(code),
    ).map((f) => f.file);
    expect(
      unqualified,
      'Mentions Guinness without "anticipated" or "subject to … approval"',
    ).toEqual([]);
    expect(giveawayCallout.body).toMatch(/anticipated/i);
    expect(giveawayCallout.body).toMatch(/subject to Guinness World Records approval/i);
  });

  it('states the real pilot area, and only that', () => {
    expect(marketingConfig.coverage).toBe('Silicon Valley, CA');
    expect(marketingConfig.launchCity).toBe('Silicon Valley, CA');
  });

  it('uses icons, not emoji, in marketing source', () => {
    // Emoji render differently (or as tofu) across devices — the "icons don't show" complaint.
    // Typographic marks (★ ✓ ✕ © ↗ ▶) render in every font and are fine; the pictographic emoji
    // blocks are not. `\p{Extended_Pictographic}` is too broad — it includes ©, ↗ and ▶.
    const emoji = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    const hits = FILES.flatMap(({ file, code }) =>
      code
        .split('\n')
        .map((line, i) => ({ line, i }))
        .filter(({ line }) => emoji.test(line.replace(/[★✓✕]/g, '')))
        .map(({ line, i }) => `${file}:${i + 1}  ${line.trim().slice(0, 100)}`),
    );
    expect(hits).toEqual([]);
  });

  it('spells the brand StreetServes', () => {
    const hits = FILES.filter(({ code }) => /\bStreetServe\b(?!s)/.test(code)).map((f) => f.file);
    expect(hits).toEqual([]);
  });
});

describe('site policies', () => {
  it.each(Object.values(LEGAL_DOCUMENTS))(
    '$title shows the draft notice for as long as it is a draft',
    (doc) => {
      renderWithTheme(<LegalDocumentPage doc={doc} />);
      expect(screen.getByRole('heading', { level: 1, name: doc.title })).toBeInTheDocument();
      if (doc.status === 'draft') {
        expect(screen.getByTestId('legal-draft-notice')).toHaveTextContent(DRAFT_NOTICE);
        expect(doc.reviewedOn).toBeNull();
      } else {
        expect(screen.queryByTestId('legal-draft-notice')).toBeNull();
        expect(doc.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    },
  );

  it('gives every policy a contact address for questions and requests', () => {
    for (const doc of Object.values(LEGAL_DOCUMENTS)) {
      const text = doc.sections.flatMap((s) => s.body).join(' ');
      expect(text).toContain(marketingConfig.contactEmail);
    }
  });
});
