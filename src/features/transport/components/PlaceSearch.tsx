'use client';

/**
 * Address search for pickup and drop-off, using Mapbox geocoding with the public token the map
 * already uses. Without a token it says so — it never guesses a location.
 */
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { MapPin } from 'lucide-react';
import { Input } from '@/components/primitives/Input';
import { env } from '@/lib/env';
import type { Point } from '../transport.api';

export interface Place extends Point {
  label: string;
}

interface Props {
  label: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
  near: Point | null;
}

export function PlaceSearch({ label, value, onChange, near }: Props) {
  const [q, setQ] = useState(value?.label ?? '');
  const [results, setResults] = useState<Place[]>([]);
  const [failed, setFailed] = useState(false);
  const token = env.mapboxToken;

  // A place set from outside (the passenger's own location) shows in the field too.
  useEffect(() => {
    if (value) setQ(value.label);
  }, [value]);

  useEffect(() => {
    if (!token || q.trim().length < 3 || q === value?.label) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      const prox = near ? `&proximity=${near.lng},${near.lat}` : '';
      fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q.trim())}.json?autocomplete=true&limit=5&types=address,poi,place${prox}&access_token=${token}`,
        { signal: ctrl.signal },
      )
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((body: { features?: { place_name: string; center: [number, number] }[] }) => {
          setFailed(false);
          setResults((body.features ?? []).map((f) => ({ label: f.place_name, lng: f.center[0], lat: f.center[1] })));
        })
        .catch((err: unknown) => {
          if ((err as { name?: string }).name !== 'AbortError') setFailed(true);
        });
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, near, token, value?.label]);

  if (!token) {
    return <Muted>{label}: address search is not set up on this site yet.</Muted>;
  }

  return (
    <Wrap>
      <Input
        label={label}
        value={q}
        leadingIcon={<MapPin size={16} />}
        autoComplete="off"
        onChange={(e) => {
          setQ(e.target.value);
          if (value) onChange(null);
        }}
        error={failed ? 'Address search is unavailable right now.' : undefined}
      />
      {results.length ? (
        <Results role="listbox" aria-label={`${label} suggestions`}>
          {results.map((r) => (
            <li key={`${r.lng},${r.lat}`}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  onChange(r);
                  setQ(r.label);
                  setResults([]);
                }}
              >
                {r.label}
              </button>
            </li>
          ))}
        </Results>
      ) : null}
    </Wrap>
  );
}

const Wrap = styled.div`
  position: relative;
  display: grid;
  gap: 4px;
`;
const Results = styled.ul`
  list-style: none;
  margin: 0;
  padding: 4px;
  display: grid;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  button {
    width: 100%;
    text-align: left;
    padding: 10px 12px;
    background: none;
    border: 0;
    border-radius: 8px;
    color: inherit;
    font: inherit;
    cursor: pointer;
    min-height: 44px;
  }
  button:hover,
  button:focus-visible {
    background: ${({ theme }) => theme.color.line};
  }
`;
const Muted = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.textSecondary};
  font-size: 14px;
`;
