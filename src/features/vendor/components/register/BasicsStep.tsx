'use client';

/**
 * V-01b — name, logo, operating hours, and service area.
 *
 * Two of these were broken before BP-3: hours existed in the database with no UI anywhere, and
 * the old step 2 collected a free-text "service area" that had no backend field and was silently
 * discarded. Both now persist (verified by re-reading GET /businesses/:id).
 *
 * The area control is a radius picker over the vendor's own position, not a map gesture: a map is
 * a progressive enhancement, never a requirement to finish registering (a11y — there must always
 * be a non-map path).
 */
import { useState } from 'react';
import styled from 'styled-components';
import { MapPin, Loader2, Truck, Upload } from 'lucide-react';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { Input } from '@/components/primitives/Input';
import { Switch } from '@/components/primitives/Switch';
import { Button } from '@/components/primitives/Button';
import { Banner } from '@/components/feedback/Banner';
import { useToast } from '@/components/feedback/ToastProvider';
import { uploadImage } from '@/lib/upload';
import { requestPosition } from '@/lib/geo';
import { badHours, DAY_LABEL, RADIUS_OPTIONS, type HoursEntry } from '../../registration';

export interface BasicsStepProps {
  name: string;
  onName: (v: string) => void;
  logoUrl: string | undefined;
  onLogoUrl: (v: string | undefined) => void;
  hours: HoursEntry[];
  onHours: (v: HoursEntry[]) => void;
  center: [number, number] | undefined;
  onCenter: (v: [number, number] | undefined) => void;
  radiusM: number;
  onRadiusM: (v: number) => void;
  error?: string;
}

/** The open part of a day, as fractions of 24 hours. */
function span(h: HoursEntry): React.CSSProperties {
  const at = (t: string) => ((Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))) / 1440) * 100;
  return { left: `${at(h.open)}%`, width: `${at(h.close) - at(h.open)}%` };
}

