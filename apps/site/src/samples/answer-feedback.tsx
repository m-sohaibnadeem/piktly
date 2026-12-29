import { wait } from '@/lib/wait';
import { AnswerFeedback } from '~/components/answer-feedback/answer-feedback';
export default () => (
  <div style={{ minHeight: 190 }}>
    <p className="say">
      The room is free on Friday from four until nine. I have held it for you until tomorrow at noon.
    </p>
    <AnswerFeedback onSend={() => wait(900)} />
  </div>
);
