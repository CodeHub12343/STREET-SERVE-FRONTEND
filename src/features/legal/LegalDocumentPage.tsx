'use client';

/**
 * Renders one site policy (Terms or Privacy) from `legalContent.ts`.
 *
 * While a document's status is 'draft', a banner at the top says so in words — not a watermark or
 * a muted footnote. A reader deciding whether to trust the platform with their money or data is
 * entitled to know the text has not been reviewed yet.
 */
import { useRef } from 'react';
import styled from 'styled-components';
import { ChevronDown } from 'lucide-react';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { DRAFT_NOTICE, type LegalDocument } from './legalContent';

function formatDate(iso: string) {
  // Parsed as a calendar date, not a timestamp, so it never shifts a day in western time zones.
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function LegalDocumentPage({ doc }: { doc: LegalDocument }) {
  const article = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useScrollRect(article, (rect, vh) => {
    const read = clamp(-rect.top / Math.max(1, rect.height - vh));
    if (bar.current) bar.current.style.transform = `scaleX(${read})`;
  });
  const sections = doc.sections.map((section) => {
    // Headings are written "3. Orders and payments"; the number is set apart as a numeral.
    const m = /^(\d+)\.\s+(.*)$/.exec(section.heading);
    return {
      ...section,
      id: `${doc.slug}-${slugify(section.heading)}`,
      number: m?.[1] ?? null,
      title: m?.[2] ?? section.heading,
    };
  });

  return (
    <Page ref={article}>
      <Progress ref={bar} aria-hidden />
      <Header>
        <H1>{doc.title}</H1>
        <Meta>
          Last updated {formatDate(doc.updatedOn)}. Version {doc.version}
        </Meta>
        {doc.status === 'draft' && (
          <DraftBanner role="note" data-testid="legal-draft-notice">
            {DRAFT_NOTICE}
          </DraftBanner>
        )}
        <Lede>{doc.summary}</Lede>
      </Header>

      <Menu ref={menu}>
        <summary>
          On this page <ChevronDown size={22} aria-hidden />
        </summary>
        <nav aria-label="On this page">
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={() => {
                    if (menu.current) menu.current.open = false;
                  }}
                >
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </Menu>

      {sections.map((section) => (
        <Section key={section.id} aria-labelledby={section.id}>
          <H2 id={section.id}>
            {section.number ? <b>{section.number}</b> : null} {section.title}
          </H2>
          {blocks(section.body).map((block, i) =>
            typeof block === 'string' ? (
              <P key={i}>{block}</P>
            ) : (
              <List key={i}>
                {block.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </List>
            ),
          )}
        </Section>
      ))}
    </Page>
  );
}

/** Body lines in source order, with each run of "• " lines grouped into one list. */
function blocks(body: string[]): (string | string[])[] {
  const out: (string | string[])[] = [];
  for (const line of body) {
    if (line.startsWith('• ')) {
      const last = out[out.length - 1];
      if (Array.isArray(last)) last.push(line.slice(2));
      else out.push([line.slice(2)]);
    } else {
      out.push(line);
    }
  }
  return out;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const Page = styled.article`
  display: grid;
  gap: 40px;
  max-width: 760px;
  margin: 0 auto;
  padding: 36px 20px 72px;
`;

const Progress = styled.div`
  position: fixed;
  inset: 0 0 auto;
  z-index: 60;
  height: 4px;
  background: ${paint.brick};
  transform: scaleX(0);
  transform-origin: 0 0;
`;

const Header = styled.header`
  display: grid;
  gap: 16px;
`;

const H1 = styled.h1`
  ${display}
  font-size: clamp(48px, 14vw, 88px);
  line-height: 0.95;
`;

const Meta = styled.p`
  font-size: 15px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const DraftBanner = styled.p`
  padding: 18px;
  border-radius: 20px;
  background: ${paint.sun};
  color: ${paint.ink};
  font-size: 16px;
  line-height: 1.5;
  font-weight: 600;
`;

const Lede = styled.p`
  font-size: 19px;
  line-height: 1.5;
  text-wrap: pretty;
`;

const Menu = styled.details`
  border-radius: 20px;
  background: ${paint.navy};
  color: ${paint.white};
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 60px;
    padding: 0 20px;
    font-size: 18px;
    font-weight: 750;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  svg {
    transition: transform 200ms;
  }
  &[open] svg {
    transform: rotate(180deg);
  }
  ol {
    margin: 0;
    padding: 0 20px 14px;
    list-style: none;
  }
  a {
    display: flex;
    align-items: center;
    min-height: 48px;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
    font-size: 16px;
    color: inherit;
  }
`;

const Section = styled.section`
  display: grid;
  gap: 14px;
`;

const H2 = styled.h2`
  ${display}
  scroll-margin-top: 84px;
  font-size: clamp(27px, 7.4vw, 38px);
  line-height: 1.08;
  text-wrap: balance;
  b {
    display: block;
    margin-bottom: 4px;
    font-size: 1.7em;
    line-height: 1;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const P = styled.p`
  font-size: 17px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const List = styled.ul`
  display: grid;
  gap: 8px;
  margin: 0;
  padding-left: 20px;
  font-size: 17px;
  line-height: 1.55;
  color: ${({ theme }) => theme.color.textSecondary};
`;
