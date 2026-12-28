'use client';

/**
 * Phase 9 (§15) — a city + category landing page, e.g. "Coffee carts in Sunnyvale".
 *
 * Every entry is a real, listable business the API returned; the page exists only when there are
 * enough of them (backend `SEO_RULES.localPageMinListings`). It states where businesses say they
 * usually trade — the owner's home city — and never claims who is open or nearby right now; the
 * live map is linked for that.
 */
import Image from 'next/image';
import Link from 'next/link';
import styled from 'styled-components';
import type { LocalPageData } from './localPage';

export function LocalListingPage({ data }: { data: LocalPageData }) {
  return (
    <Page>
      <Breadcrumbs aria-label="Breadcrumb">
        <Link href="/">StreetServes</Link> <span aria-hidden>›</span> <span>{data.cityName}</span>{' '}
        <span aria-hidden>›</span> <span aria-current="page">{data.categoryName}</span>
      </Breadcrumbs>
      <Header>
        <H1>
          {data.categoryName} in {data.cityName}, CA
        </H1>
        <Lede>
          {data.businesses.length} {data.categoryName.toLowerCase()} on StreetServes list {data.cityName} as
          their home city. Mobile businesses move around, so check the live map to see who is out
          right now.
        </Lede>
        <MapLink href="/map">Open the live map</MapLink>
      </Header>
      <List>
        {data.businesses.map((b) => (
          <li key={b.id}>
            <Card href={`/business/${b.id}`}>
              {b.logoUrl ? (
                <Logo src={b.logoUrl} alt="" width={56} height={56} />
              ) : (
                <LogoFallback aria-hidden>{b.name.slice(0, 1)}</LogoFallback>
              )}
              <div>
                <Name>{b.name}</Name>
                <Desc>{b.description}</Desc>
              </div>
            </Card>
          </li>
        ))}
      </List>
    </Page>
  );
}

const Page = styled.article`
  display: grid;
  gap: ${({ theme }) => theme.space[5]}px;
  max-width: 880px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[6]}px ${({ theme }) => theme.space[5]}px
    ${({ theme }) => theme.space[7]}px;
`;
const Breadcrumbs = styled.nav`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textTertiary};
  a {
    color: inherit;
  }
`;
const Header = styled.header`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  justify-items: start;
`;
const H1 = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: clamp(26px, 5vw, 36px);
  font-weight: 800;
  letter-spacing: -0.02em;
`;
const Lede = styled.p`
  font-size: 16px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const MapLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.accentPrimary};
  color: ${({ theme }) => theme.color.accentPrimaryText};
  font-weight: 700;
  text-decoration: none;
`;
const List = styled.ul`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  list-style: none;
  padding: 0;
  margin: 0;
  @media (min-width: 720px) {
    grid-template-columns: 1fr 1fr;
  }
`;
const Card = styled(Link)`
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: ${({ theme }) => theme.space[3]}px;
  align-items: start;
  height: 100%;
  padding: ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.surfaceRaised};
  color: inherit;
  text-decoration: none;
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.accentPrimary};
    outline-offset: 2px;
  }
`;
const Logo = styled(Image)`
  border-radius: 12px;
  object-fit: cover;
`;
const LogoFallback = styled.span`
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: ${({ theme }) => theme.color.surfaceRaised2};
  font-weight: 800;
  font-size: 22px;
`;
const Name = styled.h2`
  font-size: 16px;
  font-weight: 700;
`;
const Desc = styled.p`
  margin-top: 4px;
  font-size: 14px;
  line-height: 1.5;
  color: ${({ theme }) => theme.color.textSecondary};
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;
