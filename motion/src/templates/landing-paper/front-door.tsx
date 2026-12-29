import { DoorSignIn, type DoorPage } from '../../sections/door-sign-in/door-sign-in';
import { PaperFriend } from '../../components/paper-friend/paper-friend';
import { TO } from './addresses';
import { checkCode, companySignIn, newPassword, sendCode, signIn, signUp } from './server';
import { Logo } from './shell';
import { BRAND, CAST, DOOR, PAPER } from './words';

export type LandingPaperDoorProps = {
  /** Signing in, signing up, or a new password. */
  page?: DoorPage;
};

/** Signing in, signing up and a new password: three pages in front of one door. */
export function LandingPaperDoor({ page = 'in' }: LandingPaperDoorProps) {
  return (
    <main className="pkm-lpaper pkm-lpaper-door">
      <DoorSignIn
        page={page}
        links={{ in: TO.signIn, up: TO.signUp, forgot: TO.newPassword }}
        onSignIn={signIn}
        onSignUp={signUp}
        onForgot={sendCode}
        onCode={checkCode}
        onPassword={newPassword}
        others={[{ label: DOOR.company, onPress: companySignIn }]}
        home={BRAND.name}
        color={PAPER.sky}
        friend={({ mood, look }) => (
          <PaperFriend shape="hill" color={CAST.priya.color} size="88%" mood={mood} look={look} />
        )}
        logo={
          <a href={TO.home}>
            <Logo />
          </a>
        }
        after={
          <a className="pkm-pill" data-strong href={TO.home}>
            {DOOR.open}
          </a>
        }
        note={DOOR.note}
      />
    </main>
  );
}
