'use client';

/**
 * The wave-down, told by scrolling. The section pins; a 3D phone turns to a new angle at each of
 * four beats, and the things that happen on its map stand up off the glass toward the viewer.
 *
 * Pinning is plain `position: sticky` on every screen size, phones included. Beats are discrete:
 * crossing a threshold plays the next one to completion, so nothing is left half-scrubbed.
 */
import { useRef, useState } from 'react';
import styled, { css } from 'styled-components';
import { Icon } from '@/components/primitives/Icon';
import { track } from '../analytics';
import { story } from './copy';
import { clamp, useScrollRect } from './kit/hooks';
import { Note, display, Wrap } from './kit/type';
import { paint } from './palette';

const POSES = [
  'rotateX(16deg) rotateY(-26deg) rotateZ(5deg)',
  'rotateX(12deg) rotateY(24deg) rotateZ(-4deg)',
  'rotateX(24deg) rotateY(-18deg) rotateZ(4deg)',
  'rotateX(4deg) rotateY(12deg) rotateZ(-2deg)',
];

export function WaveStory() {
  const root = useRef<HTMLElement>(null);
  const [beat, setBeat] = useState(0);
  const seen = useRef(false);

  useScrollRect(root, (rect, vh) => {
    if (!seen.current && rect.top < vh * 0.8) {
      seen.current = true;
      track('section_view', { id: 'how-it-works' });
    }
    const p = clamp(-rect.top / Math.max(1, rect.height - vh));
    const next = Math.min(3, Math.floor(p * 4));
    setBeat((b) => (b === next ? b : next));
  });

  const jump = (i: number) => {
    const el = root.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / 4 });
  };

  return (
    <Track id="how-it-works" ref={root} aria-labelledby="how-title">
      <Pinned>
        <Layout>
          <Text>
            <Title id="how-title">{story.title}</Title>
            <Beats>
              {story.beats.map((b, i) => (
                <Beat key={b.title} $on={i === beat} aria-current={i === beat ? 'step' : undefined}>
                  <h3>
                    <button type="button" onClick={() => jump(i)}>
                      {b.title}
                    </button>
                  </h3>
                  <p>{b.body}</p>
                </Beat>
              ))}
            </Beats>
            <Progress aria-hidden>
              {story.beats.map((b, i) => (
                <i key={b.title} data-on={i <= beat} />
              ))}
            </Progress>
          </Text>

          <PhoneSpace aria-hidden>
            <Phone style={{ transform: POSES[beat] }}>
              {[-14, -10, -6, -2].map((z) => (
                <Shell key={z} style={{ transform: `translateZ(${z}px)` }} />
              ))}
              <Screen />
              <Layer
                z={34}
                x={26 + (beat >= 1 ? 16 : 0)}
                y={30 + (beat >= 1 ? 17 : 0)}
                on
                size={62}
              >
                <TruckPin>
                  <Icon name="truck" size={30} strokeWidth={2} />
                </TruckPin>
              </Layer>
              <Layer z={52} x={beat >= 1 ? 42 : 34} y={beat >= 1 ? 33 : 16} on={beat < 3}>
                <Tag $c={paint.white}>
                  {beat === 0 ? 'Live now' : beat === 1 ? '4 min away' : 'Parked'}
                </Tag>
              </Layer>
              <Layer z={24} x={74} y={64} on={beat >= 1} size={54}>
                <You>
                  <Icon name="hand" size={26} strokeWidth={2} />
                </You>
              </Layer>
              {['15%', '10%', '5%'].map((d, i) => (
                <Layer
                  key={d}
                  z={70 - i * 18}
                  x={24 + i * 26}
                  y={80 - (2 - i) * 1.5}
                  on={beat === 2}
                  delay={i * 90}
                >
                  <Step style={{ background: [paint.sun, paint.mint, paint.pink][i] }}>
                    <b>{d}</b>
                    <small>{['1st', '2nd', '3rd'][i]} in line</small>
                  </Step>
                </Layer>
              ))}
              <Layer z={84} x={50} y={56} on={beat === 3}>
                <Slip>
                  <div>
                    <span>2 tacos</span>
                    <span>$12.00</span>
                  </div>
                  <div>
                    <span>1st in line, 15%</span>
                    <span>−$1.80</span>
                  </div>
                  <div>
                    <span>Tip</span>
                    <span>$0.30</span>
                  </div>
                  <div>
                    <b>Paid</b>
                    <b>$10.50</b>
                  </div>
                </Slip>
              </Layer>
            </Phone>
          </PhoneSpace>
        </Layout>
        <FootNote>{story.note}</FootNote>
      </Pinned>
    </Track>
  );
}

