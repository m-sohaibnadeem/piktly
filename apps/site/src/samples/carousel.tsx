import { useKnobs } from '@/lib/knobs';
import { HorizonStill, MapStill, SeaStill } from '@/lib/stills';
import { Carousel } from '~/components/carousel/carousel';
export default () => {
  const k = useKnobs();
  return (
    <Carousel label="Rooms" slide="84%" {...k}>
      {(
        [
          ['The yellow room', 'Faces the morning', HorizonStill],
          ['The attic', 'You hear the rain', SeaStill],
          ['The garden room', 'Has its own door', MapStill],
        ] as const
      ).map(([title, text, Still]) => (
        <figure key={title} className="room">
          <Still />
          <figcaption>
            <b>{title}</b>
            <span>{text}</span>
          </figcaption>
        </figure>
      ))}
    </Carousel>
  );
};
