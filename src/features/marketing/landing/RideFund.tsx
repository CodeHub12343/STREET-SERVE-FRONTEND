'use client';

/**
 * How one ride pays toward the next: three sheets — your ride, the city's fund, the next rider —
 * standing one behind the other. They separate as the section scrolls into view, and the fare slider
 * changes the figures on them. The sums use the rule the backend enforces (`rideSplit`) and are
 * labelled a worked example; real totals live on the ledger-backed /impact/rides page.
 */
import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import styled from 'styled-components';
import { Icon } from '@/components/primitives/Icon';
import { formatCents } from '@/lib/money';
import { rideSplit, rides } from './copy';
import { clamp, useScrollRect } from './kit/hooks';
import { Block, display, H2, Lede, Note, pill, Wrap } from './kit/type';
import { MiniMap } from './Screens';
import { paint } from './palette';

export function RideFund() {
  const [fare, setFare] = useState(30);
  const split = rideSplit(fare);
  const id = useId();
  const scene = useRef<HTMLDivElement>(null);
  useScrollRect(scene, (rect, vh) => {
    const p = clamp((vh - rect.top) / (vh * 0.75));
    const drift = clamp((rect.top + rect.height / 2) / vh, 0, 1) - 0.5;
    scene.current?.style.setProperty('--open', p.toFixed(3));
    scene.current?.style.setProperty('--drift', drift.toFixed(3));
  });

  return (
    <Section id="rides" aria-labelledby="rides-title">
      <Layout>
        <Words>
          <Tag>{rides.isNew}</Tag>
          <H2 id="rides-title">{rides.title}</H2>
          <Lede>{rides.body}</Lede>
        </Words>

        <Scene ref={scene} aria-hidden>
          <Stack>
            <Slab $i={0}>
              <Icon name="heart" size={20} />
              <div>
                <span>{rides.sheets.next}</span>
                <b>{rides.sheets.nextValue}</b>
              </div>
            </Slab>
            <Slab $i={1} data-fund>
              <Icon name="sprout" size={20} />
              <div>
                <span>{rides.sheets.fund}</span>
                <b>+{formatCents(split.fund)}</b>
              </div>
            </Slab>
            <Slab $i={2}>
              <MapStrip>
                <MiniMap dark />
              </MapStrip>
              <Icon name="taxi" size={20} />
              <div>
                <span>{rides.sheets.ride}</span>
                <b>{formatCents(split.fare)}</b>
              </div>
            </Slab>
          </Stack>
        </Scene>

        <Panel>
          <FareRow>
            <label htmlFor={id}>{rides.slider}</label>
            <output htmlFor={id}>{formatCents(split.fare)}</output>
          </FareRow>
          <Range
            id={id}
            type="range"
            min={10}
            max={80}
            step={5}
            value={fare}
            style={{ '--fill': `${((fare - 10) / 70) * 100}%` } as React.CSSProperties}
            onChange={(e) => setFare(Number(e.target.value))}
          />
          <Split>
            <div>
              <dt>{rides.driver}</dt>
              <dd>{formatCents(split.driver)}</dd>
            </div>
            <div data-fund>
              <dt>{rides.fund}</dt>
              <dd>{formatCents(split.fund)}</dd>
            </div>
            <div>
              <dt>{rides.processing}</dt>
              <dd>{formatCents(split.processing)}</dd>
            </div>
          </Split>
          <Links>
            <PillLink href={rides.ctas.impact.href} $solid>
              {rides.ctas.impact.label}
            </PillLink>
            <PillLink href={rides.ctas.drive.href}>{rides.ctas.drive.label}</PillLink>
          </Links>
          <Note>{rides.note}</Note>
        </Panel>
      </Layout>
    </Section>
  );
}

const Section = styled(Block)`
  overflow: clip;
  background: linear-gradient(170deg, ${paint.navyRaised}, ${paint.navy} 60%);
  color: ${paint.white};
`;

const Layout = styled(Wrap)`
  display: grid;
  gap: 20px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1fr 1.05fr;
    grid-template-areas: 'words scene' 'panel scene';
    column-gap: 56px;
    row-gap: 40px;
  }
`;

const Words = styled.div`
  display: grid;
  gap: 16px;
  justify-items: start;
  > p {
    color: ${paint.mist};
  }
  ${({ theme }) => theme.media.md} {
    grid-area: words;
    align-self: end;
  }
`;

