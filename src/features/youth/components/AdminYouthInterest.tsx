'use client';

/**
 * `/admin/youth-interest` — the four Future Entrepreneurs interest lists (Phase 8A).
 *
 * Adults' contact details only. Work the list (mark contacted / closed) and remove anyone who asks.
 * There is nothing to approve here: the program itself is not open.
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { Select } from '@/components/primitives/Select';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';

type Role = 'guardian' | 'supplier' | 'sponsor' | 'organisation';
type Status = 'new' | 'contacted' | 'closed';

interface Entry {
  id: string;
  role: Role;
  name: string;
  email: string;
  zip: string | null;
  organisationName: string | null;
  organisationType: string | null;
  productCategories: string[];
  sponsorLevel: string | null;
  message: string | null;
  status: Status;
  createdAt: string | null;
}

const ROLE_LABEL: Record<Role, string> = {
  guardian: 'Parents and guardians',
  supplier: 'Suppliers',
  sponsor: 'Sponsors',
  organisation: 'Schools and organisations',
};

export function AdminYouthInterest() {
  const qc = useQueryClient();
  const { show } = useToast();
  const [role, setRole] = useState<Role | ''>('');
  const [status, setStatus] = useState<Status | ''>('new');
  const key = ['admin', 'youth-interests', role, status];
  const { data, isLoading, isError } = useQuery({
    queryKey: key,
    queryFn: () =>
      api.get<{ counts: Partial<Record<Role, number>>; rows: Entry[] }>(endpoints.youth.adminInterests, {
        query: { role: role || undefined, status: status || undefined },
      }),
  });
  const setEntryStatus = useMutation({
    mutationFn: ({ id, next }: { id: string; next: Status }) => api.patch(endpoints.youth.adminInterest(id), { status: next }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'youth-interests'] }),
    onError: () => show('Couldn’t update that entry.', 'danger'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del(endpoints.youth.adminInterest(id)),
    onSuccess: () => {
      show('Removed from the list.', 'success');
      void qc.invalidateQueries({ queryKey: ['admin', 'youth-interests'] });
    },
    onError: () => show('Couldn’t remove that entry.', 'danger'),
  });

  return (
    <Page>
      <header>
        <h1>Future Entrepreneurs — interest lists</h1>
        <Muted>
          The program is not open. Reply with information only; don’t enrol anyone or ask for details about a child.
        </Muted>
      </header>

      {data ? (
        <Counts>
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <li key={r}>
              <b className="tnum">{(data.counts[r] ?? 0).toLocaleString('en-US')}</b> {ROLE_LABEL[r]}
            </li>
          ))}
        </Counts>
      ) : null}

      <Filters>
        <Select
          label="List"
          value={role}
          onChange={(e) => setRole(e.target.value as Role | '')}
          options={[{ value: '', label: 'All lists' }, ...(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))]}
        />
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as Status | '')}
          options={[
            { value: '', label: 'Any status' },
            { value: 'new', label: 'New' },
            { value: 'contacted', label: 'Contacted' },
            { value: 'closed', label: 'Closed' },
          ]}
        />
      </Filters>

      {isLoading ? <Skeleton $h="120px" /> : null}
      {isError ? <Banner tone="danger">The lists couldn’t load.</Banner> : null}
      {data && data.rows.length === 0 ? <Muted>Nobody here yet.</Muted> : null}

      <List>
        {(data?.rows ?? []).map((e) => (
          <Row key={e.id}>
            <div>
              <strong>
                {e.name}
                {e.organisationName ? ` · ${e.organisationName}` : ''}
              </strong>
              <Muted>
                {ROLE_LABEL[e.role]} · <a href={`mailto:${e.email}`}>{e.email}</a>
                {e.zip ? ` · ${e.zip}` : ''}
                {e.organisationType ? ` · ${e.organisationType.replace('_', ' ')}` : ''}
                {e.sponsorLevel ? ` · level: ${e.sponsorLevel.replace(/_/g, ' ')}` : ''}
                {e.productCategories.length ? ` · ${e.productCategories.join(', ').replace(/_/g, ' ')}` : ''}
                {e.createdAt ? ` · ${new Date(e.createdAt).toLocaleDateString('en-US')}` : ''}
              </Muted>
              {e.message ? <Muted>“{e.message}”</Muted> : null}
            </div>
            <Actions>
              {e.status !== 'contacted' ? (
                <Button size="compact" onClick={() => setEntryStatus.mutate({ id: e.id, next: 'contacted' })}>
                  Mark contacted
                </Button>
              ) : null}
              {e.status !== 'closed' ? (
                <Button size="compact" variant="secondary" onClick={() => setEntryStatus.mutate({ id: e.id, next: 'closed' })}>
                  Close
                </Button>
              ) : null}
              <Button
                size="compact"
                variant="tertiary"
                onClick={() => {
                  if (window.confirm(`Remove ${e.name} from the list permanently?`)) remove.mutate(e.id);
                }}
              >
                Remove
              </Button>
            </Actions>
          </Row>
        ))}
      </List>
    </Page>
  );
}

const Page = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[4]}px;
  h1 {
    font-size: 24px;
  }
  a {
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const Muted = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
  overflow-wrap: anywhere;
`;

const Counts = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  li {
    padding: 8px 12px;
    border-radius: ${({ theme }) => theme.radius.card}px;
    background: ${({ theme }) => theme.color.surfaceRaised};
    border: 1px solid ${({ theme }) => theme.color.line};
    font-size: 14px;
  }
`;

const Filters = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  @media (min-width: 640px) {
    grid-template-columns: 240px 240px;
  }
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const Row = styled.li`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  @media (min-width: 720px) {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[2]}px;
`;
