'use client';

/**
 * Phone-only bar with the page's one main action. It shows between the opening screen and the form,
 * and stays out of the way on both, where the same action is already in view.
 */
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { IceCream2 } from 'lucide-react';
import { paint } from '@/features/marketing/landing/palette';

export function GiveawayBar({ label, onPress }: { label: string; onPress: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      // Looked up each time: the form is replaced when a visitor picks a different sign-up.
      const hero = document.getElementById('giveaway-hero')?.getBoundingClientRect();
      const form = document.getElementById('register')?.getBoundingClientRect();
      setShow(Boolean(hero && form && hero.bottom < 0 && form.top > window.innerHeight * 0.8));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', queue, { passive: true });
    return () => {
      window.removeEventListener('scroll', queue);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <Bar data-show={show} aria-hidden={!show}>
      <button type="button" onClick={onPress} tabIndex={show ? 0 : -1}>
        <IceCream2 size={18} aria-hidden /> {label}
      </button>
    </Bar>
  );
}

const Bar = styled.div`
  position: fixed;
  z-index: 40;
  inset: auto 0 0;
  padding: 10px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  background: ${({ theme }) => `linear-gradient(transparent, ${theme.color.surfaceBase} 32%)`};
  transform: translateY(110%);
  visibility: hidden;
  transition:
    transform 260ms ${({ theme }) => theme.motion.easeOut},
    visibility 0s 260ms;
  &[data-show='true'] {
    transform: none;
    visibility: visible;
    transition-delay: 0s;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    min-height: 54px;
    border: 0;
    border-radius: 999px;
    background: ${paint.brick};
    color: ${paint.white};
    font-size: 16px;
    font-weight: 750;
    box-shadow: 0 14px 28px -12px rgba(70, 18, 8, 0.6);
  }
  ${({ theme }) => theme.media.md} {
    display: none;
  }
`;
