import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Package } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '@/test/test-utils';
import { EmptyState } from './EmptyState';

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.tsx') && !p.includes('.test.')) out.push(p);
  }
  return out;
}

describe('icons are drawn, never emoji (§4.3)', () => {
  it('no component passes a string as an icon', () => {
    const offenders: string[] = [];
    for (const file of walk(join(process.cwd(), 'src'))) {
      for (const m of readFileSync(file, 'utf8').matchAll(/\bicon="([^"]*)"/g)) {
        offenders.push(`${file.replace(process.cwd(), '')}: icon="${m[1]}"`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('a drawn icon renders as an svg with real geometry', () => {
    const { container } = renderWithTheme(
      <EmptyState icon={<Package size={28} strokeWidth={1.75} />} title="Nothing here" />,
    );
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg!.querySelectorAll('path, circle, rect, line, polyline, polygon').length).toBeGreaterThan(0);
  });

  it('a stray emoji string is dropped, not shown as a possibly-broken glyph', () => {
    const { container } = renderWithTheme(<EmptyState icon="🦄" title="Nothing here" />);
    expect(container.textContent).not.toContain('🦄');
    expect(container.querySelector('svg')).toBeNull();
  });
});
