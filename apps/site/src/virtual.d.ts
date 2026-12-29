/// <reference types="vite/client" />
declare module 'virtual:icons/base' {
  import type { IconData } from '@piktly/core/runtime';
  const load: () => { n: string[]; a: string[]; l: IconData['l'][] };
  export default load;
}
declare module 'virtual:icons/*' {
  const load: () => unknown[];
  export default load;
}
/** Every stage, and how to get what stands on it. */
declare module 'virtual:stages' {
  export const STAGE: Record<string, () => Promise<import('react').ComponentType>>;
}
/** One demo out of a file of many. */
declare module '~demos/plainrun-parts.tsx?only=*';
declare module '~demos/paper-demos.tsx?only=*';
