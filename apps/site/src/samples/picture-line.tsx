import { Bread, Cat, Ferry, Goat, Rain } from '~/templates/landing-marble/prints';
import { PictureLine } from '~/components/picture-line/picture-line';
export default () => (
  <PictureLine
    label="Prints from the books"
    tall={170}
    pictures={[
      {
        title: 'The nine o’clock ferry',
        text: 'Lino, four inks. Twenty of them, and one with a thumb on it.',
        drawing: <Ferry />,
        ratio: 1.3,
      },
      {
        title: 'Under the roof',
        text: 'Lino, five inks. It has rained on two of these.',
        drawing: <Rain />,
        ratio: 0.8,
      },
      {
        title: 'Before it is light',
        text: 'Lino, four inks. The one that hangs at the baker’s.',
        drawing: <Bread />,
        ratio: 1.1,
      },
      {
        title: 'He was paid in fish',
        text: 'Lino, five inks. The cat did not sit still.',
        drawing: <Cat />,
        ratio: 0.9,
      },
      {
        title: 'The twelfth passenger',
        text: 'Lino, four inks. She has seen it, and did not say anything.',
        drawing: <Goat />,
        ratio: 1.2,
      },
    ]}
  />
);
