// Ready-made icon lists for common screens. Format: 'what it is for: icon'.
const kit = (title, about, list, more = {}) => ({
  title,
  about,
  ...more,
  icons: list
    .trim()
    .split('\n')
    .map((l) => {
      const [use, icon] = l.trim().split(/:\s*/);
      return { use, icon };
    }),
});

export const KITS = {
  'app-shell': kit(
    'App shell',
    'Sidebar, top bar and account menu of a web app',
    `
    home: home
    search: search
    inbox: inbox
    projects: folder
    team: users
    reports: chart-bar
    notifications: bell
    settings: settings
    help: help-circle
    open menu: menu
    collapse sidebar: sidebar-close
    expand sidebar: sidebar-open
    command palette: command
    account: user-circle
    log out: log-out`,
  ),
  settings: kit(
    'Settings',
    'A settings or preferences screen',
    `
    profile: user
    account: id-card
    notifications: bell
    appearance: palette
    dark mode: moon
    light mode: sun
    language: translate
    privacy: eye-off
    security: shield-check
    password: password
    two-factor sign-in: two-factor
    passkey: passkey
    billing: credit-card
    plan: subscription
    team members: users
    integrations: puzzle
    API keys: key
    webhooks: webhook
    export data: download
    delete account: trash
    row opens a page: chevron-right`,
  ),
  auth: kit(
    'Sign in and sign up',
    'Sign-in, sign-up and password reset',
    `
    email field: mail
    password field: lock
    show password: eye
    hide password: eye-off
    sign in: log-in
    sign up: user-plus
    magic link: magic-link
    passkey: fingerprint
    one-time code: one-time-code
    success: check-circle
    error: alert-circle
    back: arrow-left`,
  ),
  dashboard: kit(
    'Dashboard',
    'Metrics, charts and activity',
    `
    overview: dashboard
    revenue: dollar-sign
    customers: users
    orders: shopping-bag
    conversion: target
    going up: trending-up
    going down: trending-down
    line chart: chart-line
    bar chart: chart-bar
    pie chart: chart-pie
    date range: calendar-range
    filter: list-filter
    refresh: refresh
    export: download
    recent activity: activity
    more actions: more-horizontal`,
  ),
  checkout: kit(
    'Checkout',
    'Cart, delivery and payment',
    `
    cart: shopping-cart
    add quantity: plus
    remove quantity: minus
    remove item: trash
    coupon: coupon
    delivery: truck
    pick up in store: store
    address: map-pin
    phone: phone
    card payment: credit-card
    wallet payment: wallet
    contactless: contactless
    secure payment: lock
    returns: package
    receipt: receipt
    order placed: check-circle
    payment failed: alert-circle
    back to cart: arrow-left`,
  ),
  store: kit(
    'Online store',
    'Product lists and product pages',
    `
    search: search
    cart: shopping-bag
    wishlist: heart
    filter: sliders
    sort: arrow-up-down
    rating: star
    half star: star-half
    price: tag
    sale: badge-percent
    size guide: ruler
    delivery: truck
    returns: package-open
    in stock: check-circle
    out of stock: x-circle
    gift: gift
    share: share
    zoom photo: zoom-in`,
  ),
  landing: kit(
    'Landing page',
    'Feature grid and calls to action',
    `
    fast: zap
    secure: shield-check
    easy to set up: rocket
    works together: puzzle
    built for teams: users
    insights: chart-line
    global: globe
    AI: sparkles
    customizable: palette
    support: headset
    integrations: integration
    open source: git-branch
    included in plan: check
    not in plan: x
    call to action arrow: arrow-right
    watch demo: play-circle`,
    { style: 'accent' },
  ),
  'data-table': kit(
    'Data table',
    'Tables, lists and bulk actions',
    `
    search: search
    filter: filter
    sort: chevrons-up-down
    sorted ascending: arrow-up
    sorted descending: arrow-down
    columns: layout-columns
    add row: plus
    edit row: edit
    duplicate row: copy
    archive row: archive
    delete row: trash
    row menu: more-horizontal
    selected: check-square
    not selected: square
    drag to reorder: grip-vertical
    export: download
    import: upload
    previous page: chevron-left
    next page: chevron-right`,
  ),
  states: kit(
    'States and feedback',
    'Toasts, alerts, empty and error screens',
    `
    success: check-circle
    error: alert-circle
    warning: alert-triangle
    info: info
    loading: loader
    dismiss: x
    retry: refresh
    undo: undo
    empty inbox: inbox
    no results: search-off
    no files yet: folder-open
    offline: wifi-off
    server error: server-circle-alert
    no access: lock
    page not found: map-pin-off
    maintenance: wrench`,
  ),
  chat: kit(
    'Chat',
    'Messaging and AI assistants',
    `
    conversations: messages
    new chat: edit
    send: send
    stop: stop
    attach file: paperclip
    add image: image
    voice input: mic
    emoji: smile
    reply: reply
    copy message: copy
    regenerate: refresh
    good answer: thumbs-up
    bad answer: thumbs-down
    assistant: sparkles
    bot: bot
    call: phone
    video call: video
    read: check-check
    pin chat: pin
    mute: bell-off`,
  ),
  files: kit(
    'File manager',
    'Files, folders and uploads',
    `
    folder: folder
    open folder: folder-open
    new folder: folder-plus
    file: file
    document: file-text
    PDF: file-pdf
    spreadsheet: file-spreadsheet
    image file: file-image
    video file: file-video
    audio file: file-audio
    code file: file-code
    zip: file-archive
    upload: cloud-upload
    download: download
    share: share
    shared with me: users
    starred: star
    recent: clock
    trash: trash
    restore: trash-restore
    grid view: grid
    list view: list
    storage: hard-drive`,
  ),
  calendar: kit(
    'Calendar and booking',
    'Events, scheduling and reminders',
    `
    calendar: calendar
    today: calendar-days
    new event: calendar-circle-plus
    time: clock
    time zone: globe
    location: map-pin
    video call: video
    guests: users
    repeats: repeat
    reminder: bell
    confirmed: calendar-check
    cancelled: calendar-circle-x
    previous: chevron-left
    next: chevron-right`,
  ),
  editor: kit(
    'Text editor',
    'Rich text toolbar',
    `
    bold: bold
    italic: italic
    underline: underline
    strikethrough: strikethrough
    heading: heading
    text colour: text-color
    highlight: highlighter
    link: link
    bulleted list: list
    numbered list: list-ordered
    checklist: list-checks
    quote: quote
    code: code
    code block: code-block
    image: image
    table: table
    align left: align-left
    align centre: align-center
    align right: align-right
    undo: undo
    redo: redo
    clear formatting: remove-formatting`,
  ),
  media: kit(
    'Media player',
    'Audio and video controls',
    `
    play: play
    pause: pause
    previous: skip-back
    next: skip-forward
    rewind: rewind
    fast forward: fast-forward
    volume: volume
    muted: volume-off
    shuffle: shuffle
    repeat: repeat
    repeat one: repeat-one
    captions: captions
    quality: settings
    speed: playback-speed
    picture in picture: picture-in-picture
    cast: cast
    full screen: maximize
    exit full screen: minimize
    playlist: playlist
    like: heart`,
  ),
  mobile: kit(
    'Mobile tab bar',
    'Bottom tabs: outline for the others, solid for the current one',
    `
    home: home
    explore: compass
    search: search
    create: plus-square
    activity: heart
    messages: message
    saved: bookmark
    cart: shopping-bag
    profile: user`,
    { pair: true },
  ),
  developer: kit(
    'Developer tools and docs',
    'API docs, consoles and deploys',
    `
    docs: book
    API reference: api
    code: code
    terminal: terminal
    copy code: copy
    copied: check
    database: database
    server: server
    deploy: deploy
    roll back: rollback
    logs: event-log
    monitoring: monitoring
    environment variables: variable
    API key: key
    webhook: webhook
    branch: git-branch
    pull request: git-pull-request
    bug: bug
    changelog: changelog
    package: package
    external link: external-link`,
  ),
  onboarding: kit(
    'Onboarding',
    'First-run steps and getting started',
    `
    welcome: sparkles
    profile: user
    invite team: user-plus
    connect tools: puzzle
    import data: import
    choose a look: palette
    turn on notifications: bell
    step done: check-circle
    step to do: circle
    next: arrow-right
    skip: skip-forward
    finished: party-popper`,
    { style: 'accent' },
  ),
  map: kit(
    'Maps and delivery',
    'Places, routes and tracking',
    `
    place: map-pin
    my location: locate
    directions: navigation
    route: route
    car: car
    bike: bike
    walk: walking
    transit: bus
    layers: layers
    courier: truck
    delivered: package-circle-check
    call driver: phone
    zoom in: plus
    zoom out: minus`,
  ),
};

