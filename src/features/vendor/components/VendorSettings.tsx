'use client';

/**
 * V-08 Business settings (BP-4) — the post-registration home for the basics: logo, hours, service
 * area. Registration lets you skip these; this is where they land, and where the setup checklist
 * sends you.
 *
 * Reuses the registration BasicsStep so there is exactly one implementation of the hours editor
 * and the area picker — divergence between "set up" and "edit" is how these drift.
 */
import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { Button } from '@/components/primitives/Button';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { keys } from '@/lib/query/keys';
import { isMapDemo } from '@/lib/env';
import { AppApiError } from '@/lib/api/errors';
import { useVendorBusinessDetail } from '../hooks/useVendorBusinessDetail';
import { badHours, type HoursEntry } from '../registration';
import { BasicsStep } from './register/BasicsStep';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { HOME_CITIES } from '@/lib/seo/homeCities';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { paint } from '@/features/marketing/landing/palette';
import { Big, BigButton, bleed, Mid, NavyBand, Page, Stack } from '@/features/transport/components/parts';
import { Truck } from 'lucide-react';

/** Mirror of the backend's `SEO_RULES.minDescriptionChars`: shorter and search engines skip the profile. */
const LISTABLE_DESCRIPTION_CHARS = 40;
const DESCRIPTION_MAX = 2000;

export function VendorSettings({ businessId }: { businessId: string }) {
  const { show } = useToast();
  const qc = useQueryClient();
  const { data: business, isLoading, isError, refetch } = useVendorBusinessDetail(businessId);

  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | undefined>();
  const [hours, setHours] = useState<HoursEntry[]>([]);
  const [center, setCenter] = useState<[number, number] | undefined>();
  const [radiusM, setRadiusM] = useState(5000);
  const [description, setDescription] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [hydrated, setHydrated] = useState(false);

  // Seed the form from the server once, then leave the user's edits alone.
  useEffect(() => {
    if (!business || hydrated) return;
    setName(business.name);
    setLogoUrl(business.logoUrl ?? undefined);
    setHours(business.hours ?? []);
    setCenter(business.serviceArea ?? undefined);
    if (business.serviceRadiusM) setRadiusM(business.serviceRadiusM);
    setDescription(business.description ?? '');
    setHomeCity(business.homeCity ?? '');
    setHydrated(true);
  }, [business, hydrated]);

  /** What is on screen, against what was last loaded or saved: the save bar shows only when they differ. */
  const current = JSON.stringify({ name: name.trim(), logoUrl, hours: hours.map((h) => [h.day, h.open, h.close]), center, radiusM, description: description.trim(), homeCity });
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    if (hydrated) setSaved((v) => v ?? current);
  }, [hydrated, current]);
  const dirty = saved !== null && saved !== current;

  const save = useMutation({
    mutationFn: () => {
      if (isMapDemo) return Promise.resolve();
      /**
       * Send only the three fields an hours entry actually has.
       *
       * `hours` is seeded from the GET response, and the API used to include the Mongo `_id` of each
       * subdocument. Echoing the response back verbatim therefore hit the server's `.strict()`
       * update schema and failed every save with 400 "Unrecognized key(s) in object: '_id'". The
       * API no longer sends that id, but rebuilding the entries here means this screen cannot be
       * broken again by a field being added to the read model.
       */
      const cleanHours = hours.map((h) => ({ day: h.day, open: h.open, close: h.close }));
      const patch: Record<string, unknown> = {
        name: name.trim(),
        hours: cleanHours,
        description: description.trim(),
        homeCity: homeCity || null,
      };
      if (logoUrl) patch.logoUrl = logoUrl;
      if (center) {
        patch.serviceArea = center;
        patch.serviceRadiusM = radiusM;
      }
      return api.patch(endpoints.business(businessId).root, patch);
    },
    onMutate: () => current,
    onSuccess: (_data, _vars, sent) => {
      setSaved(sent);
      // The checklist derives from this record — re-read so completed items disappear at once.
      void qc.invalidateQueries({ queryKey: keys.vendorBusiness(businessId) });
      void qc.invalidateQueries({ queryKey: keys.myBusinesses });
      show('Settings saved', 'success');
    },
    onError: (e) =>
      show(e instanceof AppApiError ? e.message : 'Could not save your settings', 'danger'),
  });

  if (isError) {
    return (
      <Banner tone="danger" action={<Button size="compact" onClick={() => void refetch()}>Retry</Button>}>
        Your settings couldn’t load.
      </Banner>
    );
  }
  if (isLoading || !business) {
    return (
      <Page>
        <Skeleton $h="320px" $radius={24} />
      </Page>
    );
  }

  const chars = description.trim().length;

  return (
    <Page>
      <Hero>
        <Area logoUrl={logoUrl} radiusM={radiusM} located={Boolean(center)} />
        <Big as="h1">{name.trim() || 'Your business'}</Big>
      </Hero>

      <BasicsStep
        name={name}
        onName={setName}
        logoUrl={logoUrl}
        onLogoUrl={setLogoUrl}
        hours={hours}
        onHours={setHours}
        center={center}
        onCenter={setCenter}
        radiusM={radiusM}
        onRadiusM={setRadiusM}
      />

      <Stack as="section" $gap={16} aria-labelledby="found-h">
        <Mid id="found-h">Get found</Mid>
        <TextArea
          label="About your business"
          hint={
            chars < LISTABLE_DESCRIPTION_CHARS
              ? `Shown on your profile. ${LISTABLE_DESCRIPTION_CHARS - chars} more characters and search engines can list your page.`
              : 'Shown on your profile and in search results.'
          }
          value={description}
          maxLength={DESCRIPTION_MAX}
          rows={5}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Meter aria-hidden>
          <i style={{ width: `${Math.min(100, (chars / LISTABLE_DESCRIPTION_CHARS) * 100)}%` }} />
        </Meter>
        <Select
          label="Home city"
          hint="Where you usually trade. It puts you on that city’s StreetServes page; customers still see where you are live on the map."
          value={homeCity}
          onChange={(e) => setHomeCity(e.target.value)}
          options={[{ value: '', label: 'Not set' }, ...HOME_CITIES.map((c) => ({ value: c.slug, label: c.name }))]}
        />
      </Stack>

      <SaveBar $show={dirty || save.isPending}>
        <BigButton type="button" disabled={!dirty || !name.trim() || hours.some(badHours) || save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? 'Saving…' : 'Save changes'}
        </BigButton>
      </SaveBar>
    </Page>
  );
}

