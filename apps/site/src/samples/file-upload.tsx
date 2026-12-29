import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { FileUpload } from '~/components/file-upload/file-upload';
export default () => {
  const k = useKnobs();
  return (
    <div className="center">
      <FileUpload
        hint="Nothing leaves this page"
        upload={async (_file, { onProgress }) => {
          for (let i = 1; i <= 10; i++) {
            await wait(140);
            onProgress(i / 10);
          }
        }}
        {...k}
      />
    </div>
  );
};
