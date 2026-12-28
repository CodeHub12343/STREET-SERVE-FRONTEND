'use client';

/**
 * Marketing nav (IA §3.1) — sticky; transparent over the hero, gains the glass surface after
 * 24px of scroll. Center anchors (≥1024px) with active-section highlight via IntersectionObserver;
 * mobile collapses to wordmark + primary CTA + hamburger opening a full-snap Sheet menu.
 *
 * Dropdown support: a nav entry with `children` is a parent that reveals its children on hover
 * (desktop) or on tap (both). Parent never navigates on its own — the Sponsorship program split
 * (platform vs. Great Ice Cream Giveaway) is modelled as one of these.
 */
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Icon as Glyph } from '@/components/primitives/Icon';
import styled, { css } from 'styled-components';
import { ChevronDown } from 'lucide-react';
import { Sheet } from '@/components/primitives/Sheet';
import { ThemeToggle } from '@/components/primitives/ThemeToggle';
import { useAuthCompat } from '@/lib/auth/useAuthCompat';


import { ConversionCta } from './ConversionCta';
import { cta, navLinks, sectionAnchors, type NavChild, type NavLink } from '../content';
import { marketingConfig } from '../marketing.config';
import { glass } from '../mk';

/**
 * The signed-in sponsor's own campaign dashboard. Added at runtime to the Sponsorships dropdown
 * only when the viewer is authenticated — a signed-out visitor has no campaign to see, and
 * exposing the link would land them on an auth bounce for no reason.
 */
const SIGNED_IN_SPONSOR_CHILDREN: readonly NavChild[] = [
  {
    href: '/sponsor/campaign',
    label: 'Your campaign',
    description: 'Your deliverables, reach, and reports.',
  },
];

