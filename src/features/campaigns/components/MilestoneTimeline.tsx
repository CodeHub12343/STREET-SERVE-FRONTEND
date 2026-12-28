'use client';

/**
 * "The Road to June 2027" — the campaign milestones, as an admin has recorded them. A milestone is
 * shown as done only when an admin has marked it done; nothing is ticked by default. The lit part of
 * the road follows the reader's scroll and is only decoration: ticks alone mean "done".
 */
import { useRef } from 'react';
import styled from 'styled-components';
import { Check, Circle } from 'lucide-react';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { paint } from '@/features/marketing/landing/palette';
import type { CampaignMilestone } from '../campaigns.api';

export function MilestoneTimeline({ milestones }: { milestones: CampaignMilestone[] }) {
  const road = useRef<HTMLOListElement>(null);
  useScrollRect(road, (rect, vh) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    road.current?.style.setProperty('--lit', String(clamp((vh * 0.6 - rect.top) / rect.height)));
  });
  if (!milestones.length) return null;
  return (
    <List ref={road}>
      {milestones.map((m) => {
        const done = Boolean(m.completedAt);
        return (
          <Step key={m.key} data-done={done}>
            <Dot aria-hidden>{done ? <Check size={14} /> : <Circle size={10} />}</Dot>
            <div>
              <Title>{m.title}</Title>
              <Sub>
                {done
                  ? `Done ${new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date(m.completedAt!))}`
                  : m.targetLabel
                    ? `Planned: ${m.targetLabel}`
                    : 'Planned'}
              </Sub>
            </div>
          </Step>
        );
      })}
    </List>
  );
}

const List = styled.ol`
  --lit: 1;
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 34px;
  /* The road: a dark lane, and the lit lane over it. */
  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 16px;
    bottom: 16px;
    left: 16px;
    width: 4px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.16);
  }
  &::after {
    background: ${paint.ember};
    transform-origin: top;
    transform: scaleY(var(--lit));
  }
`;

const Step = styled.li`
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
`;

const Dot = styled.span`
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 3px solid ${paint.mist};
  background: ${paint.navy};
  color: ${paint.mist};
  svg {
    flex: none;
  }
  li[data-done='true'] & {
    border-color: ${paint.mint};
    background: ${paint.mint};
    color: ${paint.ink};
  }
`;

const Title = styled.p`
  max-width: 34ch;
  font-size: 19px;
  line-height: 1.3;
  font-weight: 700;
`;

const Sub = styled.p`
  margin-top: 4px;
  font-size: 15px;
  color: ${paint.mist};
`;