export function BasicsStep({
  name,
  onName,
  logoUrl,
  onLogoUrl,
  hours,
  onHours,
  center,
  onCenter,
  radiusM,
  onRadiusM,
  error,
}: BasicsStepProps) {
  const { show } = useToast();
  const [locating, setLocating] = useState(false);
  const [uploading, setUploading] = useState(false);

  const first = hours[0];
  const dayEntry = (day: number) => hours.find((h) => h.day === day);

  const toggleDay = (day: number, on: boolean) => {
    onHours(
      on
        ? [...hours, { day, open: '09:00', close: '17:00' }].sort((a, b) => a.day - b.day)
        : hours.filter((h) => h.day !== day),
    );
  };

  const setTime = (day: number, field: 'open' | 'close', v: string) => {
    onHours(hours.map((h) => (h.day === day ? { ...h, [field]: v } : h)));
  };

  const locate = async () => {
    setLocating(true);
    try {
      // Accepts a recent cached fix before demanding a fresh one — see requestPosition().
      const pos = await requestPosition();
      onCenter([pos.coords.longitude, pos.coords.latitude]);
      show('Service area centred on your location', 'success');
    } catch (e) {
      /**
       * The error carries a `code` saying WHY, and collapsing all three into one message told a user
       * who had blocked the permission to "try again", which can never work — the browser will not
       * re-prompt once denied, so the button silently does nothing forever.
       *
       * 1 PERMISSION_DENIED · 2 POSITION_UNAVAILABLE · 3 TIMEOUT.
       */
      const code = (e as GeolocationPositionError | undefined)?.code;
      const message =
        code === 1
          ? 'Location is blocked for this site. Allow it in your browser’s settings, or set your area later in settings.'
          : code === 3
            ? 'Finding your location took too long — this often means no GPS signal indoors. Try near a window or outside, or set your area later in settings.'
            : 'We couldn’t get your location. You can set this later in settings.';
      show(message, 'warning');
    } finally {
      setLocating(false);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadImage(file, 'business-logo');
      onLogoUrl(url);
      show('Logo uploaded', 'success');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Could not upload the logo', 'danger');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Wrap>
      <Input
        label="Business name"
        placeholder="Taco Loco"
        required
        value={name}
        error={error}
        onChange={(e) => onName(e.target.value)}
      />

      <Field>
        <FieldLabel>Logo</FieldLabel>
        <LogoRow>
          {logoUrl ? <LogoPreview src={logoUrl} alt="" /> : <LogoEmpty aria-hidden>
          <Truck size={22} />
        </LogoEmpty>}
          <HiddenInput
            id="logo-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <Button
            variant="secondary"
            loading={uploading}
            onClick={() => document.getElementById('logo-file')?.click()}
          >
            <Upload size={14} /> {logoUrl ? 'Replace' : 'Add a photo'}
          </Button>
        </LogoRow>
        <Hint>This is your pin on the map. You can add it later.</Hint>
      </Field>

      <Field>
        <FieldLabel>Opening hours</FieldLabel>
        <Days>
          {DAY_LABEL.map((label, day) => {
            const entry = dayEntry(day);
            return (
              <DayRow key={day}>
                <DayToggle>
                  <Switch
                    checked={Boolean(entry)}
                    label={label}
                    onChange={(on) => toggleDay(day, on)}
                  />
                  <DayName data-open={Boolean(entry)}>{label}</DayName>
                </DayToggle>
                {entry ? (
                  <Times>
                    <TimeInput
                      type="time"
                      aria-label={`${label} opening time`}
                      value={entry.open}
                      onChange={(e) => setTime(day, 'open', e.target.value)}
                    />
                    <span aria-hidden>–</span>
                    <TimeInput
                      type="time"
                      aria-label={`${label} closing time`}
                      value={entry.close}
                      onChange={(e) => setTime(day, 'close', e.target.value)}
                    />
                  </Times>
                ) : (
                  <Closed>Closed</Closed>
                )}
                <DayBar aria-hidden>
                  {entry && !badHours(entry) ? <i style={span(entry)} /> : null}
                </DayBar>
                {entry && badHours(entry) ? (
                  <DayError role="alert">
                    Closing time must be later than opening. If you close after midnight, use 11:59 PM.
                  </DayError>
                ) : null}
              </DayRow>
            );
          })}
        </Days>
        {first && hours.some((h) => h.open !== first.open || h.close !== first.close) ? (
          <Button
            variant="secondary"
            onClick={() => onHours(hours.map((h) => ({ ...h, open: first.open, close: first.close })))}
          >
            Use {DAY_LABEL[first.day]}’s hours every open day
          </Button>
        ) : null}
      </Field>

      <Field>
        <FieldLabel>Where do you operate?</FieldLabel>
        <AreaRow>
          {/* `locate` is async; onClick expects void. `void` discards the promise explicitly —
              rejections are already handled inside locate(), so nothing is being swallowed here. */}
          <Button
            variant="secondary"
            loading={locating}
            onClick={() => void locate()}
          >
            {locating ? <Loader2 size={14} /> : <MapPin size={14} />}
            {center ? 'Update my location' : 'Use my location'}
          </Button>
          {center ? (
            <Located>
              Centred on {center[1].toFixed(3)}, {center[0].toFixed(3)}
            </Located>
          ) : null}
        </AreaRow>
        <Distances role="radiogroup" aria-label="How far do you travel?">
          {RADIUS_OPTIONS.map((r) => {
            const [far, where] = r.label.split(' — ');
            return (
              <button key={r.value} type="button" role="radio" aria-checked={radiusM === r.value} onClick={() => onRadiusM(r.value)}>
                <strong>{far}</strong>
                <span>{where}</span>
              </button>
            );
          })}
        </Distances>
        {!center ? (
          <Banner tone="info">
            Sharing your location helps customers nearby find you. You can skip it and set your area
            later in settings.
          </Banner>
        ) : null}
      </Field>
    </Wrap>
  );
}

const Wrap = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[5]}px;
  /**
   * Grid and flex children default to min-width: auto, which means "never shrink below your
   * intrinsic content width". One wide descendant (here, a row of time inputs) therefore widens
   * the whole column past the viewport instead of being constrained by it. min-width: 0 on the
   * containers is what actually lets the layout narrow — it is the fix for almost every mystery
   * horizontal scrollbar.
   */
  min-width: 0;
