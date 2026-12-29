/** The addresses of landing-workflow in the lab and on the site, where all of its pages are one file. */
export const TO = {
  home: '#top',
  control: '#control',
  look: '#runs',
  ready: '#ready',
  tools: '#tools',
  pricing: '#pricing',
  questions: '#questions',
  signIn: '#sign-in',
  signUp: '#sign-up',
  newPassword: '#new-password',
  join: (id: string) => `#join-${id}`,
  security: '#security',
  privacy: '#privacy',
  terms: '#terms',
  welcome: '#app-welcome',
  runs: '#app-runs',
  run: (id: string) => `#run-${id}`,
  flows: '#app-workflows',
  flow: (id: string) => `#workflow-${id}`,
  approvals: '#app-approvals',
  rules: '#app-control',
  settings: (part: 'you' | 'team' | 'tools' | 'plan') => `#settings-${part}`,
};

export const go = (to: string) => location.assign(to);
