'use client';

/** Pieces shared by the passenger, taxi-business and driver screens. */
import { useRef, type ReactNode } from 'react';
import styled, { css } from 'styled-components';
import { Minus, Plus } from 'lucide-react';
import { Switch } from '@/components/primitives/Switch';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { display } from '@/features/marketing/landing/kit/type';
import { paint, shade } from '@/features/marketing/landing/palette';

/** The page's column. Children marked with `bleed` run to the screen edges. */
export const Page = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px;
`;

/** Cancels the page padding `TabPage` adds, so a band reaches both edges. */
export const bleed = css`
  margin-inline: -${({ theme }) => theme.space[5]}px;
  padding-inline: ${({ theme }) => theme.space[5]}px;
`;

export const Big = styled.h2`
  ${display}
  font-size: clamp(36px, 11vw, 52px);
  text-wrap: balance;
  overflow-wrap: anywhere;
`;

export const Mid = styled.h2`
  ${display}
  font-size: 28px;
  text-wrap: balance;
  overflow-wrap: anywhere;
`;

export const Text = styled.p`
  font-size: 16px;
  line-height: 1.5;
  color: ${({ theme }) => theme.color.textSecondary};
  text-wrap: pretty;
`;

export const Small = styled(Text)`
  font-size: 14px;
`;

export const Stack = styled.div<{ $gap?: number }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${({ $gap = 12 }) => $gap}px;
`;

/** Raised sheet that slides over the band above it. */
export const Sheet = styled.section`
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  padding: 20px 18px;
  border-radius: 24px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  box-shadow: ${({ theme }) => theme.color.shadow};
`;

/** Full-width navy band, the same in both themes. */
export const NavyBand = styled.section`
  ${bleed}
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  padding-block: 32px;
  background: ${paint.navy};
  color: ${paint.white};
  ${Text}, label {
    color: ${paint.mist};
  }
  [role='radio'][aria-checked='false'] {
    background: ${paint.navyRaised};
    color: ${paint.white};
  }
  button:focus-visible {
    outline-color: ${paint.white};
  }
`;

/** The same band in mint, for giving. */
export const GiftBand = styled(NavyBand)`
  background: ${paint.mint};
  color: ${paint.ink};
  ${Text}, label {
    color: #1d4436;
  }
  [role='radio'][aria-checked='false'] {
    background: ${paint.white};
    color: ${paint.ink};
  }
  button:focus-visible {
    outline-color: ${paint.ink};
  }
`;

/** The one thing to press. Presses down like a real key. */
export const BigButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 60px;
  padding: 8px 20px;
  border: 0;
  border-radius: 18px;
  background: ${paint.brick};
  color: ${paint.white};
  font: inherit;
  font-size: 18px;
  font-weight: 750;
  cursor: pointer;
  touch-action: manipulation;
  box-shadow: 0 6px 0 #7f2806;
  transition:
    transform 90ms ease-out,
    box-shadow 90ms ease-out;
  &:active:not(:disabled) {
    transform: translateY(5px);
    box-shadow: 0 1px 0 #7f2806;
  }
  &:disabled {
    cursor: not-allowed;
    background: ${({ theme }) => theme.color.surfaceRaised2};
    color: ${({ theme }) => theme.color.textTertiary};
    box-shadow: inset 0 0 0 1.5px ${({ theme }) => theme.color.line2};
  }
  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.textPrimary};
    outline-offset: 3px;
  }
`;

// ─── Controls ───────────────────────────────────────────────────────────────────────────────
/** An on/off choice whose words are on screen; tapping them switches it too. */
export function ToggleRow({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <ToggleLabel>
      <span>{label}</span>
      <Switch label={label} checked={checked} onChange={onChange} disabled={disabled} />
    </ToggleLabel>
  );
}

const ToggleLabel = styled.label`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  min-height: 48px;
  font-size: 16px;
  line-height: 1.4;
  cursor: pointer;
`;

export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <StepRow role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={18} aria-hidden />
      </button>
      <output className="tnum" aria-live="polite">
        {value}
      </output>
      <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={18} aria-hidden />
      </button>
    </StepRow>
  );
}

const StepRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 48px 32px 48px;
  align-items: center;
  font-size: 16px;
  output {
    ${display}
    font-size: 24px;
    text-align: center;
  }
  button {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border: 0;
    border-radius: 50%;
    background: ${({ theme }) => theme.color.line};
    color: inherit;
    cursor: pointer;
    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
`;

/** One choice from a short row of values. */
export function Choices<T extends number>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ChoiceRow role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <Choice key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </Choice>
      ))}
    </ChoiceRow>
  );
}

const ChoiceRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(72px, 1fr));
  gap: 8px;
