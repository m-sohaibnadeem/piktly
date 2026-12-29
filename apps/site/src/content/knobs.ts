// Every component in one sentence. The words in it are what you can change, and only what you can see.
type Any = string | number | boolean;
export type Word = { prop: string; label: string; /** What it is in the sample. */ from: Any } & (
  | { kind: 'pick'; options: [Any, string][] }
  | {
      kind: 'amount';
      min: number;
      max: number;
      step: number;
      /** How it is said, when it is not said as it is written: 1000 as 1.0. */
      by?: number;
      decimals?: number;
    }
);
/** Off, on, and what it is given when it is on. */
const flip = (
  prop: string,
  label: string,
  off: string,
  on: string,
  from = false,
  value: Any = true,
): Word => ({
  kind: 'pick',
  prop,
  label,
  options: [
    [false, off],
    [value, on],
  ],
  from,
});
const pick = (prop: string, label: string, options: [Any, string][], from: Any = options[0][0]): Word => ({
  kind: 'pick',
  prop,
  label,
  options,
  from,
});
const amount = (
  prop: string,
  label: string,
  from: number,
  min: number,
  max: number,
  step = 1,
  by?: number,
  decimals?: number,
): Word => ({ kind: 'amount', prop, label, from, min, max, step, by, decimals });
const look = flip('disabled', 'Who can change it', 'can change it', 'can only look at it');

