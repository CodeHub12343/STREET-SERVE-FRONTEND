'use client';

/**
 * How it works, as four cards that pile up under the header while the page scrolls. The pile is
 * plain `position: sticky`, so it needs no script; each card tips back a little as the next one
 * covers it, which is a CSS variable and is left alone under reduced motion.
 */
import { useRef } from 'react';
import styled from 'styled-components';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';

const GROUND = [paint.pink, paint.sun, paint.mint, paint.navy];
const STICK = 84;

export function HowSteps({ steps }: { steps: readonly string[] }) {
  return (
    <List>
      {steps.map((s, i) => (
        <Step key={s} text={s} i={i} last={i === steps.length - 1} />
      ))}
    </List>
  );
}

function Step({ text, i, last }: { text: string; i: number; last: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  useScrollRect(ref, () => {
    const el = ref.current;
    const next = el?.nextElementSibling;
    if (!el || !next || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const mine = el.getBoundingClientRect();
    const covered = clamp((mine.bottom - next.getBoundingClientRect().top) / mine.height);
    el.style.setProperty('--covered', String(covered));
  });
  return (
    <Item ref={ref} style={{ top: STICK + i * 12 }}>
      <Card
        style={{
          background: GROUND[i % GROUND.length],
          color: i % 4 === 3 ? paint.white : paint.ink,
        }}
        $last={last}
      >
        <b aria-hidden>{i + 1}</b>
        <p>{text}</p>
      </Card>
    </Item>
  );
}

const List = styled.ol`
  display: grid;
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
  perspective: 1100px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
`;

const Item = styled.li`
  --covered: 0;
  position: sticky;
  ${({ theme }) => theme.media.md} {
    position: static;
  }
`;

const Card = styled.div<{ $last: boolean }>`
  display: grid;
  align-content: space-between;
  gap: 28px;
  min-height: 236px;
  height: 100%;
  padding: 24px;
  border-radius: 24px;
  transform-origin: 50% 0;
  transform: scale(calc(1 - var(--covered) * 0.06)) rotateX(calc(var(--covered) * -7deg));
  box-shadow: 0 -14px 30px -20px rgba(20, 21, 26, 0.5);
  b {
    ${display}
    font-size: 72px;
    line-height: 0.8;
  }
  p {
    max-width: 30ch;
    font-size: 19px;
    line-height: 1.35;
    font-weight: 650;
    text-wrap: pretty;
  }
  ${({ theme }) => theme.media.md} {
    transform: none;
  }
`;
