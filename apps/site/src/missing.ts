// A name from another icon set, such as /icons/trash-can, leads to our icon.
import { go } from './lib/go';
export default function missing() {
  const asked = /^\/icons\/([^/]+?)\/?$/.exec(location.pathname)?.[1];
  if (asked)
    fetch('/aliases.json')
      .then((r) => r.json())
      .then(
        (a: Record<string, string>) => {
          if (Object.hasOwn(a, asked)) go(`/icons/${a[asked]}`);
        },
        () => {
          /* the page already says what to do */
        },
      );
}
