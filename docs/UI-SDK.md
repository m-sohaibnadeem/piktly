# Piktly with UI SDK

[UI SDK](https://ui-sdk.dev) gives components their behaviour and leaves the look to you. Piktly fits in two places.

## Icons you put in components

Any Piktly icon works as a child. Add `activeVariant` and it follows the component, with no state of your own:

```tsx
import { Toggle, ToggleIcon } from '@ui-sdk/react/toggle';
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { HomeIcon, SearchIcon, StarIcon } from '@piktly/react';

<Toggle aria-label="Star">
  <ToggleIcon><StarIcon activeVariant="solid" /></ToggleIcon>
</Toggle>

<Tabs defaultValue="home">
  <TabsList aria-label="Main">
    <TabsTab value="home"><HomeIcon activeVariant="solid" /> Home</TabsTab>
    <TabsTab value="search"><SearchIcon activeVariant="solid" /> Search</TabsTab>
  </TabsList>
</Tabs>
```

`@piktly/vue` and `@piktly/svelte` take the same prop. There is no Solid or Angular package yet; `<piktly-icon active-variant="solid">` is a custom element, so it can be used there and with `@ui-sdk/web`.

## Icons UI SDK draws itself

Its optional stylesheet, `web.css`, draws chevrons, checks, plus and minus, close, eye, calendar, pipette and rating stars from CSS variables. Import ours after it and they become Piktly:

```css
@import "@ui-sdk/core/web.css";
@import "@piktly/web/ui-sdk.css";
```

For another style, import `@piktly/web/ui-sdk-bold.css`, or `-thin`, `-light`, `-sharp`, `-twotone`, `-duotone`, `-solid`, `-sharp-solid` or `-bulk`. Rating stars are always filled shapes, because UI SDK draws the empty star from the same one.

## Moving from Lucide

UI SDK's examples use Lucide. `npx @piktly/mcp migrate` converts React, Vue and Svelte files. It shows a plan first; add `--write` to apply it. Icons without a match stay on Lucide and are listed.

Tested in a browser with `@ui-sdk/react` 0.1.0-beta.26. UI SDK is in beta, so names may change.