const Tag = styled.span`
  padding: 3px 10px;
  border-radius: 6px;
  background: ${paint.brick};
  font-size: 13px;
  font-weight: 700;
`;

const Scene = styled.div`
  --open: 1;
  --drift: 0;
  height: 410px;
  display: grid;
  place-items: center;
  perspective: 1100px;
  ${({ theme }) => theme.media.md} {
    grid-area: scene;
    height: 100%;
    min-height: 560px;
  }
`;

const Stack = styled.div`
  position: relative;
  width: min(62vw, 270px);
  aspect-ratio: 1.75;
  transform-style: preserve-3d;
  transform: rotateX(calc(20deg + var(--drift) * 16deg))
    rotateY(calc(-30deg + var(--drift) * 26deg)) rotateZ(4deg);
  ${({ theme }) => theme.media.md} {
    width: 400px;
  }
`;

const Slab = styled.div<{ $i: number }>`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 18px;
  overflow: hidden;
  border-radius: 18px;
  background: #22355c;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.2),
    0 40px 50px -22px rgba(0, 0, 0, 0.6);
  transform: translate3d(
    calc(${({ $i }) => (1 - $i) * 12}% * var(--open)),
    calc(${({ $i }) => ($i - 1) * 78}% * var(--open)),
    calc(${({ $i }) => ($i - 1) * 95}px * var(--open))
  );
  &[data-fund] {
    background: ${paint.brick};
  }
  > svg {
    position: relative;
    flex: none;
    margin-top: 2px;
  }
  > div:last-child {
    position: relative;
  }
  span {
    display: block;
    font-size: 14px;
    font-weight: 600;
  }
  b {
    ${display}
    font-size: 27px;
    font-variant-numeric: tabular-nums;
  }
  ${({ theme }) => theme.media.md} {
    padding: 22px 24px;
    transform: translate3d(
      calc(${({ $i }) => (1 - $i) * 12}% * var(--open)),
      calc(${({ $i }) => ($i - 1) * 60}% * var(--open)),
      calc(${({ $i }) => ($i - 1) * 95}px * var(--open))
    );
    b {
      font-size: 36px;
    }
  }
`;

const MapStrip = styled.div`
  position: absolute;
  inset: 40% 0 0;
  mask-image: linear-gradient(transparent, #000 40%);
`;

const Panel = styled.div`
  display: grid;
  gap: 18px;
  > p {
    color: ${paint.mist};
  }
  ${({ theme }) => theme.media.md} {
    grid-area: panel;
    max-width: 520px;
  }
`;

const FareRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-weight: 650;
  output {
    ${display}
    font-size: 36px;
    font-variant-numeric: tabular-nums;
  }
`;

const Range = styled.input`
  appearance: none;
  width: 100%;
  height: 36px;
  margin: -8px 0;
  background: transparent;
  cursor: pointer;
  &::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: 9px;
    background: linear-gradient(
      90deg,
      ${paint.ember} var(--fill),
      rgba(255, 255, 255, 0.26) var(--fill)
    );
  }
  &::-moz-range-track {
    height: 6px;
    border-radius: 9px;
    background: linear-gradient(
      90deg,
      ${paint.ember} var(--fill),
      rgba(255, 255, 255, 0.26) var(--fill)
    );
  }
  &::-webkit-slider-thumb {
    appearance: none;
    width: 28px;
    height: 28px;
    margin-top: -11px;
    border-radius: 50%;
    background: ${paint.white};
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
  }
  &::-moz-range-thumb {
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 50%;
    background: ${paint.white};
  }
  &:focus-visible {
    outline: 3px solid ${paint.white};
  }
`;

const Split = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, auto);
  justify-content: space-between;
  gap: 12px;
  margin: 0;
  dt {
    font-size: 13px;
    color: ${paint.mist};
  }
  dd {
    ${display}
    margin: 5px 0 0;
    font-size: 23px;
    font-variant-numeric: tabular-nums;
  }
  [data-fund] dd {
    color: ${paint.ember};
  }
`;

const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

const PillLink = styled(Link)<{ $solid?: boolean }>`
  ${pill}
  ${({ $solid }) => $solid && `background:${paint.white};border-color:${paint.white};color:${paint.ink};`}
`;
