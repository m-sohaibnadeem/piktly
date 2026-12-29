import { useState } from 'react';
import { Portrait } from '~/components/portrait/portrait';
import { Table } from '~/components/table/table';
const ALL = [
  { id: 'a', name: 'Mara Lindt', from: 'Oslo', nights: 4, paid: 520 },
  { id: 'b', name: 'Theo Okafor', from: 'Accra', nights: 12, paid: 1380 },
  { id: 'c', name: 'June Park', from: 'Busan', nights: 1, paid: 190 },
  { id: 'd', name: 'Noor Haddad', from: 'Amman', nights: 7, paid: 840 },
  { id: 'e', name: 'Ivo Marek', from: 'Brno', nights: 3, paid: 1050 },
];
export default () => {
  const [rows, set] = useState(ALL);
  return (
    <Table
      label="Guests"
      rows={rows}
      rowName={(r) => r.name}
      defaultSort={{ by: 'paid', down: true }}
      columns={[
        {
          id: 'name',
          label: 'Guest',
          render: (r) => (
            <span className="guest">
              <span aria-hidden="true">
                <Portrait name={r.name} size={34} />
              </span>
              {r.name}
            </span>
          ),
        },
        { id: 'from', label: 'From' },
        { id: 'nights', label: 'Nights', end: true, amount: true },
        {
          id: 'paid',
          label: 'Paid',
          end: true,
          amount: true,
          render: (r) => `$${r.paid.toLocaleString('en')}`,
        },
      ]}
      actions={(ids, clear) => (
        <button
          type="button"
          className="pkm-pill"
          data-small
          data-quiet
          onClick={() => {
            set(rows.filter((r) => !ids.includes(r.id)));
            clear();
          }}
        >
          Say goodbye
        </button>
      )}
      empty={
        <button type="button" className="pkm-pill" onClick={() => set(ALL)}>
          Open the door again
        </button>
      }
    />
  );
};