`;
const Field = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  gap: 12px;
  min-width: 0;
  > * {
    max-width: 100%;
  }
`;
const FieldLabel = styled.p`
  ${display}
  font-size: 28px;
`;
const Hint = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const LogoRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;
const LogoPreview = styled.img`
  width: 76px;
  height: 76px;
  border-radius: 50%;
  object-fit: cover;
`;
const LogoEmpty = styled.span`
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  color: ${({ theme }) => theme.color.textSecondary};
  background: ${({ theme }) => theme.color.surfaceRaised2};
`;
const HiddenInput = styled.input`
  display: none;
`;
const Days = styled.div`
  display: grid;
  width: 100%;
`;
const DayRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  min-width: 0;
  padding: 12px 0;
  & + & {
    border-top: 1px solid ${({ theme }) => theme.color.line};
  }
`;
const DayToggle = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
`;
const DayName = styled.span`
  ${display}
  width: 46px;
  font-size: 20px;
  color: ${({ theme }) => theme.color.textTertiary};
  &[data-open='true'] {
    color: ${({ theme }) => theme.color.textPrimary};
  }
`;
const Times = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: ${({ theme }) => theme.color.textSecondary};
  /* Not enough room beside the switch on a small phone: the pair takes its own line. */
  @media (max-width: 420px) {
    width: 100%;
  }
`;
const TimeInput = styled.input`
  height: 48px;
  padding: 0 10px;
  /* A time field has a wide intrinsic size; without this, two of them push the page off-screen. */
  min-width: 0;
  flex: 1 1 0;
  border-radius: 12px;
  border: 1px solid ${({ theme }) => theme.color.line2};
  background: ${({ theme }) => theme.color.surfaceRaised};
  color: ${({ theme }) => theme.color.textPrimary};
  color-scheme: ${({ theme }) => theme.mode};
  font: inherit;
  font-size: 16px;
`;
const Closed = styled.span`
  font-size: 15px;
  color: ${({ theme }) => theme.color.textTertiary};
`;
const DayError = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.statusDangerText};
`;
/** Midnight to midnight, with the open hours filled in. */
const DayBar = styled.div`
  position: relative;
  width: 100%;
  height: 10px;
  border-radius: 5px;
  background: ${({ theme }) => theme.color.line};
  overflow: hidden;
  i {
    position: absolute;
    inset-block: 0;
    border-radius: 5px;
    background: ${paint.brick};
    transition:
      left 260ms ${({ theme }) => theme.motion.easeOut},
      width 260ms ${({ theme }) => theme.motion.easeOut};
  }
`;
const Distances = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  width: 100%;
  button {
    display: grid;
    gap: 4px;
    align-content: start;
    min-height: 88px;
    padding: 14px;
    border: 0;
    border-radius: 18px;
    background: ${({ theme }) => theme.color.line};
    color: ${({ theme }) => theme.color.textPrimary};
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: transform 160ms ${({ theme }) => theme.motion.easeOut};
  }
  strong {
    ${display}
    font-size: 24px;
  }
  span {
    font-size: 14px;
    line-height: 1.3;
  }
  button[aria-checked='true'] {
    background: ${paint.brick};
    color: ${paint.white};
    transform: translateY(-3px);
    box-shadow: 0 5px 0 #7f2806;
  }
  button:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.textPrimary};
    outline-offset: 2px;
  }
`;
const AreaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;
const Located = styled.span`
  font-size: 14px;
  color: ${({ theme }) => theme.color.statusLive};
  font-weight: 650;
`;
