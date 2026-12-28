/**
 * Product screens for the landing page: fragments of the real interface, built in layers so each
 * one has depth when its card tilts. Every business, person and amount in them is made up, and the
 * section that shows them says so.
 */
import type { CSSProperties, ReactNode } from 'react';
import { Check, QrCode, Send } from 'lucide-react';
import styled from 'styled-components';
import { Icon, type IconName } from '@/components/primitives/Icon';
import { paint } from './palette';

export type ScreenKey =
  | 'wave'
  | 'share'
  | 'consignment'
  | 'franchise'
  | 'postcard'
  | 'line'
  | 'assistant'
  | 'gift'
  | 'paid'
  | 'pass'
  | 'consent';

/**
 * One sheet of interface at a height above the card. `turn` leans it in its own plane; `flips`
 * turns it over as the scene opens; `steps` stands its rows at different heights.
 */
function Sheet({
  z = 0,
  turn = 0,
  flips,
  steps,
  style,
  children,
}: {
  z?: number;
  turn?: number;
  flips?: boolean;
  steps?: boolean;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <Panel
      data-flips={flips || undefined}
      data-steps={steps || undefined}
      style={{ '--z': `${z}px`, '--turn': `${turn}deg`, ...style } as CSSProperties}
    >
      {children}
    </Panel>
  );
}

function Row({
  glyph,
  title,
  meta,
  end,
  tone,
}: {
  glyph?: IconName;
  title: string;
  meta?: string;
  end?: ReactNode;
  tone?: 'live' | 'off';
}) {
  return (
    <Line>
      {glyph ? (
        <i>
          <Icon name={glyph} size={17} />
        </i>
      ) : null}
      {tone ? <Dot data-tone={tone} /> : null}
      <div>
        <b>{title}</b>
        {meta ? <span>{meta}</span> : null}
      </div>
      {end ? <em>{end}</em> : null}
    </Line>
  );
}

