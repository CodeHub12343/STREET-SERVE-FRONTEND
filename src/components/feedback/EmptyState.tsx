'use client';

/**
 * EmptyState (docs/06 §1 "empty state as a sales tool") — always actionable, never a dead end.
 */
import type { ReactNode } from 'react';
import styled from 'styled-components';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  /**
   * Icons must be drawn (a lucide element), never emoji (MASTER spec §4.3, "icons should show").
   * Emoji render differently per platform and as empty boxes on some Android and Windows builds.
   * A string is dropped rather than shown; EmptyState.test.tsx fails if any call site passes one.
   */
  const drawn: ReactNode = typeof icon === 'string' ? null : icon;
  return (
    <Root>
      {drawn ? <Icon aria-hidden>{drawn}</Icon> : null}
      <Title>{title}</Title>
      {description ? <Desc>{description}</Desc> : null}
      {action ? <Action>{action}</Action> : null}
    </Root>
  );
}

const Root = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[7]}px ${({ theme }) => theme.space[5]}px;
  max-width: 420px;
  margin: 0 auto;
`;
const Icon = styled.div`
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  color: ${({ theme }) => theme.color.accentPrimaryText};
  background: ${({ theme }) => theme.color.surfaceRaised2};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
`;
const Title = styled.h3`
  font-size: 18px;
`;
const Desc = styled.p`
  color: ${({ theme }) => theme.color.textSecondary};
  font-size: 14px;
`;
const Action = styled.div`
  margin-top: ${({ theme }) => theme.space[2]}px;
`;