/** The pin standing in the middle of the ground it covers. The ring follows the distance chosen below. */
function Area({ logoUrl, radiusM, located }: { logoUrl: string | undefined; radiusM: number; located: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollRect(ref, (rect, vh) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    ref.current?.style.setProperty('--spin', `${clamp((vh - rect.top) / vh) * 50 - 40}deg`);
  });
  const size = radiusM <= 2000 ? 0.34 : radiusM <= 5000 ? 0.5 : radiusM <= 10000 ? 0.7 : 0.94;
  return (
    <Scene ref={ref} aria-hidden>
      <Ground>
        <Ring style={{ transform: `scale(${size})`, opacity: located ? 1 : 0.35 }} />
      </Ground>
      <Pin>
        <span>{logoUrl ? <img src={logoUrl} alt="" /> : <Truck size={34} />}</span>
      </Pin>
    </Scene>
  );
}

const Hero = styled(NavyBand)`
  padding-top: 0;
  overflow: clip;
  h1 {
    position: relative;
    z-index: 1;
  }
`;
const Scene = styled.div`
  position: relative;
  height: 280px;
  margin-bottom: -8px;
  perspective: 720px;
`;
const Ground = styled.div`
  position: absolute;
  left: 50%;
  top: -70px;
  width: 460px;
  height: 460px;
  margin-left: -230px;
  border-radius: 50%;
  background:
    linear-gradient(90deg, transparent 47%, #2f4470 47% 53%, transparent 53%),
    linear-gradient(transparent 47%, #2f4470 47% 53%, transparent 53%),
    repeating-linear-gradient(90deg, #24365e 0 5px, transparent 5px 46px),
    repeating-linear-gradient(#24365e 0 5px, transparent 5px 46px), ${paint.navyRaised};
  mask: radial-gradient(closest-side, #000 62%, transparent);
  transform: rotateX(62deg) rotateZ(var(--spin, -20deg));
`;
const Ring = styled.div`
  position: absolute;
  inset: 0;
  border: 7px solid ${paint.flame};
  border-radius: 50%;
  background: rgba(255, 107, 44, 0.2);
  transition: transform 420ms ${({ theme }) => theme.motion.easeOut};
`;
const Pin = styled.div`
  position: absolute;
  left: 50%;
  top: 50px;
  width: 84px;
  height: 104px;
  margin-left: -42px;
  filter: drop-shadow(0 14px 8px rgba(0, 0, 0, 0.4));
  &::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 30px;
    height: 30px;
    margin-left: -15px;
    background: ${paint.white};
    transform: rotate(45deg);
    border-radius: 4px;
  }
  span {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 84px;
    height: 84px;
    border: 6px solid ${paint.white};
    border-radius: 50%;
    background: ${paint.brick};
    color: ${paint.white};
    overflow: hidden;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;
const Meter = styled.div`
  height: 10px;
  border-radius: 5px;
  background: ${({ theme }) => theme.color.line};
  overflow: hidden;
  i {
    display: block;
    height: 100%;
    background: ${({ theme }) => theme.color.statusLive};
    transition: width 200ms ${({ theme }) => theme.motion.easeOut};
  }
`;
const SaveBar = styled.div<{ $show: boolean }>`
  ${bleed}
  position: sticky;
  bottom: 0;
  z-index: 5;
  padding-block: 12px 20px;
  background: ${({ theme }) => theme.color.surfaceBase};
  visibility: ${({ $show }) => ($show ? 'visible' : 'hidden')};
  transform: translateY(${({ $show }) => ($show ? 0 : '100%')});
  transition:
    transform 220ms ${({ theme }) => theme.motion.easeOut},
    visibility 220ms;
`;
