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
import { useState } from 'react';
import styled from 'styled-components';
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
  const [group, setGroup] = useState(1);
  const [failed, setFailed] = useState<Pending | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger' | 'warning'; text: string } | null>(null);

  async function send(p: Pending) {
    setMessage(null);
    try {
      const r = await redeem.mutateAsync(p);
      setFailed(null);
      setGroup(1);
      setMessage({
        tone: 'success',
        text: r.replayed
          ? 'Already counted — that tap went through the first time.'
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
        setMessage({ tone: 'warning', text: 'Not sent — check your connection and tap Retry. It will only count once.' });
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
        <div>
          <Big className="tnum" data-testid="truck-tally">
            {tally.data ? tally.data.truckTotal.toLocaleString('en-US') : '—'}
          </Big>
          <small>given by your truck</small>
        </div>
        {remaining != null ? (
          <div>
            <Big className="tnum">{remaining.toLocaleString('en-US')}</Big>
            <small>left at this event (at open)</small>
          </div>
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
          <PlusOne
            type="button"
            disabled={!live || redeem.isPending}
            onClick={() => void send({ tapId: newTapId(), ...(group > 1 ? { quantity: group } : {}) })}
            data-testid="plus-one"
          >
            <Plus size={36} aria-hidden />
            {group > 1 ? `+${group} walk-ups` : '+1 walk-up'}
          </PlusOne>
          <Group aria-label="Group size">
            <Button variant="secondary" size="compact" aria-label="Fewer" disabled={group <= 1} onClick={() => setGroup((g) => g - 1)}>
              <Minus size={16} aria-hidden />
            </Button>
            <span className="tnum">Group of {group}</span>
            <Button variant="secondary" size="compact" aria-label="More" disabled={group >= 10} onClick={() => setGroup((g) => g + 1)}>
              <Plus size={16} aria-hidden />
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
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 2px solid ${({ theme }) => theme.color.accentPrimary};
`;

const Head = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
  h2 {
    font-size: 18px;
  }
`;

const Sub = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Tally = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: ${({ theme }) => theme.space[2]}px;
  > div {
    display: grid;
    padding: ${({ theme }) => theme.space[3]}px;
    border-radius: ${({ theme }) => theme.radius.card}px;
    background: ${({ theme }) => theme.color.surfaceRaised2};
  }
  small {
    font-size: 12px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Big = styled.span`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: 34px;
  font-weight: 800;
`;

const PlusOne = styled.button`
  display: grid;
  justify-items: center;
  gap: 4px;
  min-height: 140px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.accentPrimary};
  color: #fff;
  font-size: 24px;
  font-weight: 800;
  align-content: center;
  cursor: pointer;
  touch-action: manipulation;
  svg {
    flex: none;
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  &:active:not(:disabled) {
    transform: scale(0.98);
  }
`;

const Group = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space[3]}px;
  font-size: 15px;
  font-weight: 600;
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