/** One thing standing off the phone's glass. x/y are % of the screen, z is height above it. */
function Layer({
  x,
  y,
  z,
  on,
  delay = 0,
  size,
  children,
}: {
  x: number;
  y: number;
  z: number;
  on: boolean;
  delay?: number;
  size?: number;
  children: React.ReactNode;
}) {
  return (
    <Lift
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        transform: `translate(-50%,-50%) translateZ(${on ? z : 0}px) scale(${on ? 1 : 0.4})`,
        opacity: on ? 1 : 0,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </Lift>
  );
}

function Screen() {
  return (
    <Glass>
      <svg viewBox="0 0 230 460" preserveAspectRatio="xMidYMid slice" focusable="false">
        <rect width="230" height="460" fill="#E9EEF3" />
        <path
          d="M-10 60h60v90h-60zM80 20h70v110H80zM180 40h70v90h-70zM-10 180h45v90h-45zM125 175h80v80h-80zM-10 330h90v130h-90zM120 300h110v70H120zM120 400h110v80H120z"
          fill="#D5DDE6"
        />
        <path d="M60 330h30v60H60zM150 40h20v60h-20z" fill="#BFE3C8" />
        <path
          d="M65 -10V280L110 300V470M-10 155H240M-10 285H240M-10 0"
          stroke="#fff"
          strokeWidth="17"
          fill="none"
        />
        <path
          d="M65 60V150Q65 158 75 170L100 215Q125 285 172 292"
          stroke={paint.brick}
          strokeWidth="5"
          strokeDasharray="2 10"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </Glass>
  );
}

const Track = styled.section`
  position: relative;
  height: 330svh;
  background: ${({ theme }) => theme.color.surfaceBase};
  ${({ theme }) => theme.media.md} {
    height: 380svh;
  }
`;

const Pinned = styled.div`
  position: sticky;
  top: 0;
  height: 100svh;
  min-height: 560px;
  overflow: clip;
  display: grid;
  grid-template-rows: 1fr auto;
  padding: 68px 0 78px;
  ${({ theme }) => theme.media.sm} {
    padding-bottom: 24px;
  }
`;

const Layout = styled(Wrap)`
  width: 100%;
  min-height: 0;
  display: grid;
  grid-template-rows: auto 1fr;
  ${({ theme }) => theme.media.md} {
    grid-template-rows: none;
    grid-template-columns: 1.1fr 1fr;
    align-items: center;
  }
`;

const Text = styled.div`
  position: relative;
  z-index: 2;
`;

const Title = styled.h2`
  ${display}
  font-size: clamp(15px, 4vw, 22px);
  font-weight: 750;
  letter-spacing: 0;
  color: ${({ theme }) => theme.color.accentPrimaryText};
`;

const Beats = styled.ol`
  position: relative;
  padding: 0;
  margin-top: 8px;
  list-style: none;
  height: 158px;
  ${({ theme }) => theme.media.md} {
    height: auto;
    display: grid;
    gap: 10px;
    margin-top: 18px;
  }
`;

const Beat = styled.li<{ $on: boolean }>`
  position: absolute;
  inset: 0;
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transform: translateY(${({ $on }) => ($on ? 0 : 14)}px);
  pointer-events: ${({ $on }) => ($on ? 'auto' : 'none')};
  transition:
    opacity 300ms,
    transform 420ms cubic-bezier(0.2, 0, 0, 1);
  h3 {
    ${display}
    font-size: clamp(34px, 10vw, 64px);
    transition: color 300ms;
  }
  button {
    border: 0;
    padding: 0;
    background: none;
    text-align: left;
    letter-spacing: inherit;
    cursor: pointer;
  }
  p {
    margin-top: 10px;
    max-width: 40ch;
    font-size: 16px;
    line-height: 1.45;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  ${({ theme }) => theme.media.md} {
    position: static;
    opacity: 1;
    transform: none;
    pointer-events: auto;
    h3 {
      color: ${({ theme, $on }) => ($on ? theme.color.textPrimary : theme.color.textTertiary)};
    }
    p {
      display: grid;
      font-size: 18px;
      opacity: ${({ $on }) => ($on ? 1 : 0)};
      max-height: ${({ $on }) => ($on ? 80 : 0)}px;
      margin-top: ${({ $on }) => ($on ? 10 : 0)}px;
      overflow: hidden;
      transition: all 420ms cubic-bezier(0.2, 0, 0, 1);
    }
  }
`;