const SCREENS: Record<ScreenKey, () => ReactNode> = {
  share: () => (
    <>
      <Sheet>
        <Row glyph="coffee" title="Corner Coffee Cart" meta="Pop-up until 2 pm" />
        <Stages>
          {['Clicked', 'Joined', 'Approved'].map((s) => (
            <span key={s}>
              <Check size={12} strokeWidth={3} /> {s}
            </span>
          ))}
        </Stages>
      </Sheet>
      <Sheet z={56} style={{ right: '-9%', bottom: '-70%', width: 'auto' }}>
        <Row title="$4.00 reward" meta="Paid to you" end={<Good>Approved</Good>} />
      </Sheet>
      <Sheet
        z={36}
        style={{ left: '-7%', top: '-38%', width: 'auto', background: paint.blue, color: '#fff' }}
      >
        <Row title="#ad Coffee’s here" end={<Send size={15} />} />
      </Sheet>
    </>
  ),
  wave: () => (
    <>
      <Sheet style={{ padding: 0, overflow: 'hidden' }}>
        <MiniMap />
      </Sheet>
      <Sheet z={54} style={{ left: '7%', right: '-6%', bottom: '-46%', width: 'auto' }}>
        <Row glyph="hand" title="New wave-down" meta="0.3 mi, on your route" />
        <Buttons>
          <span>Decline</span>
          <span data-main>Accept</span>
        </Buttons>
      </Sheet>
    </>
  ),
  consignment: () => (
    <>
      <Sheet>
        <Row glyph="package-open" title="Cold brew" meta="12 cans, due today" end="$0.00" />
        <Row glyph="package-open" title="Bracelets" meta="20, due today" end="$0.00" />
        <Meter style={{ '--v': '62%' } as CSSProperties} />
      </Sheet>
      <Sheet z={52} style={{ right: '-6%', bottom: '-46%', width: 'auto' }}>
        <Row title="20 of 32 sold" meta="Return the rest for $0" />
      </Sheet>
    </>
  ),
  franchise: () => (
    <>
      <Sheet>
        <Row title="North truck" meta="Live, 1st and Main" tone="live" end="Ana" />
        <Row title="South truck" meta="Live, City Park" tone="live" end="Marcus" />
        <Row title="Events trailer" meta="Off today" tone="off" end="Invite" />
      </Sheet>
      <Sheet
        z={52}
        style={{ left: '-7%', top: '-20%', width: 'auto', background: paint.blue, color: '#fff' }}
      >
        <Row glyph="store" title="One brand" meta="3 vehicles, 2 drivers" />
      </Sheet>
    </>
  ),
  postcard: () => (
    <>
      <Sheet
        turn={-4}
        style={{ aspectRatio: '3 / 2', borderRadius: 5, background: '#fff', color: paint.ink }}
      >
        <Address>
          <u />
          <u />
          <u />
          <s />
        </Address>
      </Sheet>
      <Sheet
        z={58}
        turn={5}
        flips
        style={{
          left: '13%',
          top: '20%',
          aspectRatio: '3 / 2',
          borderRadius: 5,
          padding: 18,
          background: `linear-gradient(150deg,${paint.navy},#28457F)`,
          color: '#fff',
        }}
      >
        <Headline>We’re on your street this Friday.</Headline>
        <QrCode
          size={34}
          strokeWidth={1.6}
          style={{ position: 'absolute', right: 16, bottom: 16 }}
        />
      </Sheet>
    </>
  ),
  line: () => (
    <>
      <Sheet steps>
        <Row title="1st in line" meta="You" end={<Good>15% off</Good>} />
        <Row title="2nd in line" end="10% off" />
        <Row title="3rd in line" end="5% off" />
      </Sheet>
      <Sheet
        z={54}
        style={{
          right: '-7%',
          bottom: '-54%',
          width: 'auto',
          background: paint.brick,
          color: '#fff',
        }}
      >
        <Row title="Price locked" meta="$10.20, was $12.00" />
      </Sheet>
    </>
  ),
  assistant: () => (
    <>
      <Sheet>
        <Row glyph="sparkles" title="Try cold drinks, 12 to 3 pm" meta="Suggested for today" />
        <Row title="Forecast" end="Hot and clear" />
        <Row title="Nearby" end="Street fair" />
      </Sheet>
      <Sheet z={52} style={{ left: '-7%', bottom: '-48%', width: 'auto' }}>
        <Row title="Why this?" meta="2 signals agree" />
      </Sheet>
    </>
  ),
  gift: () => (
    <>
      <Sheet
        style={{
          background: `linear-gradient(140deg,${paint.navy},#2A4880)`,
          color: '#fff',
          padding: 20,
        }}
      >
        <Row glyph="gift" title="Lunch is on me" meta="For Jordan" end="$12.00" />
        <Code>
          <QrCode size={46} strokeWidth={1.5} /> Show at the truck
        </Code>
      </Sheet>
      <Sheet z={52} style={{ right: '-7%', bottom: '-30%', width: 'auto' }}>
        <Row title="Spot a friend" meta="Settle up later" />
      </Sheet>
    </>
  ),
  paid: () => (
    <>
      <Sheet>
        <Row glyph="coffee" title="Drip coffee" meta="Paid for, waiting" end="$3.50" />
        <Row glyph="receipt" title="Breakfast plate" meta="Paid for, waiting" end="$9.00" />
      </Sheet>
      <Sheet
        z={56}
        style={{
          right: '-8%',
          bottom: '-64%',
          width: 'auto',
          background: paint.blue,
          color: '#fff',
        }}
      >
        <Row glyph="heart" title="Claimed today" meta="Paid by a neighbor" />
      </Sheet>
    </>
  ),
  pass: () => (
    <>
      <Sheet style={{ background: '#fff', color: paint.ink, padding: 22 }}>
        <Row glyph="ice-cream" title="Giveaway pass" meta="One free ice cream per event" />
        <Code style={{ borderColor: 'rgba(20,21,26,.2)' }}>
          <QrCode size={78} strokeWidth={1.4} /> While supplies last
        </Code>
      </Sheet>
    </>
  ),
  consent: () => (
    <>
      <Sheet>
        <Row title="Parent or guardian ID" end="Required" />
        <Row title="Signed consent" end="Required" />
        <Row title="Product approval" end="Each item" />
      </Sheet>
      <Sheet
        z={54}
        style={{ right: '-7%', top: '-36%', width: 'auto', background: paint.brick, color: '#fff' }}
      >
        <Row glyph="shield-check" title="Proposed" meta="Not open yet" />
      </Sheet>
    </>
  ),
};