export function MarketingNav() {

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  /** Which dropdown parent (by label) is currently open on desktop. One at a time. */
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { isSignedIn } = useAuthCompat();

  /**
   * Nav links with the signed-in-only children merged in. Non-mutating — a new array per render
   * is cheap at this size and avoids the dropdown definition in content.ts being conditional.
   */
  const resolvedLinks: readonly NavLink[] = navLinks.map((link) => {
    if ('children' in link && link.label === 'Sponsorships' && isSignedIn) {
      return { ...link, children: [...link.children, ...SIGNED_IN_SPONSOR_CHILDREN] };
    }
    return link;
  });

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Mobile hide/reveal (animation spec §6): hide scrolling down past the hero, show on any
      // scroll-up. Desktop ignores `hidden` via CSS.
      if (y > 480 && y > lastY + 4) setHidden(true);
      else if (y < lastY - 4 || y <= 480) setHidden(false);
      lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Only same-page anchors can be scroll-spied; `/map` and `/sponsor` navigate away, and asking
  // the observer for an element called `map` would silently watch nothing.
  const sectionIds = sectionAnchors;

  // Active-anchor highlight: the topmost section crossing the upper half of the viewport wins.
  useEffect(() => {
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sectionIds]);

  return (
    <>
      <Bar $scrolled={scrolled} $hidden={hidden}>
        <Inner>
          <Wordmark href="#hero" aria-label="StreetServes — back to top">
            <LogoImg
              src={marketingConfig.logoSrc}
              alt=""
              width={36}
              height={36}
              priority
            />
            <span>StreetServes</span>
          </Wordmark>

          <Anchors aria-label="Page sections">
            {resolvedLinks.map((l) => {
              if ('children' in l) {
                const isOpen = openGroup === l.label;
                return (
                  <Group
                    key={l.label}
                    onMouseEnter={() => {
                      if (closeTimer.current) clearTimeout(closeTimer.current);
                      setOpenGroup(l.label);
                    }}
                    onMouseLeave={() => {
                      /**
                       * A short grace window on mouseleave: without it the panel disappears the
                       * moment the pointer crosses the gap between trigger and panel, and the
                       * link under the pointer is never clickable.
                       */
                      closeTimer.current = setTimeout(() => setOpenGroup(null), 120);
                    }}
                  >
                    <GroupTrigger
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={isOpen}
                      $active={isOpen}
                      onClick={() => setOpenGroup(isOpen ? null : l.label)}
                    >
                      {l.label}
                      <ChevronDown size={14} aria-hidden />
                    </GroupTrigger>
                    {isOpen ? (
                      <GroupPanel role="menu" aria-label={l.label}>
                        {l.children.map((c) => (
                          <GroupItem
                            key={c.href}
                            href={c.href}
                            role="menuitem"
                            onClick={() => setOpenGroup(null)}
                          >
                            <GroupItemLabel>{c.label}</GroupItemLabel>
                            {c.description ? (
                              <GroupItemDesc>{c.description}</GroupItemDesc>
                            ) : null}
                          </GroupItem>
                        ))}
                      </GroupPanel>
                    ) : null}
                  </Group>
                );
              }
              return l.href.startsWith('#') ? (
                <AnchorLink key={l.href} href={l.href} $active={active === l.href.slice(1)}>
                  {l.label}
                </AnchorLink>
              ) : (
                // A route, not a scroll target — routed through next/link so it prefetches and
                // does not full-page reload out of the marketing shell.
                <RouteLink key={l.href} href={l.href} $active={false}>
                  {l.label}
                </RouteLink>
              );
            })}
          </Anchors>

          <Actions>
            <ThemeToggle />
            <SignIn href={marketingConfig.signInHref}>Sign in</SignIn>
            <ConversionCta source="nav" $variant="primary" $size="compact">
              {cta.compact}
            </ConversionCta>
            <MenuButton
              type="button"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Glyph name="menu" size={22} />
            </MenuButton>
          </Actions>
        </Inner>
      </Bar>

      <Sheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        initialSnap="full"
        ariaLabel="Menu"
      >
        <MenuList>
          {resolvedLinks.map((l) => {
            if ('children' in l) {
              /**
               * On mobile a dropdown becomes a header + indented children — a sheet is one scroll,
               * so collapsing the children behind a tap would hide what is already visible without
               * a tap.
               */
              return (
                <MenuGroup key={l.label}>
                  <MenuGroupHeading>{l.label}</MenuGroupHeading>
                  {l.children.map((c) => (
                    <MenuRouteLink
                      key={c.href}
                      href={c.href}
                      onClick={() => setMenuOpen(false)}
                    >
                      {c.label}
                    </MenuRouteLink>
                  ))}
                </MenuGroup>
              );
            }
            return l.href.startsWith('#') ? (
              <MenuLink key={l.href} href={l.href} onClick={() => setMenuOpen(false)}>
                {l.label}
              </MenuLink>
            ) : (
              <MenuRouteLink key={l.href} href={l.href} onClick={() => setMenuOpen(false)}>
                {l.label}
              </MenuRouteLink>
            );
          })}
          <MenuRouteLink href={marketingConfig.signInHref} onClick={() => setMenuOpen(false)}>
            Sign in
          </MenuRouteLink>
          <MenuCta>
            <ConversionCta
              source="nav-menu"
              $variant="primary"
              $fullWidth
              onClickCapture={() => setMenuOpen(false)}
            >
              {cta.primary}
            </ConversionCta>
          </MenuCta>
        </MenuList>
      </Sheet>
    </>
  );
}

const Bar = styled.div<{ $scrolled: boolean; $hidden: boolean }>`
  position: sticky;
  top: 0;
  z-index: 50;
  transition:
    background ${({ theme }) => theme.motion.standard}ms,
    border-color ${({ theme }) => theme.motion.standard}ms,
    transform 250ms ${({ theme }) => theme.motion.easeOut};
  border-bottom: 1px solid transparent;
  transform: translateY(${({ $hidden }) => ($hidden ? '-100%' : '0')});
  ${({ theme }) => theme.media.md} {
    transform: none;
  }
  ${({ $scrolled, theme }) =>
    $scrolled &&
    css`
      ${glass(theme)}
      border-bottom-color: ${theme.color.line};
    `}
`;

const Inner = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  height: 56px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[4]}px;
  ${({ theme }) => theme.media.md} {
    height: 64px;
    /* The anchor row went from four entries to six and md is only 1024px wide, so the shell's own
       gutters and gap are what give it room. Both relax again at lg where there is space. */
    padding: 0 20px;
    gap: ${({ theme }) => theme.space[2]}px;
  }
  ${({ theme }) => theme.media.lg} {
    padding: 0 32px;
    gap: ${({ theme }) => theme.space[4]}px;
  }
`;

const Wordmark = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-weight: 800;
  font-size: 17px;
  letter-spacing: -0.02em;
  /* At 390px the name ran under the theme toggle. */
  @media (max-width: 413px) {
    gap: 7px;
    font-size: 15px;
  }
`;

const LogoImg = styled(Image)`
  border-radius: 50%;
  object-fit: cover;
`;

