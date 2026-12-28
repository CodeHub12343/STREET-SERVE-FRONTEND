'use client';

/**
 * Renders one site policy (Terms or Privacy) from `legalContent.ts`.
 *
 * While a document's status is 'draft', a banner at the top says so in words — not a watermark or
 * a muted footnote. A reader deciding whether to trust the platform with their money or data is
 * entitled to know the text has not been reviewed yet.
 */
import styled from 'styled-components';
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
  return (
    <Page>
      <Header>
        <H1>{doc.title}</H1>
        <Meta>
          Last updated {formatDate(doc.updatedOn)}
          {doc.reviewedOn ? ` · Reviewed by counsel ${formatDate(doc.reviewedOn)}` : ''}
        </Meta>
        {doc.status === 'draft' && (
          <DraftBanner role="note" data-testid="legal-draft-notice">
            {DRAFT_NOTICE}
          </DraftBanner>
        )}
        <Lede>{doc.summary}</Lede>
      </Header>

      {doc.sections.map((section) => {
        const id = `${doc.slug}-${slugify(section.heading)}`;
        return (
          <Section key={section.heading} aria-labelledby={id}>
            <H2 id={id}>{section.heading}</H2>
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
        );
      })}

      <Version>Version {doc.version}</Version>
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
  gap: ${({ theme }) => theme.space[5]}px;
  max-width: 720px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[6]}px ${({ theme }) => theme.space[5]}px
    ${({ theme }) => theme.space[7]}px;
`;

const Header = styled.header`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
`;

const H1 = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.02em;
`;

const Meta = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textTertiary};
`;

const DraftBanner = styled.p`
  padding: 12px 14px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px solid ${({ theme }) => theme.color.statusWarning};
  background: ${({ theme }) => theme.color.surfaceRaised2};
  font-size: 14px;
  line-height: 1.55;
  color: ${({ theme }) => theme.color.textPrimary};
`;

const Lede = styled.p`
  font-size: 16px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Section = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const H2 = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: 19px;
  font-weight: 750;
  letter-spacing: -0.01em;
`;

const P = styled.p`
  font-size: 15px;
  line-height: 1.65;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const List = styled.ul`
  display: grid;
  gap: 6px;
  margin: 0;
  padding-left: 20px;
  font-size: 15px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Version = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.color.textTertiary};
`;