export function Screen({ name }: { name: ScreenKey }) {
  return (
    <Tilt aria-hidden className="screen">
      {SCREENS[name]()}
    </Tilt>
  );
}

/** A real-looking street plan: arterials, side streets, a park, one route. */
export function MiniMap({ dark = false }: { dark?: boolean }) {
  const c = dark
    ? { land: '#14233F', road: '#2C4168', park: '#17383A', route: paint.ember }
    : { land: '#E9EDF2', road: '#FFFFFF', park: '#CBE5D2', route: paint.brick };
  return (
    <svg viewBox="0 0 320 190" width="100%" preserveAspectRatio="xMidYMid slice" focusable="false">
      <rect width="320" height="190" fill={c.land} />
      <path d="M196 18l68 10-8 52-66-10z" fill={c.park} />
      <g stroke={c.road} fill="none">
        <path
          d="M-10 52L330 98M-10 134L330 172M74-10L52 200M182-10L160 200M284-10L262 200"
          strokeWidth="11"
        />
        <path
          d="M-10 92L330 134M20-10L0 200M128-10L106 200M234-10L212 200M-10 14L330 58"
          strokeWidth="5"
        />
      </g>
      <path
        d="M66 62L60 118L168 132L176 77"
        className="route"
        pathLength={1}
        stroke={c.route}
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="176" cy="77" r="9" fill={c.route} stroke="#fff" strokeWidth="3" />
      <circle cx="66" cy="62" r="7" fill={paint.blue} stroke="#fff" strokeWidth="3" />
    </svg>
  );
}

/*
 * Three variables drive every scene, all optional so a scene is complete without script:
 *   --t   where its card is in the viewport, 1 (below) to -1 (above)
 *   --rx/--ry  how far a finger or pointer has turned it
 *   --on  0 closed, 1 open: sheets lift off, rows arrive, the route draws
 */
const Tilt = styled.div`
  position: relative;
  width: min(78%, 290px);
  transform-style: preserve-3d;
  transform: rotateX(calc(14deg + var(--t, 0) * 20deg + var(--rx, 0deg)))
    rotateY(calc(-18deg + var(--t, 0) * 30deg + var(--ry, 0deg))) rotateZ(3deg);
  transition: transform 260ms ease-out;
  .route {
    stroke-dasharray: 1;
    stroke-dashoffset: calc(1 - var(--on, 1));
    transition: stroke-dashoffset 1100ms ease-in-out 150ms;
  }
`;

const Panel = styled.div`
  position: absolute;
  width: 100%;
  padding: 8px 14px;
  border-radius: 14px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  color: ${({ theme }) => theme.color.textPrimary};
  box-shadow:
    0 0 0 1px ${({ theme }) => theme.color.line},
    0 2px 4px rgba(15, 27, 51, 0.08),
    0 18px 34px -10px rgba(15, 27, 51, 0.34);
  &:first-child {
    position: relative;
    transform: rotate(var(--turn));
  }
  /* Floating sheets are sized by their words, so a label never wraps under the one below. */
  &:not(:first-child) {
    white-space: nowrap;
    opacity: var(--on, 1);
    transform: translate3d(0, calc((1 - var(--on, 1)) * 40px), calc(var(--z) * var(--on, 1)))
      rotateX(calc((1 - var(--on, 1)) * -55deg)) rotate(var(--turn));
    transition:
      transform 750ms cubic-bezier(0.2, 1.25, 0.4, 1) 420ms,
      opacity 260ms ease-out 420ms;
  }
  &[data-flips]:not(:first-child) {
    opacity: 1;
    backface-visibility: hidden;
    transform: translateZ(var(--z)) rotateY(calc((1 - var(--on, 1)) * 180deg)) rotate(var(--turn));
    transition: transform 1000ms cubic-bezier(0.3, 0.9, 0.3, 1) 200ms;
  }
  &[data-steps] {
    display: grid;
    gap: 6px;
    padding: 0;
    background: none;
    box-shadow: none;
    transform-style: preserve-3d;
    > * {
      --lift: 0px;
      padding: 11px 14px;
      border: 0;
      border-radius: 12px;
      background: ${({ theme }) => theme.color.surfaceRaised};
      box-shadow:
        0 0 0 1px ${({ theme }) => theme.color.line},
        0 16px 26px -10px rgba(15, 27, 51, 0.4);
      transform: translate3d(calc((1 - var(--on, 1)) * 30px), 0, calc(var(--lift) * var(--on, 1)));
    }
    > :nth-child(1) {
      --lift: 60px;
    }
    > :nth-child(2) {
      --lift: 30px;
    }
  }
`;