const Anchors = styled.nav`
  display: none;
  ${({ theme }) => theme.media.md} {
    display: flex;
    align-items: center;
    /* Six entries, not four. They must not push the CTA off the bar at 768px, so the row tightens
       up at md and only gets its full spacing back when there is room for it. */
    gap: 2px;
    min-width: 0;
  }
  ${({ theme }) => theme.media.lg} {
    gap: ${({ theme }) => theme.space[2]}px;
  }
`;

const anchorLinkStyles = css<{ $active: boolean }>`
  padding: 8px 8px;
  white-space: nowrap;
  font-size: 13px;
  ${({ theme }) => theme.media.lg} {
    padding: 8px 14px;
    font-size: 14px;
  }
  border-radius: ${({ theme }) => theme.radius.pill}px;
  font-weight: 650;
  color: ${({ theme, $active }) => ($active ? theme.color.textPrimary : theme.color.textSecondary)};
  background: ${({ theme, $active }) => ($active ? theme.color.surfaceRaised2 : 'transparent')};
  transition:
    color ${({ theme }) => theme.motion.micro}ms,
    background ${({ theme }) => theme.motion.micro}ms;
  &:hover {
    color: ${({ theme }) => theme.color.textPrimary};
  }
`;

const AnchorLink = styled.a<{ $active: boolean }>`
  ${anchorLinkStyles}
`;

/** Same chrome as an anchor, but it routes. Visually identical so the bar reads as one row. */
const RouteLink = styled(Link)<{ $active: boolean }>`
  ${anchorLinkStyles}
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  /* The theme toggle is a fourth control in this row; on a 360px phone the default gaps pushed
     the row 5px past the screen edge (caught by e2e/layout.spec.ts). */
  @media (max-width: 413px) {
    gap: ${({ theme }) => theme.space[2]}px;
  }
`;

const SignIn = styled(Link)`
  display: none;
  font-size: 14px;
  font-weight: 650;
  color: ${({ theme }) => theme.color.textSecondary};
  &:hover {
    color: ${({ theme }) => theme.color.textPrimary};
  }
  ${({ theme }) => theme.media.sm} {
    display: inline;
  }
`;

const MenuButton = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.color.textPrimary};
  font-size: 20px;
  cursor: pointer;
  border-radius: ${({ theme }) => theme.radius.control}px;
  ${({ theme }) => theme.media.md} {
    display: none;
  }
`;

const MenuList = styled.nav`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[4]}px;
`;

const MenuLink = styled.a`
  padding: 14px 12px;
  font-size: 18px;
  font-weight: 700;
  border-radius: ${({ theme }) => theme.radius.control}px;
  &:hover {
    background: ${({ theme }) => theme.color.surfaceRaised2};
  }
`;

/** The routed twin of MenuLink, for nav entries that leave the page. */
const MenuRouteLink = styled(Link)`
  padding: 14px 12px;
  font-size: 18px;
  font-weight: 700;
  border-radius: ${({ theme }) => theme.radius.control}px;
  &:hover {
    background: ${({ theme }) => theme.color.surfaceRaised2};
  }
`;

const MenuCta = styled.div`
  margin-top: ${({ theme }) => theme.space[3]}px;
`;

const Group = styled.div`
  position: relative;
  display: inline-block;
`;

const GroupTrigger = styled.button<{ $active: boolean }>`
  ${anchorLinkStyles}
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  cursor: pointer;
  background: ${({ theme, $active }) => ($active ? theme.color.surfaceRaised2 : 'transparent')};
`;

const GroupPanel = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  min-width: 280px;
  display: grid;
  gap: 2px;
  padding: 6px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  box-shadow: 0 10px 32px -16px rgba(0, 0, 0, 0.28);
  z-index: 60;
`;

const GroupItem = styled(Link)`
  display: grid;
  gap: 2px;
  padding: 10px 12px;
  border-radius: ${({ theme }) => theme.radius.control}px;
  &:hover {
    background: ${({ theme }) => theme.color.surfaceRaised2};
  }
`;

const GroupItemLabel = styled.span`
  font-size: 14px;
  font-weight: 700;
  color: ${({ theme }) => theme.color.textPrimary};
`;

const GroupItemDesc = styled.span`
  font-size: 12px;
  line-height: 1.4;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const MenuGroup = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const MenuGroupHeading = styled.p`
  padding: 10px 12px 2px;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: ${({ theme }) => theme.color.textTertiary};
`;
