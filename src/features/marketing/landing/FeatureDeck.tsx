'use client';

/**
 * The features, one after another down the page. Each card swings upright as it scrolls in, its
 * scene opens in layers and acts the feature out, and it leans away as it leaves. A finger or
 * pointer turns the scene; a tap replays it. On a desktop the same cards form a mosaic.
 *
 * Scrolling stays native and vertical: nothing is pinned and sideways drags never move the page.
 * All motion is CSS variables written outside React. Without script, or when the visitor asks for
 * reduced motion, none are set and every card renders upright with its scene open.
 */
import { useEffect, useRef } from 'react';
import styled from 'styled-components';
import { track } from '../analytics';
import { deck } from './copy';
import { clamp, useInView } from './kit/hooks';
import { Block, display, H2, Lede, Wrap } from './kit/type';
import { paint } from './palette';
import { Screen, type ScreenKey } from './Screens';

type Ground = 'navy' | 'blue' | 'brick' | 'mist';
const GROUND: Partial<Record<ScreenKey, Ground>> = {
  share: 'navy',
  wave: 'blue',
  franchise: 'navy',
  postcard: 'brick',
  assistant: 'navy',
  gift: 'blue',
};

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function FeatureDeck() {
  const [section, near] = useInView<HTMLElement>('0px', true);
  useEffect(() => {
    if (near) track('section_view', { id: 'features' });
  }, [near]);

  return (
    <Section id="features" ref={section} aria-labelledby="features-title">
      <Wrap>
        <Head>
          <H2 id="features-title">{deck.title}</H2>
          <div>
            <Lede>{deck.sub}</Lede>
            <Hint>{deck.hint}</Hint>
          </div>
        </Head>
      </Wrap>

      <List>
        {deck.cards.map((c, i) => (
          <Feature key={c.key} card={c} side={i % 2 ? 1 : -1} />
        ))}
      </List>

      <Wrap>
        <Also>
          Also on the street: {deck.also.slice(0, -1).join(', ')} and {deck.also.at(-1)}.{' '}
          {deck.note}
        </Also>
      </Wrap>
    </Section>
  );
}

function Feature({ card, side }: { card: (typeof deck.cards)[number]; side: 1 | -1 }) {
  // The list item is measured and never transformed, so the motion can't feed back into its rect.
  const item = useRef<HTMLLIElement>(null);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const set = (name: string, value: string) => item.current?.style.setProperty(name, value);

  useEffect(() => {
    const el = item.current;
    if (!el || calm()) return;
    let raf = 0;
    let open: boolean | null = null;
    const frame = () => {
      raf = 0;
      const { top, bottom, height } = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (bottom < -200 || top > vh + 200) {
        if (open !== false) set('--on', '0');
        open = false;
        return;
      }
      const enter = 1 - clamp((vh - top) / (vh * 0.55));
      const leave = clamp((vh * 0.12 - top) / (vh * 0.7));
      set('--enter', enter.toFixed(3));
      set('--leave', leave.toFixed(3));
      set('--t', clamp((top + height / 2 - vh / 2) / (vh * 0.8), -1, 1).toFixed(3));
      // Two thresholds, so a card resting on the line doesn't open and shut.
      const next = enter < 0.35 ? true : enter > 0.85 ? false : (open ?? false);
      if (next !== open) {
        open = next;
        set('--on', next ? '1' : '0');
      }
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    frame();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(raf);
      clearTimeout(timer.current);
    };
  }, []);

  const turn = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (calm()) return;
    const from = press.current;
    if (e.pointerType === 'mouse') {
      const r = e.currentTarget.getBoundingClientRect();
      set('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 44).toFixed(1)}deg`);
      set('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 26).toFixed(1)}deg`);
    } else if (from) {
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      if (Math.abs(dx) > 8) from.moved = true;
      set('--ry', `${clamp(dx * 0.45, -70, 70).toFixed(1)}deg`);
      set('--rx', `${clamp(dy * -0.3, -30, 30).toFixed(1)}deg`);
    }
  };
  const release = () => {
    set('--ry', '0deg');
    set('--rx', '0deg');
  };
  const replay = () => {
    const dragged = press.current?.moved;
    press.current = null;
    if (dragged || calm()) return;
    set('--on', '0');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set('--on', '1'), 650);
  };

  return (
    <Item ref={item} style={{ '--side': side } as React.CSSProperties}>
      <Card data-ground={GROUND[card.key] ?? 'mist'}>
        <Stage>
          <Screen name={card.key} />
          <Handle
            type="button"
            aria-label={`Replay the ${card.title} preview`}
            onPointerDown={(e) => {
              press.current = { x: e.clientX, y: e.clientY, moved: false };
            }}
            onPointerMove={turn}
            onPointerUp={(e) => {
              if (e.pointerType !== 'mouse') release();
            }}
            onPointerLeave={release}
            onPointerCancel={() => {
              press.current = null;
              release();
            }}
            onClick={replay}
          />
        </Stage>
        <CardText>
          <Who>
            {card.isNew ? <b>New</b> : null}
            {card.who}
          </Who>
          <h3>{card.title}</h3>
          <p>{card.body}</p>
        </CardText>
      </Card>
    </Item>
  );
}

