import { useKnobs } from '@/lib/knobs';
import { PasswordField } from '~/components/password/password';
export default () => {
  const k = useKnobs();
  return (
    <div className="slim">
      <PasswordField
        label="New password"
        fresh
        rules={[
          { text: 'At least 10 characters', test: (v) => v.length >= 10 },
          { text: 'A number', test: (v) => /\d/.test(v) },
        ]}
        {...k}
      />
    </div>
  );
};
