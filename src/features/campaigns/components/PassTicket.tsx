'use client';

/**
 * The giveaway pass as an object: a perforated ticket that turns as the page scrolls and under a
 * finger, and flips on tap to show how it is used. It is a sample and says so; the squares are a
 * drawn pattern, not a scannable code, so nobody can present a screenshot of it.
 *
 * Motion is CSS variables written outside React. With reduced motion none are written and the
 * ticket simply sits at its resting angle.
 */
import { useRef, useState } from 'react';
import styled from 'styled-components';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** A fixed, code-like pattern: three finder squares and scattered modules. */
const MODULES = (() => {
  const n = 21;
  const cells: Array<[number, number]> = [];
  const finder = (x: number, y: number) =>
    [[0, 0], [n - 7, 0], [0, n - 7]].some(([fx, fy]) => x >= fx! && x < fx! + 7 && y >= fy! && y < fy! + 7);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (!finder(x, y) && (x * 7 + y * 13 + x * y * 3) % 5 < 2) cells.push([x, y]);
  return cells;
})();

export function PassTicket() {
  const scene = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  useScrollRect(scene, (rect, vh) => {
    if (calm()) return;
    const p = clamp((vh - rect.top) / (vh + rect.height));
    scene.current?.style.setProperty('--roll', String((p - 0.5) * 2));
  });
  return (
    <Scene ref={scene}>
      <Ticket
        type="button"
        aria-pressed={flipped}
        aria-label={flipped ? 'Sample pass, back. Turn to the front' : 'Sample pass, front. Turn to the back'}
        data-flipped={flipped}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          if (!drag.current || calm()) return;
          const dx = e.clientX - drag.current.x;
          if (Math.abs(dx) > 6) drag.current.moved = true;
          scene.current?.style.setProperty('--turn', `${clamp(dx / 4, -45, 45)}deg`);
        }}
        onPointerUp={() => scene.current?.style.setProperty('--turn', '0deg')}
        onPointerCancel={() => {
          drag.current = null;
          scene.current?.style.setProperty('--turn', '0deg');
        }}
        onClick={() => {
          if (!drag.current?.moved) setFlipped((f) => !f);
          drag.current = null;
        }}
      >
        <Face>
          <Stub>
            <b>1</b>
            <span>free ice cream per event</span>
          </Stub>
          <Main>
            <svg viewBox="0 0 21 21" aria-hidden shapeRendering="crispEdges">
              {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => (
                <g key={`${x}-${y}`}>
                  <path d={`M${x} ${y}h7v7h-7zM${x! + 1} ${y! + 1}v5h5v-5z`} fillRule="evenodd" />
                  <rect x={x! + 2} y={y! + 2} width="3" height="3" />
                </g>
              ))}
              {MODULES.map(([x, y]) => (
                <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" />
              ))}
            </svg>
            <em>Sample pass</em>
          </Main>
        </Face>
        <Face $back>
          <Back>
            <span>Show it at a participating truck while an event is on.</span>
            <span>The truck scans it or types the code.</span>
            <span>Use it once at every event you go to.</span>
          </Back>
        </Face>
      </Ticket>
    </Scene>
  );
}

const Scene = styled.div`
  --roll: 0;
  --turn: 0deg;
  display: grid;
  place-items: center;
  padding: 28px 0 36px;
  perspective: 1000px;
`;

const Ticket = styled.button`
  position: relative;
  width: min(78vw, 340px);
  aspect-ratio: 1.62;
  padding: 0;
  border: 0;
  background: none;
  color: ${paint.white};
  text-align: left;
  cursor: grab;
  touch-action: pan-y;
  transform-style: preserve-3d;
  transition: transform 520ms cubic-bezier(0.2, 0.8, 0.2, 1);
  --flip: 0deg;
  transform: rotateX(calc(14deg - var(--roll) * 18deg))
    rotateY(calc(-20deg + var(--roll) * 22deg + var(--turn) + var(--flip))) rotateZ(-4deg);
  &[data-flipped='true'] {
    --flip: 180deg;
  }
  &:active {
    cursor: grabbing;
    transition-duration: 90ms;
  }
  &:focus-visible {
    outline: 3px solid ${paint.ink};
    outline-offset: 14px;
    border-radius: 18px;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Face = styled.span<{ $back?: boolean }>`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: ${({ $back }) => ($back ? '1fr' : '42% 1fr')};
  overflow: hidden;
  border-radius: 18px;
  backface-visibility: hidden;
  background: ${({ $back }) => ($back ? paint.navy : paint.brick)};
  transform: ${({ $back }) => ($back ? 'rotateY(180deg)' : 'translateZ(1px)')};
  box-shadow: 0 34px 44px -20px rgba(70, 18, 8, 0.55);
  /* The punched edge, top and bottom of the tear line. */
  mask: ${({ $back }) =>
    $back
      ? 'none'
      : `radial-gradient(circle 11px at 42% 0, transparent 98%, #000) top / 100% 51% no-repeat,
         radial-gradient(circle 11px at 42% 100%, transparent 98%, #000) bottom / 100% 51% no-repeat`};
`;

const Stub = styled.span`
  display: grid;
  align-content: space-between;
  padding: 16px 12px 18px 18px;
  border-right: 2px dashed rgba(255, 255, 255, 0.55);
  b {
    ${display}
    font-size: 88px;
    line-height: 0.85;
  }
  span {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;
  }
`;

const Main = styled.span`
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 8px;
  svg {
    width: min(28vw, 124px);
    padding: 8px;
    border-radius: 8px;
    background: ${paint.white};
    fill: ${paint.ink};
  }
  em {
    font-style: normal;
    font-size: 13px;
    font-weight: 650;
  }
`;

const Back = styled.span`
  display: grid;
  align-content: center;
  gap: 10px;
  padding: 20px 24px;
  span {
    font-size: 15px;
    line-height: 1.35;
    font-weight: 600;
  }
`;