const ALSO = {
  'app-shell': 'app shell sidebar navigation nav navbar layout header admin panel saas',
  settings: 'settings preferences account profile config',
  auth: 'auth login signin sign in signup register password forgot reset',
  dashboard: 'dashboard analytics metrics stats overview kpi reports',
  checkout: 'checkout cart payment billing order basket',
  store: 'store shop ecommerce e-commerce product catalog storefront',
  landing: 'landing marketing homepage features hero pricing website',
  'data-table': 'data table crud list grid rows admin',
  states: 'states toast alert empty error 404 feedback offline notification status',
  chat: 'chat message messaging assistant ai conversation support inbox',
  files: 'files file manager drive documents upload storage',
  calendar: 'calendar booking schedule event appointment reminder',
  editor: 'editor rich text toolbar wysiwyg document notes cms',
  media: 'media player video audio music podcast',
  mobile: 'mobile tab bar bottom tabs app ios android',
  developer: 'developer api docs documentation console devtools deploy code',
  onboarding: 'onboarding welcome getting started setup wizard steps first run',
  map: 'map maps delivery tracking location route travel ride',
};

/** Kit id for a screen described in words, or null. */
export function findKit(q) {
  const s = String(q || '')
    .toLowerCase()
    .trim();
  if (KITS[s]) return s;
  const words = s
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !['screen', 'page', 'the', 'an', 'my', 'for', 'app'].includes(w));
  let best = null,
    top = 0;
  for (const [id, text] of Object.entries(ALSO)) {
    const have = text.split(/[ -]/);
    const score = words.reduce(
      (n, w) =>
        n + (id.split('-').includes(w) ? 3 : have.includes(w) || have.includes(w.replace(/s$/, '')) ? 2 : 0),
      0,
    );
    if (score > top) {
      top = score;
      best = id;
    }
  }
  return best;
}
