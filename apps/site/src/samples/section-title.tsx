import { SectionTitle } from '~/components/section-title/section-title';
export default () => (
  <div className="titles">
    <SectionTitle heading={3} title="Press a title" text="The point is at the end of the one you read." />
    <SectionTitle
      heading={3}
      title="It jumps off the last word"
      text="The word gives way, like a board over water."
    />
    <SectionTitle heading={3} title="And did it land?" text="On a page, it comes along when you scroll." />
  </div>
);
