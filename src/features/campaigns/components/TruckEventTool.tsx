'use client';

/**
 * The truck's giveaway tool, used at the serving window during a live event.
 *
 * Built for one hand, bright sun, and a bad connection:
 *   • one big "+1 walk-up" button; a "Scan pass" camera view; a "Type code" fallback;
 *   • every tap carries a client-made `tapId`. If the request fails, the SAME tap is retried with
 *     the same id, so a flaky connection can never count one ice cream twice;
 *   • "Undo" on the newest tap, for five minutes (the server enforces the window).
 *
 * The tally shown is this truck's own standing count from the server, not a local counter, so it
 * cannot drift from what the dashboard shows.
 */
import { useState, type CSSProperties } from 'react';
import styled, { keyframes } from 'styled-components';
import { Minus, Plus, QrCode, Undo2, X } from 'lucide-react';
import { QRScanner } from '@/components/media/QRScanner';
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { AppApiError } from '@/lib/api/errors';
import {
  newTapId,
  useRedeem,
  useTruckTally,
  useVoidRedemption,
  type MyCampaignEvent,
} from '../campaigns.api';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { formatEventWindow } from '../format';

const UNDO_WINDOW_MS = 5 * 60_000;

type Pending = { tapId: string; passCode?: string; quantity?: number };

export function TruckEventTool({
  event,
  truckId,
  truckName,
  onClose,
}: {
  event: MyCampaignEvent;
  truckId: string;
  truckName: string;
  onClose: () => void;
}) {
  const tally = useTruckTally(event.id, truckId);
  const redeem = useRedeem(event.id, truckId);
  const undo = useVoidRedemption(event.id, truckId);
  const [mode, setMode] = useState<'tap' | 'scan' | 'type'>('tap');
  const [typed, setTyped] = useState('');
  /** Bumped on every accepted tap; restarts the ripple. */
  const [counted, setCounted] = useState(0);
  const [group, setGroup] = useState(1);
  const [failed, setFailed] = useState<Pending | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger' | 'warning'; text: string } | null>(null);

  async function send(p: Pending) {
    setMessage(null);
    try {
      const r = await redeem.mutateAsync(p);
      setFailed(null);
      setGroup(1);
      setCounted((n) => n + 1);
      // A buzz confirms the tap to someone looking at the queue, not the phone.
      navigator.vibrate?.(r.replayed ? [20, 60, 20] : 35);
      setMessage({
        tone: 'success',
        text: r.replayed
          ? 'Already counted. That tap went through the first time.'
          : r.redemption.withPass
            ? 'Pass accepted. Enjoy!'
            : `Counted ${r.redemption.quantity} free ice cream${r.redemption.quantity > 1 ? 's' : ''}.`,
      });
    } catch (err) {
      if (err instanceof AppApiError && err.status > 0 && err.status < 500 && err.status !== 429) {
        // The server answered and said no: a retry would get the same answer.
        setFailed(null);
        setMessage({
          tone: 'danger',
          text:
            err.status === 409
              ? 'This pass has already been used at this event.'
              : err.status === 404
                ? 'That pass code wasn’t found. Check it and try again, or serve as a walk-up.'
                : err.message,
        });
      } else {
        setFailed(p);
        setMessage({ tone: 'warning', text: 'Not sent. Check your connection and tap Retry. It will only count once.' });
      }
    }
  }

  const latest = tally.data?.recent.find((r) => !r.voided);
  const canUndo = latest && Date.now() - new Date(latest.recordedAt).getTime() < UNDO_WINDOW_MS;
  const remaining = event.remaining;
  const live = event.status === 'live';

  return (
    <Wrap aria-labelledby="tool-title">
      <Head>
        <div>
          <h2 id="tool-title">{event.title}</h2>
          <Sub>
            {truckName} · {event.areaLabel} · {formatEventWindow(event.startsAt, event.endsAt)}
          </Sub>
        </div>
        <Button variant="tertiary" size="compact" onClick={onClose} aria-label="Close giveaway tool">
          <X size={18} aria-hidden />
        </Button>
      </Head>

      <Tally>
        <p>
          <Big className="tnum" data-testid="truck-tally">
            {tally.data ? tally.data.truckTotal.toLocaleString('en-US') : '–'}
          </Big>
          given by your truck
        </p>
        {remaining != null ? (
          <p>
            <Big className="tnum" data-testid="event-left">
              {remaining.toLocaleString('en-US')}
            </Big>
            left at this event
          </p>
        ) : null}
      </Tally>

      {!live ? (
        <Banner tone="info">
          {event.status === 'scheduled'
            ? 'This event hasn’t opened yet. The buttons work once it is live.'
            : 'This event has ended.'}
        </Banner>
      ) : null}

      {message ? <Banner tone={message.tone}>{message.text}</Banner> : null}

      {failed ? (
        <Button fullWidth onClick={() => void send(failed)} loading={redeem.isPending}>
          Retry the last tap
        </Button>
      ) : mode === 'scan' ? (
        <div>
          <QRScanner
            expectedCode="ssgp1.DEMO000000"
            onScan={(code) => {
              setMode('tap');
              void send({ tapId: newTapId(), passCode: code });
            }}
          />
          <Button variant="secondary" fullWidth onClick={() => setMode('tap')}>
            Cancel scan
          </Button>
        </div>
      ) : mode === 'type' ? (
        <TypeRow
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim().length < 10) return;
            setMode('tap');
            void send({ tapId: newTapId(), passCode: typed.trim() });
            setTyped('');
          }}
        >
          <Input label="Pass code" autoCapitalize="characters" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} hint="10 letters and numbers, as printed under the QR." />
          <Button type="submit" disabled={typed.trim().length < 10 || !live}>
            Accept pass
          </Button>
          <Button type="button" variant="tertiary" onClick={() => setMode('tap')}>
            Cancel
          </Button>
        </TypeRow>
      ) : (
        <>
          <Dial style={{ '--left': event.capacity && remaining != null ? remaining / event.capacity : 1 } as CSSProperties}>
            {counted ? <Ripple key={counted} aria-hidden /> : null}
            <PlusOne
              type="button"
              disabled={!live || redeem.isPending}
              onClick={() => void send({ tapId: newTapId(), ...(group > 1 ? { quantity: group } : {}) })}
              data-testid="plus-one"
            >
              <b>+{group}</b>
              {group > 1 ? 'walk-ups' : 'walk-up'}
            </PlusOne>
          </Dial>
          <Group role="group" aria-label="Group size">
            <Button variant="secondary" aria-label="Fewer" disabled={group <= 1} onClick={() => setGroup((g) => g - 1)}>
              <Minus size={20} aria-hidden />
            </Button>
            <span className="tnum">Group of {group}</span>
            <Button variant="secondary" aria-label="More" disabled={group >= 10} onClick={() => setGroup((g) => g + 1)}>
              <Plus size={20} aria-hidden />
            </Button>
          </Group>
          <Row>
            <Button variant="secondary" disabled={!live} onClick={() => setMode('scan')}>
              <QrCode size={18} aria-hidden /> Scan pass
            </Button>
            <Button variant="secondary" disabled={!live} onClick={() => setMode('type')}>
              Type pass code
            </Button>
          </Row>
        </>
      )}

      {canUndo && latest ? (
        <Button
          variant="tertiary"
          onClick={() =>
            void undo
              .mutateAsync(latest.id)
              .then(() => setMessage({ tone: 'success', text: 'Undone.' }))
              .catch((err: unknown) =>
                setMessage({ tone: 'danger', text: err instanceof AppApiError ? err.message : 'Couldn’t undo that.' }),
              )
          }
          loading={undo.isPending}
        >
          <Undo2 size={16} aria-hidden /> Undo last ({latest.quantity}
          {latest.withPass ? ', pass' : ''})
        </Button>
      ) : null}
    </Wrap>
  );
}

