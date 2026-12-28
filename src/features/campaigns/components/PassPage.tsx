'use client';

/**
 * `/ice-cream-giveaway/pass/[code]` — the link in the registration email/text. Shows the pass QR
 * with the first name only: the code in the URL is the secret, and the page is shown at a serving
 * window, so nothing more personal belongs on it.
 */
import Link from 'next/link';
import styled from 'styled-components';
import { Skeleton } from '@/components/feedback/Skeleton';
import { usePass } from '../campaigns.api';
import { PassQr } from './PassQr';

export function PassPage({ code }: { code: string }) {
  const { data, isLoading, isError } = usePass(code);
  return (
    <Wrap>
      {isLoading ? (
        <Skeleton $h="360px" $radius={16} />
      ) : isError || !data ? (
        <Card>
          <h1>Pass not found</h1>
          <p>
            Check the link in your message, or <Link href="/ice-cream-giveaway#register">register again</Link>{' '}
            — if you’re already registered we’ll re-send your pass.
          </p>
        </Card>
      ) : (
        <Card>
          <Eyebrow>{data.campaignName}</Eyebrow>
          <h1>{data.firstName}’s giveaway pass</h1>
          <p>Show this at a participating truck during a giveaway event. One free ice cream per pass per event.</p>
          <PassQr value={data.passQr} code={data.passCode} size={280} />
          <Link href="/ice-cream-giveaway">See giveaway dates</Link>
          <Small>{data.disclaimer}</Small>
        </Card>
      )}
    </Wrap>
  );
}

const Wrap = styled.div`
  max-width: 480px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[5]}px ${({ theme }) => theme.space[4]}px;
`;

const Card = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  justify-items: center;
  text-align: center;
  padding: ${({ theme }) => theme.space[5]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  h1 {
    font-size: 24px;
  }
  a {
    font-weight: 700;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const Eyebrow = styled.p`
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.accentPrimaryText};
`;

const Small = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
