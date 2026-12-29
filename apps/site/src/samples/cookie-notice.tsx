import { CookieNotice } from '~/components/cookie-notice/cookie-notice';
export default () => (
  <div className="center">
    <CookieNotice
      fixed={false}
      text="We keep a few crumbs about how you read."
      kinds={[
        { id: 'needed', label: 'What keeps the page working', needed: true },
        { id: 'count', label: 'Counting', text: 'How many people read a page, not who' },
        { id: 'film', label: 'Films from elsewhere', text: 'They want to know that you watch' },
      ]}
    />
  </div>
);
