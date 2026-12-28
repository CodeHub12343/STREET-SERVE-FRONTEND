/**
 * A ride receipt. Every line is its own row as the server computed it: fare, round-up, 7% fee,
 * voluntary contribution, card processing, net. Nothing is recombined or rounded here.
 */
import styled from 'styled-components';
import { formatCents } from '@/lib/money';
import type { ReceiptLine } from '../transport.api';

export function ReceiptView({ lines, totalCents, totalLabel }: { lines: ReceiptLine[]; totalCents?: number; totalLabel?: string }) {
  return (
    <Table>
      <tbody>
        {lines.map((l) => (
          <tr key={l.key} data-line={l.key}>
            <th scope="row">{l.label}</th>
            <td>{l.cents < 0 ? `−${formatCents(-l.cents)}` : formatCents(l.cents || 0)}</td>
          </tr>
        ))}
        {typeof totalCents === 'number' ? (
          <tr data-line="total">
            <th scope="row">{totalLabel ?? 'Total'}</th>
            <td>{formatCents(totalCents)}</td>
          </tr>
        ) : null}
      </tbody>
    </Table>
  );
}

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 16px;
  th {
    text-align: left;
    font-weight: 400;
    color: ${({ theme }) => theme.color.textSecondary};
    padding: 10px 0;
  }
  td {
    text-align: right;
    font-variant-numeric: tabular-nums;
    padding: 10px 0;
    white-space: nowrap;
  }
  tr + tr {
    border-top: 1px solid ${({ theme }) => theme.color.line};
  }
  tr[data-line='total'] th,
  tr[data-line='total'] td,
  tr[data-line='driver_net'] th,
  tr[data-line='driver_net'] td {
    font-size: 19px;
    font-weight: 750;
    color: ${({ theme }) => theme.color.textPrimary};
  }
`;
