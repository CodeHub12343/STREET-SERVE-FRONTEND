'use client';

/** The last band: the street plan laid out to the horizon, tipping up as you reach the end. */
import { useRef } from 'react';
import styled from 'styled-components';
import { track } from '../analytics';
import { ConversionCta } from '../components/ConversionCta';
import { CtaLink } from '../components/CtaLink';
import { finalCta } from '../content';
import { marketingConfig } from '../marketing.config';
import { clamp, useScrollRect } from './kit/hooks';
import { display, Wrap } from './kit/type';
import { MiniMap } from './Screens';
import { paint } from './palette';

export function Closing() {
  const root = useRef<HTMLElement>(null);
  useScrollRect(root, (rect, vh) => {
    root.current?.style.setProperty('--in', clamp((vh - rect.top) / vh).toFixed(3));
  });
  return (
    <Section id="cta" ref={root} aria-labelledby="cta-title">
      <Horizon aria-hidden>
        <MiniMap dark />
      </Horizon>
      <Words>
        <Title id="cta-title">{finalCta.title}</Title>
        <p>{finalCta.support}</p>
        <Ctas>
          <ConversionCta source="final-cta" $variant="primary">
            {finalCta.ctaPrimary}
          </ConversionCta>
          <CtaLink
            href={marketingConfig.demoHref}
            $variant="secondary"
            onClick={() => track('demo_enter', { source: 'final-cta' })}
          >
            Open the live map
          </CtaLink>
        </Ctas>
        <small>{finalCta.footnote}</small>
      </Words>
    </Section>
  );
}

const Section = styled.section`
  --in: 1;
  position: relative;
  overflow: clip;
  scroll-margin-top: 56px;
  min-height: 640px;
  padding: 88px 0 280px;
  perspective: 700px;
  background: ${paint.navy};
  color: ${paint.white};
  ${({ theme }) => theme.media.md} {
    padding: 130px 0 340px;
  }
`;

const Horizon = styled.div`
  position: absolute;
  left: -45%;
  right: -45%;
  bottom: -90px;
  height: 560px;
  transform-origin: 50% 100%;
  transform: rotateX(calc(30deg + var(--in) * 34deg));
  mask-image: linear-gradient(transparent 4%, #000 62%);
  svg {
    height: 100%;
  }
`;

const Words = styled(Wrap)`
  position: relative;
  display: grid;
  gap: 18px;
  p {
    max-width: 40ch;
    font-size: 18px;
    line-height: 1.5;
    color: ${paint.mist};
  }
  small {
    font-size: 14px;
    color: ${paint.mist};
  }
`;

const Title = styled.h2`
  ${display}
  font-size: clamp(46px, 13vw, 112px);
  line-height: 0.96;
  text-wrap: balance;
`;

const Ctas = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  a,
  button {
    height: 52px;
    padding: 0 26px;
    border-radius: 99px;
  }
  a:last-child {
    color: ${paint.white};
    border-color: rgba(255, 255, 255, 0.6);
  }
`;