const Progress = styled.div`
  display: flex;
  gap: 6px;
  i {
    flex: 1;
    max-width: 56px;
    height: 5px;
    border-radius: 9px;
    background: ${({ theme }) => theme.color.line2};
    transition: background 300ms;
    &[data-on='true'] {
      background: ${({ theme }) => theme.color.accentPrimaryText};
    }
  }
  ${({ theme }) => theme.media.md} {
    display: none;
  }
`;

const PhoneSpace = styled.div`
  position: relative;
  min-height: 0;
  perspective: 1000px;
  display: grid;
  place-items: center;
  container-type: size;
  ${({ theme }) => theme.media.md} {
    height: 100%;
  }
`;

const Phone = styled.div`
  --ph: min(94cqh, 600px);
  position: relative;
  height: var(--ph);
  width: calc(var(--ph) * 0.5);
  transform-style: preserve-3d;
  transition: transform 900ms cubic-bezier(0.2, 0.9, 0.2, 1);
`;

const Shell = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 34px;
  background: #2b2e38;
  &:nth-child(4) {
    background: ${paint.ink};
    box-shadow: 0 0 0 1px #4a4e5a inset;
  }
`;

const Glass = styled.div`
  position: absolute;
  inset: 8px;
  border-radius: 27px;
  overflow: hidden;
  svg {
    width: 100%;
    height: 100%;
  }
`;

const Lift = styled.div`
  position: absolute;
  transition:
    transform 620ms cubic-bezier(0.2, 1.3, 0.4, 1),
    left 900ms cubic-bezier(0.3, 0, 0.2, 1),
    top 900ms cubic-bezier(0.3, 0, 0.2, 1),
    opacity 240ms;
`;

const bubble = css`
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  border-radius: 50%;
  box-shadow: 0 16px 18px -6px rgba(20, 21, 26, 0.4);
`;

const TruckPin = styled.div`
  ${bubble}
  background: ${paint.flame};
  color: ${paint.ink};
  border: 4px solid ${paint.white};
`;

const You = styled.div`
  ${bubble}
  background: ${paint.blue};
  color: ${paint.white};
  border: 4px solid ${paint.white};
`;

const Tag = styled.span<{ $c: string }>`
  display: block;
  padding: 7px 13px;
  border-radius: 99px;
  font-size: 14px;
  font-weight: 750;
  white-space: nowrap;
  background: ${({ $c }) => $c};
  color: ${paint.ink};
  box-shadow: 0 12px 16px -6px rgba(20, 21, 26, 0.35);
`;

const Step = styled.div`
  display: grid;
  padding: 10px 11px;
  border-radius: 14px;
  color: ${paint.ink};
  text-align: center;
  white-space: nowrap;
  box-shadow: 0 16px 18px -8px rgba(20, 21, 26, 0.45);
  b {
    ${display}
    font-size: 25px;
  }
  small {
    margin-top: 4px;
    font-size: 12px;
    font-weight: 650;
  }
`;

const Slip = styled.div`
  width: 224px;
  padding: 16px 16px 20px;
  display: grid;
  gap: 7px;
  background: ${paint.white};
  color: ${paint.ink};
  font-size: 14px;
  box-shadow: 0 30px 34px -14px rgba(20, 21, 26, 0.5);
  clip-path: polygon(
    0 0,
    100% 0,
    100% calc(100% - 8px),
    95% 100%,
    90% calc(100% - 8px),
    85% 100%,
    80% calc(100% - 8px),
    75% 100%,
    70% calc(100% - 8px),
    65% 100%,
    60% calc(100% - 8px),
    55% 100%,
    50% calc(100% - 8px),
    45% 100%,
    40% calc(100% - 8px),
    35% 100%,
    30% calc(100% - 8px),
    25% 100%,
    20% calc(100% - 8px),
    15% 100%,
    10% calc(100% - 8px),
    5% 100%,
    0 calc(100% - 8px)
  );
  div {
    display: flex;
    justify-content: space-between;
    font-variant-numeric: tabular-nums;
  }
  div:last-child {
    margin-top: 3px;
    padding-top: 9px;
    border-top: 2px dashed #b9bcc6;
    font-size: 18px;
  }
`;

const FootNote = styled(Note)`
  padding: 6px 20px 0;
  max-width: none;
  text-align: center;
  font-size: 12px;
  color: ${({ theme }) => theme.color.textTertiary};
`;
