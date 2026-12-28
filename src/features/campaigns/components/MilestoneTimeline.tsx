'use client';

/**
 * "The Road to June 2027" — the campaign milestones, as an admin has recorded them. A milestone is
 * shown as done only when an admin has marked it done; nothing is ticked by default.
 */
import styled from 'styled-components';
import { Check, Circle } from 'lucide-react';
import type { CampaignMilestone } from '../campaigns.api';

export function MilestoneTimeline({ milestones }: { milestones: CampaignMilestone[] }) {
  if (!milestones.length) return null;
  return (
    <List>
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
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
`;

const Step = styled.li`
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: ${({ theme }) => theme.space[3]}px;
  align-items: start;
`;

const Dot = styled.span`
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid ${({ theme }) => theme.color.line2};
  color: ${({ theme }) => theme.color.textSecondary};
  svg {
    flex: none;
  }
  li[data-done='true'] & {
    border-color: ${({ theme }) => theme.color.statusLive};
    background: ${({ theme }) => theme.color.statusLive};
    color: #fff;
  }
`;

const Title = styled.p`
  font-size: 15px;
  font-weight: 700;
`;

const Sub = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
