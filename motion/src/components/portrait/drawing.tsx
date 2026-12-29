import { memo, useId } from 'react';
import { BROWS, GLASSES, MOUSTACHE, NOSE, mouth, parts, type Person } from './person';
import './portrait.css';

/** One of them, standing behind the line. What turns and what speaks is moved from outside. */
export const Portrait = memo(function Portrait({ person }: { person: Person }) {
  const id = useId();
  const item = parts(person);
  const lines = `url(#${id})`;

  const fill = (text = 'paper') =>
    text === 'ink' ? 'var(--_deep)' : text === 'lines' ? lines : 'var(--_fair)';

  const hair = fill(person.tone ?? item.tone);
  const cloth = person.cloth ?? 'paper';
  const dark = (person.tone ?? item.tone) === 'ink';

  return (
    <svg
      className="pkm-say-man"
      viewBox="0 0 100 113"
      aria-hidden="true"
      data-top={{ bun: 0, round: 3, scarf: 9 }[item.hair as string] ?? 12}
    >
      <defs>
        <pattern id={id} width="6" height="5" patternUnits="userSpaceOnUse">
          <rect width="6" height="5" fill="var(--_deep-lines)" stroke="none" />
          <path d="M0 2.5H6" strokeWidth="1.5" strokeLinecap="butt" />
        </pattern>
      </defs>
      {item.back && <path d={item.back} fill={hair} />}
      <path d={item.body} fill={fill(cloth)} />
      <path d="M42.5 60V73Q50 81 57.5 73V60Z" stroke="none" fill="var(--_skin)" />
      <path d="M42.5 63V73M57.5 73V63" />
      <path d={item.wear} />
      <g data-head="">
        {item.ears && <path d={item.ears} fill="var(--_skin)" />}
        <path d={item.head} fill="var(--_skin)" />
        {item.beard && <path d={item.beard} fill={fill(person.tone ?? 'ink')} />}
        <g data-face="" stroke="var(--_mark)">
          <path d={NOSE} fill="none" />
          <path data-brows="" d={BROWS} fill="none" />
          <path
            data-mouth=""
            d={mouth(0)}
            stroke={item.beard && (person.tone ?? 'ink') === 'ink' ? 'var(--_strand)' : undefined}
          />
          {person.moustache && <path d={MOUSTACHE} fill={hair} />}
          <g data-eyes="" fill="var(--_mark)" stroke="none">
            <ellipse cx="41" cy="43.5" rx="1.8" ry="1.9" />
            <ellipse cx="59" cy="43.5" rx="1.8" ry="1.9" />
          </g>
          {person.glasses && <path d={GLASSES} fill="none" />}
        </g>
        {item.front && <path data-front="" d={item.front} fill={hair} fillRule="evenodd" />}
        {item.lines && dark && (
          <path data-front="" d={item.lines} fill="none" stroke="var(--_strand)" strokeWidth="1.3" />
        )}
      </g>
    </svg>
  );
});
