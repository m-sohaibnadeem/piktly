import { safeLink } from '../../foundation/link';

/** Where every page is. Change an address here, and every link on every page goes there. */
export const TO = {
  home: '/',
  control: '/#control',
  look: '/#runs',
  ready: '/#ready',
  tools: '/#tools',
  pricing: '/#pricing',
  questions: '/#questions',
  signIn: '/sign-in',
  signUp: '/sign-up',
  newPassword: '/new-password',
  join: (id: string) => `/join/${id}`,
  security: '/security',
  privacy: '/privacy',
  terms: '/terms',
  welcome: '/app/welcome',
  runs: '/app/runs',
  run: (id: string) => `/app/runs/${id}`,
  flows: '/app/workflows',
  flow: (id: string) => `/app/workflows/${id}`,
  approvals: '/app/approvals',
  rules: '/app/control',
  settings: (part: 'you' | 'team' | 'tools' | 'plan') => `/app/settings/${part}`,
};

/** Opens a page from code, the way a link does. So it goes through your router as well, if SoftLinks is in your layout. */
export function go(to: string) {
  const link = document.createElement('a');
  link.href = safeLink(to) ?? TO.home;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
}
