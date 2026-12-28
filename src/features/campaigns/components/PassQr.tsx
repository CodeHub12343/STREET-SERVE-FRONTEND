'use client';

/**
 * A giveaway pass as a scannable QR plus the code in large type (a truck can type it if the camera
 * will not read the screen). Drawn black on white whatever the theme: it is read off a phone screen
 * across a serving window, often in bright sun.
 */
import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import styled from 'styled-components';

export function PassQr({ value, code, size = 240 }: { value: string; code: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    void QRCode.toCanvas(ref.current, value, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#FFFFFF' },
    });
  }, [value, size]);
  return (
    <Wrap>
      <Canvas ref={ref} role="img" aria-label={`Giveaway pass QR code for pass ${code}`} />
      <Code className="tnum" aria-label={`Pass code ${code.split('').join(' ')}`}>
        {code.slice(0, 5)}-{code.slice(5)}
      </Code>
    </Wrap>
  );
}

const Wrap = styled.figure`
  display: grid;
  justify-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  margin: 0;
`;

const Canvas = styled.canvas`
  border-radius: 12px;
  background: #fff;
  max-width: 100%;
  height: auto !important;
`;

const Code = styled.figcaption`
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--pass-code, ${({ theme }) => theme.color.textPrimary});
`;
