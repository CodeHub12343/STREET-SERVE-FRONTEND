'use client';

/**
 * `/ice-cream-giveaway/pass/[code]` — the link in the registration email/text. Shows the pass QR
 * with the first name only: the code in the URL is the secret, and the page is shown at a serving
 * window, so nothing more personal belongs on it.
 */
import Link from 'next/link';
import styled from 'styled-components';
import { Skeleton } from '@/components/feedback/Skeleton';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { usePass } from '../campaigns.api';
import { PassQr } from './PassQr';

export function PassPage({ code }: { code: string }) {
  const { data, isLoading, isError } = usePass(code);
  return (
    <Wrap>
      {isLoading ? (
        <Skeleton $h="360px" $radius={16} />
      ) : isError || !data ? (
        <Missing>
          <h1>Pass not found</h1>
          <p>
            Check the link in your message, or <Link href="/ice-cream-giveaway#register">register again</Link>{' '}
            with the same details to look yourself up.
          </p>
        </Missing>
      ) : (
        <Card>
          <Top>
            <p>{data.campaignName}</p>
            <h1>{data.firstName}’s giveaway pass</h1>
          </Top>
          <Scan>
            <PassQr value={data.passQr} code={data.passCode} size={280} />
            <p>Show this at a participating truck during a giveaway event. One free ice cream per pass per event.</p>
          </Scan>
        </Card>
      )}
      {data ? (
        <After>
          <Link href="/ice-cream-giveaway">See giveaway dates</Link>
          <p>{data.disclaimer}</p>
        </After>
      ) : null}
    </Wrap>
  );
}

const Wrap = styled.div`
  max-width: 480px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[5]}px ${({ theme }) => theme.space[4]}px;
`;

/** One tall ticket: name above the tear line, code below it, sized to fill a phone. */
const Card = styled.article`
  overflow: hidden;
  border-radius: 30px;
  background: ${paint.pink};
  color: ${paint.ink};
  --pass-code: ${paint.ink};
  --tear: 148px;
  mask:
    radial-gradient(circle 13px at 0 var(--tear), transparent 98%, #000) left / 51% 100% no-repeat,
    radial-gradient(circle 13px at 100% var(--tear), transparent 98%, #000) right / 51% 100% no-repeat;
`;

const Top = styled.header`
  display: grid;
  align-content: center;
  gap: 8px;
  height: 148px;
  padding: 0 24px;
  border-bottom: 2px dashed ${paint.ink};
  p {
    font-size: 15px;
    font-weight: 700;
  }
  h1 {
    ${display}
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    font-size: clamp(28px, 8vw, 36px);
    overflow-wrap: anywhere;
  }
`;

const Scan = styled.div`
  display: grid;
  gap: 20px;
  padding: 28px 24px 30px;
  text-align: center;
  > p {
    font-size: 16px;
    line-height: 1.4;
    font-weight: 600;
    text-wrap: balance;
  }
`;

const Missing = styled.div`
  display: grid;
  gap: 14px;
  padding: 48px 0;
  font-size: 17px;
  line-height: 1.5;
  h1 {
    ${display}
    font-size: 44px;
  }
  a {
    font-weight: 700;
    text-decoration: underline;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const After = styled.div`
  display: grid;
  gap: 16px;
  padding: 24px 4px 0;
  font-size: 13px;
  line-height: 1.5;
  color: ${({ theme }) => theme.color.textSecondary};
  a {
    font-size: 17px;
    font-weight: 700;
    text-decoration: underline;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;