const Line = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 0;
  font-size: 13.5px;
  line-height: 1.3;
  text-align: left;
  opacity: var(--on, 1);
  transform: translateX(calc((1 - var(--on, 1)) * 26px));
  transition:
    transform 560ms cubic-bezier(0.2, 0.9, 0.3, 1),
    opacity 300ms ease-out;
  &:nth-child(2) {
    transition-delay: 110ms;
  }
  &:nth-child(3) {
    transition-delay: 220ms;
  }
  & + & {
    border-top: 1px solid rgba(128, 140, 165, 0.24);
  }
  div {
    flex: 1;
    min-width: 0;
  }
  b {
    display: block;
    font-weight: 650;
  }
  span {
    opacity: 0.82;
  }
  i {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    background: rgba(128, 140, 165, 0.18);
  }
  em {
    font-style: normal;
    font-weight: 650;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
`;

const Good = styled.strong`
  padding: 3px 8px;
  border-radius: 6px;
  background: #0b6b43;
  color: #fff;
  font-size: 12px;
`;

const Dot = styled.u`
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: ${({ theme }) => theme.color.textTertiary};
  &[data-tone='live'] {
    background: ${({ theme }) => theme.color.statusLive};
  }
`;

const Stages = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 10px 0 8px;
  border-top: 1px solid rgba(128, 140, 165, 0.24);
  font-size: 12px;
  font-weight: 600;
  span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    opacity: var(--on, 1);
    transform: scale(calc(0.6 + 0.4 * var(--on, 1)));
    transition:
      transform 420ms cubic-bezier(0.2, 1.5, 0.4, 1) 250ms,
      opacity 200ms ease-out 250ms;
    &:nth-child(2) {
      transition-delay: 480ms;
    }
    &:nth-child(3) {
      transition-delay: 710ms;
    }
  }
`;

const Buttons = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 2px 0 8px;
  span {
    padding: 9px;
    border-radius: 9px;
    text-align: center;
    font-size: 13px;
    font-weight: 650;
    background: rgba(128, 140, 165, 0.18);
  }
  [data-main] {
    background: ${paint.brick};
    color: #fff;
  }
`;

const Meter = styled.div`
  height: 6px;
  margin: 6px 0 10px;
  border-radius: 6px;
  overflow: hidden;
  background: rgba(128, 140, 165, 0.25);
  &::before {
    content: '';
    display: block;
    height: 100%;
    width: var(--v);
    border-radius: inherit;
    background: ${paint.brick};
    transform: scaleX(var(--on, 1));
    transform-origin: left;
    transition: transform 1100ms cubic-bezier(0.3, 0.8, 0.3, 1) 250ms;
  }
`;

const Address = styled.div`
  position: absolute;
  inset: 16px;
  border-left: 1px solid #c9cdd6;
  margin-left: 50%;
  display: grid;
  align-content: end;
  gap: 10px;
  padding-left: 14px;
  u {
    height: 2px;
    background: #c9cdd6;
  }
  s {
    position: absolute;
    right: 0;
    top: 0;
    width: 26px;
    height: 32px;
    border: 1.5px solid #9aa1b0;
  }
`;

const Headline = styled.p`
  max-width: 9em;
  white-space: normal;
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: 21px;
  font-weight: 750;
  line-height: 1.1;
  letter-spacing: -0.02em;
`;

const Code = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px dashed rgba(255, 255, 255, 0.4);
  font-size: 13px;
  font-weight: 600;
`;
