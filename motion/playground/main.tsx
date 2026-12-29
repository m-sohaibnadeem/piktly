import {
  OpenGlassDemo,
  OpenMistDemo,
  OpenPoolDemo,
  OpenCloudsDemo,
  OpenMoonDemo,
  OpenWhaleDemo,
  OpenSandDemo,
  OpenFoldsDemo,
  OpenPinsDemo,
  OpenMapDemo,
  OpenNightDemo,
  OpenSeaDemo,
  OpenTownDemo,
  OpenWoodDemo,
  OpeningDemo,
  PortraitDemo,
  RingsDemo,
  SignDemo,
  TitleDemo,
} from '../demos/drawn-demos';
import { useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { MoonIcon, SunIcon } from '@piktly/react';
import '@fontsource-variable/hanken-grotesk';
import { PromptDemo } from '../demos/prompt-demo';
import { PricingDemo } from '../demos/pricing-demo';
import { StepsDemo } from '../demos/steps-demo';
import { AnswerDemo } from '../demos/answer-demo';
import { ApproveDemo } from '../demos/approve-demo';
import { HoldDemo } from '../demos/hold-demo';
import { MenuDemo } from '../demos/menu-demo';
import { JoinDemo } from '../demos/join-demo';
import { PartsDemo } from '../demos/parts-demo';
import { VoiceDemo } from '../demos/voice-demo';
import { EditDemo } from '../demos/edit-demo';
import { SourcesDemo } from '../demos/sources-demo';
import { CommandDemo } from '../demos/command-demo';
import { DateDemo } from '../demos/date-demo';
import { SearchDemo } from '../demos/search-demo';
import { SelectDemo } from '../demos/select-demo';
import { CodeDemo } from '../demos/code-demo';
import { SwitchDemo } from '../demos/switch-demo';
import { TooltipDemo } from '../demos/tooltip-demo';
import { DialogDemo } from '../demos/dialog-demo';
import { NoteDemo } from '../demos/note-demo';
import { UsageDemo } from '../demos/usage-demo';
import { UploadDemo } from '../demos/upload-demo';
import { ImageDemo } from '../demos/image-demo';
import { MentionsDemo } from '../demos/mentions-demo';
import {
  ChecklistDemo,
  ChoiceDemo,
  EditDemoInPlace,
  PasswordDemo,
  RatingDemo,
  ReorderDemo,
  StepperDemo,
  TagDemo,
} from '../demos/field-demos';
import {
  BentoDemo,
  LogosDemo,
  AskDemo,
  CarouselDemo,
  ChartDemo,
  CodeDemo2,
  FeatureDemo,
  FeedbackDemo,
  HalfDemo,
  HeroDemo,
  NavDemo,
  NumbersDemo,
  PeopleDemo,
  SayDemo,
  SheetDemo,
  SoundDemo,
  TableDemo,
} from '../demos/more-demos';
import {
  LogBlock,
  FernBlock,
  WoodBlock,
  SandBlock,
  PigeonBlock,
  ChatBlock,
  CheckoutBlock,
  TownBlock,
  DashboardBlock,
  BirdsBlock,
  NightBlock,
  MapBlock,
  SeaBlock,
  RainBlock,
  LandingBlock,
  SunriseBlock,
  ClosingBlock,
  CallStopDemo,
  CallLampDemo,
  CallTicketDemo,
  FootWrittenDemo,
  FootDotsDemo,
  FootLineDemo,
  SettingsBlock,
  SignInBlock,
  TeamBlock,
} from '../demos/block-demos';
import {
  FlockDemo,
  RainDemo,
  NightDemo,
  MapDemo,
  SeaDemo,
  TownDemo,
  ForestDemo,
  HorizonDemo,
  MeadowDemo,
  SandDemo,
  FoldsDemo,
  PinsDemo,
  CloudsDemo,
  MoonDemo,
  WhaleDemo,
  GlassDemo,
  MistDemo,
  PoolDemo,
} from '../demos/horizon-demo';
import {
  KnitDemo,
  LandingKnitDemo,
  OpeningKnitDemo,
  ErrorPageDemo,
  MazeDemo,
  NotFoundDemo,
  TryAgainDemo,
  EmptyStateDemo,
  OnboardingDemo,
  ComparePlansDemo,
  ContactDemo,
  PaperPlaneDemo,
  HowDemo,
  OneLineDemo,
} from '../demos/round-demos';
import {
  ArticleDemo,
  BookDemo,
  BookshelfDemo,
  JournalDemo,
  CallCoverDemo,
  CookieDemo,
  LandingMarbleDemo,
  MarkerDemo,
  PictureLineDemo,
  RibbonDemo,
  TearOffDemo,
  WhatsOnDemo,
  MarbleDemo,
  OpeningMarbleDemo,
} from '../demos/reading-demos';
import { Select } from '../src/components/select/select';
import { Tabs } from '../src/components/tabs/tabs';
import '../demos/demo.css';

const GROUPS = {
  AI: [
    ['prompt-box', 'Prompt', PromptDemo],
    ['streaming-answer', 'Answer', AnswerDemo],
    ['agent-steps', 'Steps', StepsDemo],
    ['approve-action', 'Approve', ApproveDemo],
    ['voice-mode', 'Voice', VoiceDemo],
    ['suggested-edit', 'Edit', EditDemo],
    ['sources', 'Sources', SourcesDemo],
    ['mentions', 'Mention', MentionsDemo],
    ['image-maker', 'Image', ImageDemo],
    ['answer-feedback', 'Feedback', FeedbackDemo],
  ],
  Forms: [
    ['one-time-code', 'Code', CodeDemo],
    ['password', 'Password', PasswordDemo],
    ['select', 'Select', SelectDemo],
    ['search', 'Search', SearchDemo],
    ['date-picker', 'Date', DateDemo],
    ['choice', 'Choice', ChoiceDemo],
    ['checklist', 'Checklist', ChecklistDemo],
    ['switch', 'Switch', SwitchDemo],
    ['number-stepper', 'Stepper', StepperDemo],
    ['tag-input', 'Tags', TagDemo],
    ['rating', 'Rating', RatingDemo],
    ['edit-in-place', 'In place', EditDemoInPlace],
    ['file-upload', 'Upload', UploadDemo],
    ['email-sign-up', 'Sign-up', JoinDemo],
  ],
  Everyday: [
    ['people', 'People', PeopleDemo],
    ['sheet', 'Sheet', SheetDemo],
    ['table', 'Table', TableDemo],
    ['code-block', 'Code', CodeDemo2],
    ['carousel', 'Carousel', CarouselDemo],
    ['reorder-list', 'Reorder', ReorderDemo],
    ['command-menu', 'Command', CommandDemo],
    ['dropdown-menu', 'Menu', MenuDemo],
    ['dialog', 'Dialog', DialogDemo],
    ['tooltip', 'Tooltip', TooltipDemo],
    ['notifications', 'Notify', NoteDemo],
    ['usage-meter', 'Usage', UsageDemo],
    ['hold-to-delete', 'Delete', HoldDemo],
    ['parts', 'Parts', PartsDemo],
  ],
  Drawn: [
    ['line-chart', 'Chart', ChartDemo],
    ['audio-player', 'Audio', SoundDemo],
    ['one-line', 'One line', OneLineDemo],
    ['paper-plane', 'Paper plane', PaperPlaneDemo],
    ['maze', 'Maze', MazeDemo],
    ['try-again', 'Try again', TryAgainDemo],
    ['empty-state', 'Empty state', EmptyStateDemo],
    ['tree-rings', 'Tree rings', RingsDemo],
    ['portrait', 'Portrait', PortraitDemo],
    ['signature', 'Signature', SignDemo],
    ['opening', 'Opening words', OpeningDemo],
    ['section-title', 'Title', TitleDemo],
  ],
  Sections: [
    ['navigation-bar', 'Navigation', NavDemo],
    ['hero', 'Hero', HeroDemo],
    ['opening-map', 'Over a map', OpenMapDemo],
    ['opening-night', 'Over stars', OpenNightDemo],
    ['opening-sea', 'Over the sea', OpenSeaDemo],
    ['opening-town', 'Over a town', OpenTownDemo],
    ['opening-wood', 'Over a wood', OpenWoodDemo],
    ['opening-sand', 'In sand', OpenSandDemo],
    ['opening-folds', 'On folds', OpenFoldsDemo],
    ['opening-pins', 'In pins', OpenPinsDemo],
    ['opening-clouds', 'Under clouds', OpenCloudsDemo],
    ['opening-moon', 'Beside a moon', OpenMoonDemo],
    ['opening-whale', 'Over a whale', OpenWhaleDemo],
    ['opening-glass', 'Beside glass', OpenGlassDemo],
    ['opening-mist', 'In the mist', OpenMistDemo],
    ['opening-pool', 'In a pool', OpenPoolDemo],
    ['logo-row', 'Logos', LogosDemo],
    ['bento-grid', 'Bento', BentoDemo],
    ['how-it-works', 'Steps', HowDemo],
    ['compare-plans', 'Compare plans', ComparePlansDemo],
    ['contact', 'Contact', ContactDemo],
    ['onboarding', 'Onboarding', OnboardingDemo],
    ['not-found', 'Not found', NotFoundDemo],
    ['error-page', 'Error page', ErrorPageDemo],
    ['knit', 'Knit', KnitDemo],
    ['opening-knit', 'On wool', OpeningKnitDemo],
    ['feature-grid', 'Features', FeatureDemo],
    ['numbers-row', 'Numbers', NumbersDemo],
    ['testimonials', 'Voices', SayDemo],
    ['before-after', 'Compare', HalfDemo],
    ['pricing', 'Pricing', PricingDemo],
    ['questions', 'Questions', AskDemo],
    ['ai-chat', 'AI chat', ChatBlock],
    ['sign-in', 'Sign in', SignInBlock],
    ['settings-page', 'Settings', SettingsBlock],
    ['checkout', 'Checkout', CheckoutBlock],
    ['changelog', 'Changelog', LogBlock],
    ['team-page', 'Team', TeamBlock],
    ['dashboard', 'Dashboard', DashboardBlock],
    ['call-full-stop', 'Full stop', CallStopDemo],
    ['call-lamp', 'Lamp', CallLampDemo],
    ['call-ticket', 'Ticket', CallTicketDemo],
    ['closing', 'Closing', ClosingBlock],
    ['footer-written', 'Written', FootWrittenDemo],
    ['footer-dots', 'In dots', FootDotsDemo],
    ['footer-line', 'One line', FootLineDemo],
    ['landing-page', 'Page frame', LandingBlock],
  ],
  Backgrounds: [
    ['horizon', 'Horizon', HorizonDemo],
    ['meadow', 'Meadow', MeadowDemo],
    ['flock', 'Flock', FlockDemo],
    ['rain', 'Rain', RainDemo],
    ['night-sky', 'Night sky', NightDemo],
    ['contours', 'Contours', MapDemo],
    ['open-sea', 'Open sea', SeaDemo],
    ['rooftops', 'Rooftops', TownDemo],
    ['forest', 'Forest', ForestDemo],
    ['sand', 'Sand', SandDemo],
    ['folds', 'Folds', FoldsDemo],
    ['pins', 'Pins', PinsDemo],
    ['clouds', 'Clouds', CloudsDemo],
    ['moon', 'Moon', MoonDemo],
    ['whale', 'Whale', WhaleDemo],
    ['glass', 'Glass', GlassDemo],
    ['mist', 'Mist', MistDemo],
    ['pool', 'Pool', PoolDemo],
  ],
  Reading: [
    ['marble', 'Marble', MarbleDemo],
    ['opening-marble', 'Marbled', OpeningMarbleDemo],
    ['book', 'Book', BookDemo],
    ['bookshelf', 'Bookshelf', BookshelfDemo],
    ['journal', 'Journal', JournalDemo],
    ['ribbon', 'Ribbon', RibbonDemo],
    ['marker', 'Marker', MarkerDemo],
    ['article', 'Article', ArticleDemo],
    ['tear-off', 'Tear-off', TearOffDemo],
    ['whats-on', 'What’s on', WhatsOnDemo],
    ['picture-line', 'Pictures', PictureLineDemo],
    ['cookie-notice', 'Cookie', CookieDemo],
    ['call-cover', 'Cover', CallCoverDemo],
  ],
  Pages: [
    ['landing-marble', 'Quire', LandingMarbleDemo],
    ['landing-sunrise', 'With prices', SunriseBlock],
    ['landing-birds', 'With sign-in', BirdsBlock],
    ['landing-rain', 'With AI chat', RainBlock],
    ['landing-night', 'With dashboard', NightBlock],
    ['landing-map', 'With team', MapBlock],
    ['landing-sea', 'With settings', SeaBlock],
    ['landing-town', 'With checkout', TownBlock],
    ['landing-wood', 'With player', WoodBlock],
    ['landing-sand', 'In sand', SandBlock],
    ['landing-glass', 'With logos', FernBlock],
    ['landing-knit', 'Ravel', LandingKnitDemo],
    ['landing-clouds', 'Under clouds', PigeonBlock],
  ],
} satisfies Record<string, [string, string, ComponentType][]>;
const PAGES = Object.entries(GROUPS).flatMap(([group, list]) =>
  list.map(([id, label, Page]) => ({
    group,
    id: id as string,
    label: label as string,
    Page: Page as ComponentType,
  })),
);
const here = () =>
  Math.max(
    0,
    PAGES.findIndex((p) => '#' + p.id === location.hash),
  );

function Lab() {
  const [at, setAt] = useState(here);
  const { group, id, Page } = PAGES[at];
  const [dark, setDark] = useState(() => {
    const t = document.documentElement.dataset.theme;
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  });
  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    const o = new MutationObserver(() => {
      const t = document.documentElement.dataset.theme;
      if (t) setDark(t === 'dark');
    });
    o.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const f = () => {
      setAt(here());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return (
    <>
      <header>
        <Select
          label="Group"
          options={Object.keys(GROUPS)}
          value={group}
          onChange={(g) => {
            location.hash = GROUPS[g as keyof typeof GROUPS][0][0];
          }}
        />
        <Tabs
          key={group}
          className="tabs"
          label="Components"
          items={PAGES.filter((p) => p.group === group).map((p) => ({
            id: p.id,
            label: p.label,
            href: '#' + p.id,
          }))}
          value={id}
        />
        <button type="button" aria-label={dark ? 'Light mode' : 'Dark mode'} onClick={() => setDark(!dark)}>
          {dark ? <SunIcon size={18} animate="hover" /> : <MoonIcon size={18} animate="hover" />}
        </button>
      </header>
      <Page />
    </>
  );
}
createRoot(document.getElementById('root')!).render(<Lab />);