/** The name of what is changed in the example, the sentence, and its words. */
export const KNOBS: Record<string, [tag: string, sentence: string, Word[]]> = {
  'action-button': [
    'ActionButton',
    'A {size}, {tone} button with {icon}.',
    [
      pick(
        'size',
        'Size',
        [
          ['small', 'small'],
          ['medium', 'medium'],
          ['large', 'large'],
        ],
        'medium',
      ),
      pick('tone', 'Tone', [
        ['ink', 'dark'],
        ['soft', 'soft'],
        ['danger', 'dangerous'],
      ]),
      flip('icon', 'Icon', 'only words', 'an envelope', false, 'mail'),
    ],
  ],
  'agent-steps': [
    'AgentSteps',
    'It shows {show} steps before it scrolls, and {foldWhenDone} when the work is done.',
    [
      amount('show', 'Steps before it scrolls', 8, 2, 8),
      flip('foldWhenDone', 'When it is done', 'stays open', 'folds up', true),
    ],
  ],
  'approve-action': [
    'ApproveAction',
    'It asks {sure}, {why}, and {warning}.',
    [
      flip('sure', 'How often it asks', 'once', 'twice', false, 'Yes, send it'),
      flip('why', 'The reason', 'gives no reason', 'says why', false, 'You asked me to tell her.'),
      flip('warning', 'The warning', 'doesn’t warn you', 'warns you', false, 'It can’t be taken back.'),
    ],
  ],
  carousel: [
    'Carousel',
    'Each picture takes {slide} of the width, with {gap} pixels to the next.',
    [
      pick(
        'slide',
        'How wide a picture is',
        [
          ['100%', 'all'],
          ['84%', 'most'],
          ['58%', 'half'],
        ],
        '84%',
      ),
      amount('gap', 'Between them', 12, 0, 40, 2),
    ],
  ],
  checklist: [
    'Checklist',
    'What is done {sink} and {strike}.',
    [
      flip('sink', 'Where it goes', 'stays where it is', 'sinks to the bottom', true),
      flip('strike', 'How it looks', 'is not crossed out', 'is crossed out', true),
    ],
  ],
  choice: [
    'Choice',
    'The choices are {look}, {row}.',
    [
      pick('look', 'Look', [
        ['cards', 'cards'],
        ['plain', 'plain lines'],
      ]),
      flip('row', 'How they stand', 'one below the other', 'side by side'),
    ],
  ],
  'code-block': [
    'CodeBlock',
    'The code has {numbers}.',
    [flip('numbers', 'Line numbers', 'no line numbers', 'line numbers')],
  ],
  'command-menu': [
    'CommandMenu',
    'The way in is {compact}.',
    [flip('compact', 'The way in', 'a whole field', 'only the glass')],
  ],
  'date-picker': [
    'DatePicker',
    'It speaks {locale}, its week begins on {weekStart}, and it is {full}.',
    [
      pick('locale', 'Language', [
        ['en-US', 'English'],
        ['de-DE', 'German'],
        ['fr-FR', 'French'],
        ['ja-JP', 'Japanese'],
      ]),
      pick(
        'weekStart',
        'The week begins on',
        [
          [7, 'Sunday'],
          [1, 'Monday'],
        ],
        7,
      ),
      flip('full', 'Width', 'as wide as its words', 'as wide as the page'),
    ],
  ],
  dialog: [
    'Dialog',
    'It is {tone}, {width} pixels wide, and {mustAnswer}.',
    [
      pick('tone', 'Tone', [
        ['ink', 'calm'],
        ['danger', 'dangerous'],
      ]),
      amount('width', 'Width', 440, 320, 640, 20),
      flip('mustAnswer', 'Closing it', 'can be closed', 'must be answered'),
    ],
  ],
  'dropdown-menu': [
    'DropdownMenu',
    'The button has {icon} and shows {compact}.',
    [
      flip('icon', 'Icon', 'no picture', 'a folder', false, 'folder'),
      flip('compact', 'What it shows', 'its name', 'no name'),
    ],
  ],
  'edit-in-place': [
    'EditInPlace',
    'You {disabled}.',
    [flip('disabled', 'Who can change it', 'can write in it', 'can only read it')],
  ],
  'file-upload': [
    'FileUpload',
    'It takes {multiple}, dropped {anywhere}.',
    [
      flip('multiple', 'How many files', 'one file', 'all your files', true),
      flip('anywhere', 'Where you drop them', 'on the button', 'anywhere on the page'),
    ],
  ],
  'flowing-number': [
    'FlowingNumber',
    'Drawn {size} pixels high with a {weight} pixel pen, in {sign} with {decimals} decimals.',
    [
      amount('size', 'Size', 56, 24, 88, 2),
      amount('weight', 'Pen', 4, 1, 8, 0.5, 1, 1),
      pick('sign', 'Sign', [
        ['$', 'dollars'],
        ['€', 'euros'],
        ['£', 'pounds'],
      ]),
      amount('decimals', 'Decimals', 2, 0, 3),
    ],
  ],
  'hold-to-delete': [
    'HoldToDelete',
    'You {twice} for {hold} seconds, on {compact}.',
    [
      flip('twice', 'What you do', 'hold it', 'press twice, or hold it'),
      amount('hold', 'How long you hold it', 1000, 400, 3000, 100, 1000, 1),
      flip('compact', 'The button', 'a button with words', 'only the bin'),
    ],
  ],
  'image-maker': [
    'ImageMaker',
    'The picture is {ratio}.',
    [
      pick('ratio', 'Shape', [
        [1.3333, 'wide'],
        [1, 'square'],
        [0.75, 'tall'],
      ]),
    ],
  ],
  'line-chart': [
    'LineChart',
    'It is {height} pixels high and begins at {from}.',
    [
      amount('height', 'Height', 200, 120, 320, 10),
      pick('from', 'It begins at', [
        [0, 'zero'],
        ['fit', 'the lowest value'],
      ]),
    ],
  ],
  mentions: [
    'MentionField',
    'Enter {enter}, and you {disabled}.',
    [
      pick('enter', 'Enter', [
        ['send', 'sends it'],
        ['line', 'begins a new line'],
      ]),
      flip('disabled', 'Who can write', 'can write', 'can only look'),
    ],
  ],
  'number-stepper': [
    'NumberStepper',
    'One press adds {step}. Its name {hideLabel}, and you {disabled}.',
    [
      amount('step', 'One press adds', 1, 1, 4),
      flip('hideLabel', 'Its name', 'is written above', 'is not shown'),
      look,
    ],
  ],
  'one-time-code': [
    'OneTimeCode',
    'The code has {length} {letters}, in groups of {group}.',
    [
      amount('length', 'How long the code is', 6, 4, 8),
      flip('letters', 'What it is made of', 'digits', 'letters and digits'),
      amount('group', 'In groups of', 3, 2, 4),
    ],
  ],
  password: [
    'PasswordField',
    'It asks for {fresh}.',
    [flip('fresh', 'Which password', 'your old password', 'a new password', true)],
  ],
  people: [
    'People',
    'It shows {max} faces and counts the others.',
    [amount('max', 'Faces before it counts', 4, 2, 5)],
  ],
  portrait: [
    'Portrait',
    'They {watch}.',
    [flip('watch', 'Where they look', 'look ahead', 'look at you', true)],
  ],
  rating: [
    'Rating',
    'There are {max} stars, {size} pixels high, and you give {half}.',
    [
      amount('max', 'How many', 5, 3, 7),
      amount('size', 'Size', 40, 20, 56, 2),
      flip('half', 'Half stars', 'whole ones', 'halves too'),
    ],
  ],
  'reorder-list': [
    'ReorderList',
    'The list has {numbered}, and you {disabled}.',
    [flip('numbered', 'Numbers', 'no numbers', 'numbers', true), look],
  ],
  search: [
    'Search',
    'It begins as {compact}.',
    [flip('compact', 'How it begins', 'a whole field', 'only the glass')],
  ],
  select: [
    'Select',
    'You {filter}. There is {invalid} with it, and you {disabled}.',
    [
      flip('filter', 'How you find it', 'choose from the list', 'can type to find it'),
      flip('invalid', 'Is it right', 'nothing wrong', 'something wrong'),
      look,
    ],
  ],
  signature: [
    'Signature',
    'It is signed {height} pixels high.',
    [amount('height', 'Height', 110, 60, 160, 2)],
  ],
  sources: [
    'Sources',
    'The answer {finding}.',
    [flip('finding', 'How far it is', 'has its sources', 'still looks for them')],
  ],
  'string-slider': [
    'StringSlider',
    'It goes in steps of {step}. Its name {bare}, and you {disabled}.',
    [
      amount('step', 'One step', 1, 1, 20),
      flip('bare', 'Its name', 'is written above', 'is not shown'),
      look,
    ],
  ],
  switch: [
    'Switch',
    'It stands {side} the words, {size} pixels high, and you {disabled}.',
    [
      pick('side', 'Where it stands', [
        ['end', 'after'],
        ['start', 'before'],
      ]),
      amount('size', 'Size', 32, 24, 48, 2),
      look,
    ],
  ],
  'tag-input': [
    'TagInput',
    'You {disabled}.',
    [flip('disabled', 'Who can change it', 'can add words', 'can only read them')],
  ],
  tooltip: [
    'Tooltip',
    'It waits {delay} seconds, then opens {side}.',
    [
      amount('delay', 'It waits', 450, 0, 1200, 50, 1000, 2),
      pick('side', 'Side', [
        ['top', 'above'],
        ['bottom', 'below'],
        ['left', 'to the left'],
        ['right', 'to the right'],
      ]),
    ],
  ],
  'tree-rings': [
    'TreeRings',
    'The years are {strip}.',
    [flip('strip', 'How they lie', 'rings in a tree', 'laid out flat')],
  ],
  'usage-meter': [
    'UsageMeter',
    'It begins as {view}, counts {count}, and warns you at {warnAt} percent.',
    [
      pick('view', 'How it begins', [
        ['button', 'a button'],
        ['panel', 'an open panel'],
      ]),
      pick('count', 'It counts', [
        ['used', 'what is used'],
        ['left', 'what is left'],
      ]),
      amount('warnAt', 'It warns at', 0.8, 0.2, 1, 0.05, 0.01),
    ],
  ],
};
/** How everything feels, in the same way. The values between them are for a hand. */
export const FEEL: [sentence: string, Word[]] = [
  'Corners are {round}, things go {pace}, and they {bounce}.',
  [
    pick(
      'round',
      'Corners',
      [
        [0, 'square'],
        [0.3, 'nearly square'],
        [0.65, 'a little round'],
        [1, 'round'],
        [1.3, 'very round'],
        [1.6, 'as round as can be'],
      ],
      1,
    ),
    pick(
      'pace',
      'Pace',
      [
        [0.5, 'slowly'],
        [0.75, 'calmly'],
        [1, 'at our pace'],
        [1.4, 'quickly'],
        [2, 'very fast'],
      ],
      1,
    ),
    pick(
      'bounce',
      'Bounce',
      [
        [0, 'come to rest'],
        [0.3, 'swing a little'],
        [0.6, 'swing'],
        [1, 'swing a lot'],
      ],
      0,
    ),
  ],
];
