'use client';

/**
 * Header theme toggle (master spec §4.3). It was buried in Settings and the marketing footer, so
 * a visitor who found the site too dark had no visible way to change it.
 *
 * Flips between the two concrete modes and stores the choice. The fuller three-way choice
 * (including "follow my phone") stays in Settings and the footer.
 */
import styled, { useTheme } from 'styled-components';
import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/stores/theme.store';

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const setPreference = useThemeStore((s) => s.setPreference);
  const isDark = theme.mode === 'dark';
  const next = isDark ? 'light' : 'dark';
  return (
    <Button
      type="button"
      className={className}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => setPreference(next)}
    >
      {isDark ? (
        <Sun size={18} strokeWidth={1.75} aria-hidden focusable={false} />
      ) : (
        <Moon size={18} strokeWidth={1.75} aria-hidden focusable={false} />
      )}
    </Button>
  );
}

const Button = styled.button`
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  border: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.surfaceRaised};
  color: ${({ theme }) => theme.color.textSecondary};
  cursor: pointer;
  transition:
    color ${({ theme }) => theme.motion.micro}ms,
    border-color ${({ theme }) => theme.motion.micro}ms;

  &:hover {
    color: ${({ theme }) => theme.color.textPrimary};
    border-color: ${({ theme }) => theme.color.line2};
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.accentSecondary};
    outline-offset: 2px;
  }
`;
