'use client';

/**
 * "Which one are you?" — four roles on the four sides of a cube. Picking a role turns the cube to it
 *. WAI-ARIA tabs: roving tabindex, arrow keys, Home/End. `?role=` still
 * preselects a side for targeted campaigns.
 */
import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import styled from 'styled-components';
import { track } from '../analytics';
import { ConversionCta } from '../components/ConversionCta';
import { benefits, type BenefitRole } from '../content';
import type { PreregRole } from '../prereg/api';
import { Block, display, H2, Wrap } from './kit/type';
import { paint } from './palette';

const roles = benefits.roles;
const PARAM: Record<string, BenefitRole> = {
  customer: 'customers',
  vendor: 'vendors',
  seller: 'sellers',
  hub: 'businesses',
};

export function RoleCube() {
  /** Quarter turns, unbounded, so the cube always takes the short way round. */
  const [turn, setTurn] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = ((turn % 4) + 4) % 4;

  const select = (i: number) => {
    const diff = ((i - active + 6) % 4) - 2;
    setTurn(turn + (diff === -2 ? 2 : diff));
    const role = roles[i];
    if (role) track('role_tab_switch', { role: role.key });
  };

  useEffect(() => {
    const role = new URLSearchParams(window.location.search).get('role');
    const i = role ? roles.findIndex((r) => r.key === PARAM[role]) : -1;
    if (i > 0) setTurn(i);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    };
    let next: number | null = null;
    if (e.key in step) next = (active + step[e.key]! + 4) % 4;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 3;
    if (next === null) return;
    e.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  };

  return (
    <Section id="benefits" aria-labelledby="benefits-title">
      <Layout>
        <div>
          <H2 id="benefits-title">{benefits.title}</H2>
          <Tabs role="tablist" aria-label="Choose your role" onKeyDown={onKeyDown}>
            {roles.map((r, i) => (
              <Tab
                key={r.key}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`role-tab-${r.key}`}
                aria-selected={i === active}
                aria-controls={`role-panel-${r.key}`}
                tabIndex={i === active ? 0 : -1}
                onClick={() => select(i)}
              >
                {r.tab}
              </Tab>
            ))}
          </Tabs>
        </div>

        <Room>
          <Cube style={{ transform: `translateZ(calc(var(--w) / -2)) rotateY(${turn * -90}deg)` }}>
            {roles.map((r, i) => (
              <Side
                key={r.key}
                role="tabpanel"
                id={`role-panel-${r.key}`}
                aria-labelledby={`role-tab-${r.key}`}
                aria-hidden={i !== active}
                data-on={i === active}
                style={{ transform: `rotateY(${i * 90}deg) translateZ(calc(var(--w) / 2))` }}
              >
                <h3>{r.heading}</h3>
                <ul>
                  {r.items.map((item) => (
                    <li key={item.title}>
                      <Check size={18} strokeWidth={2.4} aria-hidden />
                      <div>
                        <b>{item.title}</b>
                        <span>{item.body}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <ConversionCta
                  source="benefits"
                  role={r.cta.role as PreregRole}
                  $variant="primary"
                  tabIndex={i === active ? 0 : -1}
                >
                  {r.cta.label}
                </ConversionCta>
              </Side>
            ))}
          </Cube>
        </Room>
      </Layout>
    </Section>
  );
}

const Section = styled(Block)`
  overflow-x: clip;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;

const Layout = styled(Wrap)`
  display: grid;
  gap: 28px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: 72px;
  }
`;

const Tabs = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 20px;
  margin-top: 20px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1fr;
    margin-top: 36px;
  }
`;

const Tab = styled.button`
  ${display}
  position: relative;
  min-height: 52px;
  padding: 0;
  border: 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.line2};
  background: none;
  cursor: pointer;
  text-align: left;
  font-size: 18px;
  letter-spacing: -0.02em;
  color: ${({ theme }) => theme.color.textTertiary};
  transition: color 200ms;
  &::after {
    content: '';
    position: absolute;
    inset: auto 0 -1px;
    height: 3px;
    background: ${({ theme }) => theme.color.accentPrimaryText};
    transform: scaleX(0);
    transform-origin: 0 0;
    transition: transform 500ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  &[aria-selected='true'] {
    color: ${({ theme }) => theme.color.textPrimary};
    &::after {
      transform: scaleX(1);
    }
  }
  ${({ theme }) => theme.media.md} {
    min-height: 74px;
    font-size: 32px;
  }
`;

const Room = styled.div`
  --w: min(100vw - 40px, 480px);
  width: var(--w);
  height: 470px;
  margin: 0 auto;
  perspective: 1300px;
`;

const Cube = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 1000ms cubic-bezier(0.5, 0, 0.15, 1);
`;

const Side = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
  padding: 30px 26px 28px;
  border-radius: 8px;
  color: ${paint.white};
  background: linear-gradient(155deg, ${paint.navyRaised}, ${paint.navy});
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
  backface-visibility: hidden;
  /* Hidden sides leave the tab order and the accessibility tree once they have turned away. */
  visibility: hidden;
  transition: visibility 0s 1000ms;
  &[data-on='true'] {
    visibility: visible;
    transition-delay: 0s;
  }
  h3 {
    ${display}
    font-size: clamp(27px, 7.4vw, 36px);
    text-wrap: balance;
  }
  ul {
    display: grid;
    gap: 16px;
    padding: 0;
    margin: 0;
    list-style: none;
  }
  li {
    display: flex;
    gap: 12px;
    font-size: 15px;
    line-height: 1.45;
    color: ${paint.mist};
  }
  li svg {
    flex: none;
    margin-top: 2px;
    color: ${paint.ember};
  }
  b {
    display: block;
    font-size: 16px;
    font-weight: 650;
    color: ${paint.white};
  }
  a,
  button {
    margin-top: auto;
    height: 48px;
    border-radius: 99px;
  }
`;