const Wrap = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  max-width: 520px;
  margin: 0 auto;
`;

const Head = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 8px;
  h2 {
    ${display}
    font-size: 28px;
    overflow-wrap: anywhere;
  }
`;

const Sub = styled.p`
  margin-top: 6px;
  font-size: 15px;
  line-height: 1.4;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Tally = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 20px;
  p {
    display: grid;
    gap: 6px;
    font-size: 15px;
    font-weight: 600;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  p:nth-child(2) {
    text-align: right;
  }
`;

const Big = styled.span`
  ${display}
  font-size: clamp(56px, 18vw, 80px);
  line-height: 0.85;
  color: ${({ theme }) => theme.color.textPrimary};
`;

/** The button sits in a ring that empties as the event's supply is given out. */
const Dial = styled.div`
  position: relative;
  display: grid;
  place-items: center;
  justify-self: center;
  width: min(76vw, 320px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: conic-gradient(
    ${({ theme }) => theme.color.accentPrimary} calc(var(--left) * 360deg),
    ${({ theme }) => theme.color.surfaceRaised2} 0
  );
  &::before {
    content: '';
    position: absolute;
    inset: 12px;
    border-radius: 50%;
    background: ${({ theme }) => theme.color.surfaceBase};
  }
`;

const countRipple = keyframes`
  from {
    opacity: 0.8;
    transform: scale(0.9);
  }
  to {
    opacity: 0;
    transform: scale(1.16);
  }
`;

const Ripple = styled.span`
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 8px solid ${({ theme }) => theme.color.accentPrimary};
  opacity: 0;
  pointer-events: none;
  animation: ${countRipple} 620ms ease-out;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const PlusOne = styled.button`
  position: relative;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 8px;
  width: calc(100% - 44px);
  aspect-ratio: 1;
  border: 0;
  border-radius: 50%;
  background: ${paint.brick};
  color: ${paint.white};
  font-size: 22px;
  font-weight: 750;
  cursor: pointer;
  touch-action: manipulation;
  box-shadow:
    0 10px 0 #7f2806,
    0 30px 40px -18px rgba(70, 18, 8, 0.7);
  transition:
    transform 90ms ease-out,
    box-shadow 90ms ease-out;
  b {
    ${display}
    font-size: clamp(84px, 27vw, 116px);
    line-height: 0.8;
  }
  &:active:not(:disabled) {
    transform: translateY(8px);
    box-shadow:
      0 2px 0 #7f2806,
      0 14px 20px -12px rgba(70, 18, 8, 0.7);
  }
  &:disabled {
    cursor: not-allowed;
    filter: saturate(0.4) opacity(0.65);
  }
  &:focus-visible {
    outline: 4px solid ${({ theme }) => theme.color.textPrimary};
    outline-offset: 4px;
  }
`;

const Group = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space[3]}px;
  margin-top: 14px;
  font-size: 18px;
  font-weight: 700;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.space[2]}px;
`;

const TypeRow = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;
