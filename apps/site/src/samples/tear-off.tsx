import { TearOff } from '~/components/tear-off/tear-off';
export default () => (
  <div className="center">
    <TearOff
      label="Evenings at the press"
      days={[
        { date: '2027-01-14', title: 'Ines Duarte reads, slowly', text: '19:30, in the workshop' },
        { date: '2027-01-23', title: 'Marble your own paper', text: '10:00, at the trays' },
        { date: '2027-02-07', title: 'Sewing on a Sunday', text: '14:00, at the long table' },
        { date: '2027-03-06', title: 'The open door', text: 'all day, everywhere' },
        { date: '2027-04-04', title: 'Nothing at all', text: 'We are asleep' },
      ]}
    />
  </div>
);
