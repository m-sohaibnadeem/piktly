import { useState } from 'react';
import { MultiSelect, Select } from '../src/components/select/select';

const LANGUAGES = [
  'Dansk',
  'Deutsch',
  'English',
  'Español',
  'Français',
  'Italiano',
  'Nederlands',
  'Norsk',
  'Polski',
  'Português',
  'Suomi',
  'Svenska',
  'Türkçe',
];
const PLANS = [
  { value: 'free', label: 'Free', hint: 'One project' },
  { value: 'pro', label: 'Pro', hint: 'As many as you like' },
  { value: 'team', label: 'Team', hint: 'Shared with everyone' },
  { value: 'own', label: 'On your server', hint: 'Not ready yet', disabled: true },
];
const PLACES: [string, string[]][] = [
  [
    'Africa',
    [
      'Egypt',
      'Ethiopia',
      'Ghana',
      'Kenya',
      'Morocco',
      'Nigeria',
      'Senegal',
      'South Africa',
      'Tanzania',
      'Tunisia',
    ],
  ],
  [
    'Americas',
    [
      'Argentina',
      'Brazil',
      'Canada',
      'Chile',
      'Colombia',
      'Cuba',
      'Mexico',
      'Peru',
      'United States',
      'Uruguay',
    ],
  ],
  [
    'Asia',
    [
      'Bangladesh',
      'China',
      'India',
      'Indonesia',
      'Japan',
      'Malaysia',
      'Nepal',
      'Pakistan',
      'Philippines',
      'Saudi Arabia',
      'Singapore',
      'South Korea',
      'Sri Lanka',
      'Thailand',
      'Türkiye',
      'United Arab Emirates',
      'Vietnam',
    ],
  ],
  [
    'Europe',
    [
      'Austria',
      'Belgium',
      'Czechia',
      'Denmark',
      'Finland',
      'France',
      'Germany',
      'Greece',
      'Iceland',
      'Ireland',
      'Italy',
      'Netherlands',
      'Norway',
      'Poland',
      'Portugal',
      'Spain',
      'Sweden',
      'Switzerland',
      'Ukraine',
      'United Kingdom',
    ],
  ],
  ['Oceania', ['Australia', 'Fiji', 'New Zealand', 'Samoa']],
];
const COUNTRIES = PLACES.flatMap(([group, l]) =>
  l.map((c) => ({
    value: c,
    label: c,
    group,
    words: {
      'United States': 'USA America',
      'United Kingdom': 'UK Britain England',
      Netherlands: 'Holland',
      'United Arab Emirates': 'UAE',
    }[c],
  })),
);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function SelectDemo() {
  const [language, setLanguage] = useState('Français');
  return (
    <main className="steps days picks">
      <div>
        <span>Language</span>
        <Select label="Language" options={LANGUAGES} value={language} onChange={setLanguage} />
      </div>
      <div>
        <span>Plan</span>
        <Select label="Choose a plan" options={PLANS} />
      </div>
      <div>
        <span>Country</span>
        <Select label="Choose a country" options={COUNTRIES} filter full />
      </div>
      <div>
        <span>Days</span>
        <MultiSelect label="Choose days" options={DAYS} defaultValue={['Monday']} full />
      </div>
      <small className="fine">
        Watch the chosen word: it stays where it is while the list opens around it. You can also press, hold,
        and let go on another row, or just type.
      </small>
    </main>
  );
}
