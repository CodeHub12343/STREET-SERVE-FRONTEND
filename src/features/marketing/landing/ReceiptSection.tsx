'use client';

/** Trust, printed: the example split comes out of a card reader as a paper receipt while you scroll. */
import { useRef } from 'react';
import styled from 'styled-components';
import { Icon } from '@/components/primitives/Icon';
import { trust } from '../content';
import { receipt } from './copy';
import { clamp, useScrollRect } from './kit/hooks';
import { Block, H2, Lede, display, Wrap } from './kit/type';
import { paint } from './palette';

const { feeExample } = trust;
const BAR = [paint.navy, '#5B78B8', paint.brick];

export function ReceiptSection() {
  const root = useRef<HTMLDivElement>(null);
  useScrollRect(root, (rect, vh) => {
    root.current?.style.setProperty('--out', clamp((vh * 0.92 - rect.top) / (vh * 0.5)).toFixed(3));
  });
  return (
    <Section id="trust" aria-labelledby="trust-title">
      <Layout>
        <Words>
          <H2 id="trust-title">{receipt.title}</H2>
          <Lede>{receipt.body}</Lede>
          <Points>
            {receipt.points.map((p) => (
              <li key={p.title}>
                <Icon name={p.icon} size={24} />
                <div>
                  <b>{p.title}</b>
                  <span>{p.body}</span>
                </div>
              </li>
            ))}
          </Points>
        </Words>

        <Machine ref={root}>
          <Slot aria-hidden />
          <Feed>
            <Paper>
              <h3>{feeExample.label}</h3>
              <Bars aria-hidden>
                {feeExample.rows.map((r, i) => (
                  <i key={r.label} style={{ flex: r.pct, background: BAR[i] }} />
                ))}
              </Bars>
              <dl>
                {feeExample.rows.map((r, i) => (
                  <div key={r.label}>
                    <dt>
                      <i style={{ background: BAR[i] }} aria-hidden />
                      {r.label}
                    </dt>
                    <dd>{r.value}</dd>
                  </div>
                ))}
              </dl>
              <small>{feeExample.note}</small>
            </Paper>
          </Feed>
        </Machine>
      </Layout>
    </Section>
  );
}

const Section = styled(Block)`
  overflow: clip;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;

const Layout = styled(Wrap)`
  display: grid;
  gap: 40px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1.2fr 1fr;
    align-items: center;
    gap: 72px;
  }
`;

const Words = styled.div`
  display: grid;
  gap: 16px;
`;

const Points = styled.ul`
  display: grid;
  gap: 16px;
  padding: 0;
  margin: 8px 0 0;
  list-style: none;
  li {
    display: flex;
    gap: 14px;
  }
  svg {
    flex: none;
  }
  b,
  span {
    display: block;
    font-size: 16px;
    line-height: 1.4;
  }
`;

const Machine = styled.div`
  --out: 1;
  position: relative;
  width: min(100%, 370px);
  margin: 0 auto;
  perspective: 900px;
`;

const Slot = styled.div`
  position: relative;
  z-index: 2;
  height: 30px;
  border-radius: 14px;
  background: linear-gradient(#3a3e49, #14151a 55%, #000);
  box-shadow: 0 10px 18px -8px rgba(15, 27, 51, 0.5);
`;

const Feed = styled.div`
  margin: -8px 22px 0;
  overflow: hidden;
  padding: 0 8px 40px;
  filter: drop-shadow(0 22px 20px rgba(15, 27, 51, 0.26));
`;

const Paper = styled.div`
  position: relative;
  padding: 34px 20px 34px;
  background: linear-gradient(#e4e2dd, #fff 40px);
  color: ${paint.ink};
  transform-origin: 50% 0;
  transform: translateY(calc((var(--out) - 1) * 100%)) rotateX(calc((1 - var(--out)) * 26deg));
  clip-path: polygon(
    0 0,
    100% 0,
    100% calc(100% - 10px),
    95% 100%,
    90% calc(100% - 10px),
    85% 100%,
    80% calc(100% - 10px),
    75% 100%,
    70% calc(100% - 10px),
    65% 100%,
    60% calc(100% - 10px),
    55% 100%,
    50% calc(100% - 10px),
    45% 100%,
    40% calc(100% - 10px),
    35% 100%,
    30% calc(100% - 10px),
    25% 100%,
    20% calc(100% - 10px),
    15% 100%,
    10% calc(100% - 10px),
    5% 100%,
    0 calc(100% - 10px)
  );
  h3 {
    ${display}
    font-size: 23px;
    line-height: 1.05;
  }
  dl {
    display: grid;
    margin: 14px 0;
  }
  dl > div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 12px 0;
    border-bottom: 2px dashed #c3c6cf;
  }
  dt {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 15px;
    font-weight: 600;
    i {
      width: 12px;
      height: 12px;
      border-radius: 3px;
    }
  }
  dd {
    ${display}
    margin: 0;
    font-size: 24px;
    font-variant-numeric: tabular-nums;
  }
  small {
    display: block;
    font-size: 13px;
    line-height: 1.45;
    color: #4a4d57;
  }
`;

const Bars = styled.div`
  display: flex;
  gap: 3px;
  height: 18px;
  margin-top: 16px;
  i {
    border-radius: 3px;
  }
`;
