/**
 * Security, privacy and terms. Every part says first what it means and then what counts. These texts belong to a
 * made-up company: write your own, and have them read by a lawyer.
 */
export const LEGAL = {
  security: {
    title: 'How your work is kept safe',
    text: 'Plainrun writes emails, moves money and changes records for you. This is what stands between it and a mistake.',
    date: 'Changed on 3 June',
    parts: [
      {
        id: 'permissions',
        title: 'Permissions',
        short: 'It can’t do what you didn’t allow.',
        text: [
          'Every step is checked against your rules before it starts. The check is made by Plainrun and not by the agent, so no text that an agent reads can talk it out of a rule.',
          'What is set to “Never” is not offered to the agent at all. What is set to “Asks first” stops until a person has answered.',
        ],
      },
      {
        id: 'keys',
        title: 'The keys to your tools',
        short: 'You sign in at the tool. We never see that password.',
        text: [
          'A connection is a key that the tool gives us, with the smallest rights that your workflows need. It is encrypted, and it is only opened while a step runs.',
          'When you disconnect a tool, its key is deleted at once. You can also take it back on the side of the tool.',
        ],
      },
      {
        id: 'record',
        title: 'The record',
        short: 'Everything that was done can be looked up, with who said yes.',
        text: [
          'Every step of every run is written down: what went in, what came out, what it cost and who answered. Nobody can change the record, and that includes us.',
          'You can take it with you as a file at any time.',
        ],
      },
      {
        id: 'data',
        title: 'Where the data is',
        short: 'In the region that you choose, and nowhere else.',
        text: [
          'You choose between Europe and the United States when you sign up. Runs, records and copies for emergencies stay there.',
          'All of it is encrypted, on its way and where it lies.',
        ],
      },
      {
        id: 'report',
        title: 'If you find a hole',
        short: 'Tell us. We answer within a day, and we say thank you.',
        text: [
          'Write to security@plainrun.example. Please give us time to repair it before you tell others, and don’t look into the data of other customers.',
        ],
      },
    ],
  },
  privacy: {
    title: 'What we know about you',
    text: 'As little as we can. The large words are enough to read. The small ones are what counts.',
    date: 'Holds from 1 June',
    parts: [
      {
        id: 'have',
        title: 'What we have',
        short: 'Your name, your email, and what goes through your workflows.',
        text: [
          'For your account we keep your name, your email address and a password that nobody can read. For the invoice we keep the address of your company. The number of your card stays with the company that takes the payment.',
          'For your runs we keep what each step read and wrote. That can be data about your own customers. It belongs to you, and we work with it only as you tell us to.',
        ],
      },
      {
        id: 'training',
        title: 'Training',
        short: 'Nobody learns from your data.',
        text: [
          'We don’t train models with it, and the makers of the models that we use have agreed not to do it either. They delete what they were sent after the answer.',
        ],
      },
      {
        id: 'others',
        title: 'Who else sees it',
        short: 'The companies that run our servers, and nobody who wants to sell you something.',
        text: [
          'We use other companies for servers, for models, for payments and for email. Each of them gets only what it needs. You find the list in your settings, and you hear from us 30 days before it gets longer.',
        ],
      },
      {
        id: 'long',
        title: 'For how long',
        short: 'As long as your plan says. After you leave, 30 days.',
        text: [
          'The record is kept for 7 days in Free, for a year in Team, and without an end in Company. When you close your account, everything is deleted after 30 days, except invoices, which the law wants us to keep.',
        ],
      },
      {
        id: 'rights',
        title: 'What you can ask for',
        short: 'All of it, corrected or deleted. One email is enough.',
        text: [
          'You can see what we have about you, take it with you, have it corrected or have it deleted. Write to privacy@plainrun.example, and we answer within a week.',
        ],
      },
    ],
  },
  terms: {
    title: 'What we promise each other',
    text: 'The large words are enough to read. The small ones are what counts.',
    date: 'Holds from 1 June',
    parts: [
      {
        id: 'account',
        title: 'Your account',
        short: 'It is yours. Keep the password to yourself.',
        text: [
          'You need an account to use Plainrun, and you have to be old enough to sign for your company. What is done with your account counts as done by you, so tell us at once if somebody else has been in it.',
        ],
      },
      {
        id: 'work',
        title: 'Your workflows',
        short: 'What you write and what comes out of it belongs to you.',
        text: [
          'You keep all rights to your texts, your data and the results. You allow us to work with them as far as that is needed to run your workflows, and no further.',
        ],
      },
      {
        id: 'mistakes',
        title: 'Mistakes',
        short: 'Agents can be wrong. Let it ask you where that would hurt.',
        text: [
          'The answers of agents are made by models, and models make mistakes. Use “Asks first” for everything that costs money, that can’t be taken back, or that somebody relies on.',
          'If a mistake is ours, we stand up for it up to the amount that you paid in the last twelve months. This limit does not hold where the law does not allow one.',
        ],
      },
      {
        id: 'money',
        title: 'Money',
        short: 'You pay by the month and can stop in any month.',
        text: [
          'The price of your plan is due at the beginning of the month, and more runs at the end of it. Free stays free. When a price goes up, you hear about it 60 days before.',
        ],
      },
      {
        id: 'fair',
        title: 'What is not allowed',
        short: 'No spam, no break-ins, nothing that harms people.',
        text: [
          'We can stop a workflow that breaks the law, sends messages that nobody asked for, or puts the service in danger for others. We tell you why, and what has to change so that it can run again.',
        ],
      },
      {
        id: 'end',
        title: 'The end',
        short: 'You can leave at any time, and take everything with you.',
        text: [
          'You can close your account in the settings. If we have to close it, we say so 30 days before, unless the law or the safety of others does not leave us that time.',
        ],
      },
    ],
  },
};