`;
const Choice = styled.button`
  min-height: 48px;
  padding: 0 8px;
  border: 0;
  border-radius: 14px;
  background: ${({ theme }) => theme.color.line};
  color: ${({ theme }) => theme.color.textPrimary};
  font: inherit;
  font-size: 15px;
  font-weight: 650;
  cursor: pointer;
  transition:
    transform 160ms ${({ theme }) => theme.motion.easeOut},
    box-shadow 160ms;
  &[aria-checked='true'] {
    background: ${paint.brick};
    color: ${paint.white};
    transform: translateY(-3px);
    box-shadow: 0 4px 0 #7f2806;
  }
  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.textPrimary};
    outline-offset: 2px;
  }
`;

// ─── Objects ────────────────────────────────────────────────────────────────────────────────
const CREAM = '#FFF1C2';

/**
 * A taxi's roof light, turning slightly as the page scrolls. `lit` runs 0–1: on the driver screen it
 * is the shift, on the registration screen it is how much of the setup is finished.
 */
export function RoofLight({ lit }: { lit: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollRect(ref, (rect, vh) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const mid = clamp((rect.top + rect.height / 2) / vh);
    ref.current?.style.setProperty('--turn', `${(mid - 0.3) * 70}deg`);
  });
  return (
    <Roof ref={ref} aria-hidden style={{ '--lit': lit } as React.CSSProperties}>
      <Glow />
      <Lamp>
        <Face className="back" />
        <Face className="top" />
        <Face className="left" />
        <Face className="right" />
        <Face className="front">
          <b>TAXI</b>
        </Face>
      </Lamp>
      <CarRoof />
    </Roof>
  );
}

const Roof = styled.div`
  position: relative;
  display: grid;
  justify-items: center;
  height: 192px;
  perspective: 700px;
`;
const Glow = styled.div`
  position: absolute;
  inset: -40px 0 0;
  background: radial-gradient(closest-side, rgba(255, 214, 110, 0.5), transparent);
  opacity: var(--lit);
  transition: opacity 600ms ease-out;
`;
const Lamp = styled.div`
  position: absolute;
  bottom: 56px;
  width: 206px;
  height: 82px;
  transform-style: preserve-3d;
  transform: rotateX(-14deg) rotateY(var(--turn, -16deg));
`;
const Face = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 10px 10px 4px 4px;
  /* The lit part fills from the left; the rest is an unlit lamp. */
  background: linear-gradient(
    90deg,
    ${CREAM} calc(var(--lit) * 100%),
    #46506a 0
  );
  &.front {
    display: grid;
    place-items: center;
    transform: translateZ(26px);
    box-shadow: inset 0 0 0 4px ${paint.ink};
  }
  &.back {
    transform: translateZ(-26px);
  }
  &.top {
    height: 52px;
    transform: translateY(-26px) rotateX(90deg);
    filter: brightness(1.12);
  }
  &.left,
  &.right {
    left: 50%;
    width: 52px;
    margin-left: -26px;
    background: ${shade('#46506a', -0.25)};
  }
  &.left {
    transform: rotateY(-90deg) translateZ(103px);
  }
  &.right {
    transform: rotateY(90deg) translateZ(103px);
  }
  b {
    ${display}
    font-size: 52px;
    letter-spacing: 0.04em;
    color: ${paint.ink};
  }
`;
const CarRoof = styled.div`
  position: absolute;
  bottom: 0;
  width: 128%;
  height: 48px;
  border-radius: 50% 50% 0 0 / 100% 100% 0 0;
  background: linear-gradient(#ffcf3f, #d99a06);
`;

/** The car's plate, large: it is how a passenger finds the right taxi. */
export function Plate({ children }: { children: ReactNode }) {
  return (
    <PlateBox>
      <span aria-hidden />
      <strong>{children}</strong>
      <span aria-hidden />
    </PlateBox>
  );
}
const PlateBox = styled.div`
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr) 8px;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border: 3px solid #2a4b8d;
  border-radius: 12px;
  background: linear-gradient(#ffffff, #e6ebf2);
  color: #1c2f5c;
  span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #9aa5b8;
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.5);
  }
  strong {
    ${display}
    font-size: 40px;
    letter-spacing: 0.08em;
    text-align: center;
    overflow-wrap: anywhere;
  }
`;

/** Till paper with a torn edge. Always paper-coloured, whatever the theme. */
export const Paper = styled.div`
  --teeth: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  padding: 22px 18px 34px;
  background: #fffdf6;
  color: ${paint.ink};
  filter: drop-shadow(0 14px 18px rgba(20, 21, 26, 0.18));
  mask:
    linear-gradient(#000 0 0) top / 100% calc(100% - var(--teeth)) no-repeat,
    conic-gradient(from -45deg at 50% 100%, transparent, #000 1deg 89deg, transparent 90deg) bottom / 20px var(--teeth) repeat-x;
  th,
  td,
  p {
    color: #4a4d57 !important;
  }
  tr[data-line='total'] > *,
  tr[data-line='driver_net'] > * {
    color: ${paint.ink} !important;
  }
  tr + tr {
    border-top: 1px dashed #c9c3b2 !important;
  }
  button {
    color: #175cd3;
  }
`;
