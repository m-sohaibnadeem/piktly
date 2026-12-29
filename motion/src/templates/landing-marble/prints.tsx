/** Prints for the line: flat inks, as if they were cut out of lino. */
const W = {
  water: '#f3ecdf',
  blue: '#22344f',
  sky: '#7f9bb0',
  gold: '#d8b46a',
  red: '#a94b3a',
  green: '#3f5a4c',
};

export const Ferry = () => (
  <svg viewBox="0 0 130 100" preserveAspectRatio="xMidYMid slice">
    <path fill={W.gold} d="M0 0h130v100H0z" />
    <circle cx="96" cy="30" r="15" fill={W.water} />
    <path fill={W.blue} d="M0 62q16-5 32 0t32 0 32 0 34 0v38H0z" />
    <path fill={W.water} d="M22 47h58l-7 17q-22 5-44 0z" />
    <path fill={W.red} d="M22 47h58l-1.6 4H23.600z" />
    <path fill={W.water} d="M34 34h30v13H34z" />
    <path fill={W.blue} d="M38 38h5v5h-5zM46.5 38h5v5h-5zM55 38h5v5h-5z" />
    <path fill={W.red} d="M52 22h7v12h-7z" />
    <path fill="none" stroke={W.water} strokeWidth="3.4" strokeLinecap="round" d="M56 18q3-7 10-6t11-5" />
    <path
      fill="none"
      stroke={W.sky}
      strokeWidth="2.2"
      strokeLinecap="round"
      d="M6 74q9-4 18 0t18 0M58 78q9-4 18 0t18 0M96 70q9-4 18 0t18 0M20 89q9-4 18 0t18 0M76 91q9-4 18 0t18 0"
    />
  </svg>
);
export const Rain = () => (
  <svg viewBox="0 0 80 100" preserveAspectRatio="xMidYMid slice">
    <path fill={W.blue} d="M0 0h80v100H0z" />
    <path
      stroke={W.sky}
      strokeWidth="1.7"
      strokeLinecap="round"
      d="M10 8l-3 11M24 3l-3 11M39 9l-3 11M54 3l-3 11M69 9l-3 11M76 27l-3 11M8 34l-3 11M66 21l-2 7M16 22l-2 7M74 50l-3 11M9 58l-3 11"
    />
    <path fill={W.red} d="M40 24L68 50H12z" />
    <path fill={W.water} d="M18 50h44v36H18z" />
    <path fill={W.gold} d="M34 60h13v13H34z" />
    <path stroke={W.blue} strokeWidth="1.6" d="M40.5 60v13M34 66.500h13" />
    <path fill={W.green} d="M0 86h80v14H0z" />
    <path fill={W.red} d="M52 30h6v12l-6-6z" />
    <path fill="none" stroke={W.sky} strokeWidth="1.8" strokeLinecap="round" d="M10 93h14M52 92h18" />
  </svg>
);
export const Cat = () => (
  <svg viewBox="0 0 90 100" preserveAspectRatio="xMidYMid slice">
    <path fill={W.sky} d="M0 0h90v100H0z" />
    <path fill={W.gold} d="M56 26L0 4v34zM60 26l30-9v18z" opacity=".9" />
    <path fill={W.water} d="M49 34h18l5 56H44z" />
    <path fill={W.red} d="M47.6 50h20.600l1.3 13H46.400zM45.3 76h25.600l1.2 14H44z" />
    <path fill={W.blue} d="M50 21h16v13H50zM48 34h20v3H48zM49 21l9-8 9 8z" />
    <path fill={W.gold} d="M54 24h8v8h-8z" />
    <path fill={W.green} d="M0 88q24-8 46-4t44 2v14H0z" />
    <path
      fill={W.blue}
      d="M17 88c-2-10 0-18 6-20l-1.5-8 5 4h5l5-4-1.5 8c5 3 6 12 4 20zM39 88c6 1 9-3 8-8 3 6 0 12-8 12z"
    />
    <path stroke={W.gold} strokeWidth="1.7" strokeLinecap="round" d="M26 67.500h.1M32 67.500h.1" />
  </svg>
);
export const Bread = () => (
  <svg viewBox="0 0 110 100" preserveAspectRatio="xMidYMid slice">
    <path fill={W.red} d="M0 0h110v100H0z" />
    <path fill={W.water} d="M0 70h110v30H0z" />
    <path fill={W.gold} d="M18 71c-7-20 10-34 37-34s44 14 37 34q-3 6-9 6H27q-6 0-9-6z" />
    <path
      fill="none"
      stroke={W.blue}
      strokeWidth="2.6"
      strokeLinecap="round"
      d="M36 45l7 14M51 42l6 15M67 43l5 14"
    />
    <path
      fill="none"
      stroke={W.water}
      strokeWidth="3"
      strokeLinecap="round"
      d="M40 28q-5-6 0-11t0-11M56 26q-5-6 0-11t0-11M72 28q-5-6 0-11t0-11"
    />
    <path stroke={W.sky} strokeWidth="2" strokeLinecap="round" d="M8 84h24M44 90h32M84 83h18" />
  </svg>
);
export const Goat = () => (
  <svg viewBox="0 0 120 100" preserveAspectRatio="xMidYMid slice">
    <path fill={W.green} d="M0 0h120v100H0z" />
    <circle cx="24" cy="24" r="11" fill={W.gold} />
    <path fill={W.blue} d="M0 78q30-10 60-5t60-3v30H0z" />
    <path
      fill={W.water}
      d="M33 48q22-7 44-1l5-15 6-2 9 7-1 6-9 3-4 15-3 21h-6l-1-17H46l-3 18h-6l-1-20q-6-4-3-15z"
    />
    <path
      fill="none"
      stroke={W.gold}
      strokeWidth="3"
      strokeLinecap="round"
      d="M86 31q-1-10-10-12M90 32q2-9-5-15"
    />
    <path fill={W.blue} d="M90.5 35.500h2.200v2.200h-2.200z" />
    <path stroke={W.water} strokeWidth="2.6" strokeLinecap="round" d="M95 45l-1 6M33 50l-5-4" />
    <path
      stroke={W.green}
      strokeWidth="1.8"
      strokeLinecap="round"
      d="M10 90l2-5M20 92l2-5M98 88l2-5M108 90l2-5M56 92l2-5"
    />
  </svg>
);