const Section = styled(Block)`
  overflow-x: clip;
  background: ${({ theme }) => theme.color.surfaceBase};
`;

const Head = styled.div`
  display: grid;
  gap: 12px;
  p {
    color: ${({ theme }) => theme.color.textSecondary};
  }
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1fr auto;
    align-items: end;
    > div {
      max-width: 30ch;
    }
  }
`;

const Hint = styled.p`
  margin-top: 6px;
  font-size: 14px;
`;

const List = styled.ul`
  display: grid;
  gap: 28px;
  margin: 0 auto;
  padding: 32px 16px 12px;
  max-width: 560px;
  list-style: none;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: repeat(2, 1fr);
    gap: 18px;
    max-width: 1240px;
    padding: 44px 32px 20px;
  }
  ${({ theme }) => theme.media.lg} {
    grid-template-columns: repeat(4, 1fr);
  }
`;

const Item = styled.li`
  perspective: 1100px;
  /* A mosaic rather than a grid of equals: 2-1-1, 1-1-2, 2-2. */
  ${({ theme }) => theme.media.lg} {
    &:nth-child(1),
    &:nth-child(6),
    &:nth-child(7),
    &:nth-child(8) {
      grid-column: span 2;
    }
  }
`;

const Card = styled.div`
  --e: var(--enter, 0);
  --l: var(--leave, 0);
  height: 100%;
  display: grid;
  grid-template-rows: 320px 1fr;
  border-radius: 26px;
  color: ${paint.white};
  transform-origin: 50% 100%;
  transform: translate3d(
      calc(var(--e) * var(--side) * 34px),
      calc(var(--e) * 60px),
      calc(var(--l) * -140px)
    )
    rotateX(calc(var(--e) * 34deg - var(--l) * 16deg))
    rotateY(calc(var(--e) * var(--side) * -24deg));
  &[data-ground='navy'] {
    background: linear-gradient(165deg, #2a4070, ${paint.navy} 75%);
  }
  &[data-ground='blue'] {
    background: linear-gradient(165deg, #3568d8, ${paint.blue} 65%);
  }
  &[data-ground='brick'] {
    background: linear-gradient(165deg, #cf5a24, ${paint.brick} 60%);
  }
  &[data-ground='mist'] {
    color: ${({ theme }) => theme.color.textPrimary};
    background: ${({ theme }) =>
      theme.mode === 'dark'
        ? 'linear-gradient(165deg,#33415F,#232D45)'
        : 'linear-gradient(165deg,#D3DCEB,#E9EDF4 70%)'};
  }
  ${({ theme }) => theme.media.md} {
    grid-template-rows: 300px 1fr;
  }
`;

const Stage = styled.div`
  position: relative;
  display: grid;
  place-items: center;
  perspective: 900px;
`;

/* Covers the scene. Vertical swipes still scroll the page; only sideways ones reach the handlers. */
const Handle = styled.button`
  position: absolute;
  inset: 0;
  border: 0;
  border-radius: 26px;
  background: transparent;
  cursor: grab;
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
  &:active {
    cursor: grabbing;
  }
  &:focus-visible {
    outline: 3px solid currentColor;
    outline-offset: -8px;
  }
`;

const CardText = styled.div`
  padding: 4px 24px 28px;
  h3 {
    ${display}
    margin-top: 6px;
    font-size: 30px;
    line-height: 1.08;
  }
  p {
    margin-top: 8px;
    font-size: 16px;
    line-height: 1.48;
    max-width: 42ch;
  }
  ${({ theme }) => theme.media.md} {
    h3 {
      font-size: 26px;
    }
  }
`;

const Who = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 650;
  b {
    padding: 2px 8px;
    border-radius: 6px;
    background: ${paint.white};
    color: ${paint.ink};
    font-size: 12px;
  }
`;

const Also = styled.p`
  margin-top: 24px;
  text-align: center;
  font-size: 15px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
