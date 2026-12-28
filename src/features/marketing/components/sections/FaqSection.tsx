'use client';

/**
 * FAQ (Section Breakdown §11) — controlled disclosure accordion: button + aria-expanded +
 * region semantics, one open at a time, plus turns to a minus, panel height animates 250ms
 * decelerate (duration 0 under reduced motion) — animation spec §6. Deep links (#faq-{slug})
 * auto-open their item. The FAQPage JSON-LD is emitted server-side from the same content.
 */
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { track } from '../../analytics';
import { faq } from '../../content';
import { Reveal } from '../../motion/Reveal';
import { SectionShell } from '../SectionShell';

export function FaqSection() {
  const [open, setOpen] = useState<string | null>(null);
  const reduced = useReducedMotion() ?? false;

  // Deep link (#faq-{slug}) opens and scrolls to its item.
  useEffect(() => {
    const slug = window.location.hash.replace('#faq-', '');
    if (slug && faq.items.some((i) => i.slug === slug)) {
      setOpen(slug);
      document.getElementById(`faq-${slug}`)?.scrollIntoView();
    }
  }, []);

  return (
    <SectionShell id="faq" title={faq.title} width="narrow" raised>
      <Reveal>
        <List>
          {faq.items.map((item) => {
            const expanded = open === item.slug;
            return (
              <Item key={item.slug} id={`faq-${item.slug}`}>
                <QuestionButton
                  type="button"
                  id={`faq-q-${item.slug}`}
                  aria-expanded={expanded}
                  aria-controls={`faq-answer-${item.slug}`}
                  onClick={() => {
                    if (!expanded) track('faq_expand', { q: item.slug });
                    setOpen(expanded ? null : item.slug);
                  }}
                >
                  <span>{item.q}</span>
                  <Toggle aria-hidden $open={expanded} />
                </QuestionButton>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <m.div
                      id={`faq-answer-${item.slug}`}
                      role="region"
                      aria-labelledby={`faq-q-${item.slug}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{
                        duration: reduced ? 0 : 0.25,
                        ease: [0.2, 0, 0, 1],
                      }}
                      style={{ overflow: 'hidden' }}
                    >
                      <Answer>{item.a}</Answer>
                    </m.div>
                  )}
                </AnimatePresence>
              </Item>
            );
          })}
        </List>
      </Reveal>
    </SectionShell>
  );
}

const List = styled.div`
  text-align: left;
  border-bottom: 2px solid ${({ theme }) => theme.color.textPrimary};
`;

const Item = styled.div`
  border-top: 2px solid ${({ theme }) => theme.color.textPrimary};
  scroll-margin-top: 88px;
`;

const QuestionButton = styled.button`
  width: 100%;
  min-height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[4]}px;
  padding: ${({ theme }) => theme.space[4]}px 0;
  font-weight: 750;
  font-size: 18px;
  line-height: 1.25;
  text-align: left;
  cursor: pointer;
  border: none;
  background: transparent;
`;

/** A plus that turns into a minus. */
const Toggle = styled.span<{ $open: boolean }>`
  position: relative;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: ${({ theme, $open }) => ($open ? theme.color.accentPrimary : theme.color.textPrimary)};
  color: ${({ theme, $open }) => ($open ? '#fff' : theme.color.surfaceRaised)};
  transition: background ${({ theme }) => theme.motion.standard}ms;
  &::before,
  &::after {
    content: '';
    position: absolute;
    inset: 15.5px 9px;
    background: currentColor;
    transition: transform 300ms ${({ theme }) => theme.motion.easeOut};
  }
  &::after {
    transform: rotate(${({ $open }) => ($open ? 0 : 90)}deg);
  }
`;

const Answer = styled.p`
  padding: 0 48px ${({ theme }) => theme.space[5]}px 0;
  font-size: 16px;
  line-height: 1.55;
  color: ${({ theme }) => theme.color.textSecondary};
`;
