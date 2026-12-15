import { HeroMotion } from './HeroMotion';

const wide = {
  viewBox: '0 0 1440 390',
  width: 1440,
  intro: 'translate(180 138) scale(.82 1)',
  name: 'translate(485 138) scale(.82 1)',
  stroke: `M-62 105
    C48 72 50 219 173 208
    C286 198 220 35 125 74
    C25 116 46 302 176 302
    C295 302 224 64 450 64
    C673 64 711 322 538 328
    C290 336 344 52 546 52
    C730 52 706 302 874 303
    C1001 301 989 87 894 92
    C792 97 867 340 1010 332
    C1270 323 1208 54 1284 54
    C1408 54 1295 280 1396 246
    C1464 223 1432 124 1514 116`,
  crossings: 'M305 207H449V272H305Z M1167 105H1300V169H1167Z',
};

const stacked = {
  viewBox: '0 0 820 446',
  width: 820,
  intro: 'translate(242 106)',
  name: 'translate(71 233) scale(.718 .94)',
  stroke: `M-52 137
    C71 129 80 237 197 225
    C336 211 303 49 179 69
    C41 91 13 366 176 367
    C297 368 243 64 427 64
    C541 64 618 367 509 375
    C371 382 428 58 586 59
    C745 60 630 369 733 350
    C825 333 732 160 874 149`,
  crossings: 'M394 175H514V217H394Z M648 217H744V261H648Z',
};

// Extend only the horizontal strokes. The stems keep their weight as the words open up.
const StretchE = ({ x, end = false }: { x: number; end?: boolean }) => (
  <g transform={`translate(${x} 0)`}>
    <rect width="28" height="100" rx="2" />
    <g className={end ? 'stretchDev' : 'stretchMeet'}>
      {[0, 39, 77].map((y) => (
        <rect key={y} y={y} width="68" height="23" rx="2" />
      ))}
    </g>
  </g>
);

const Meet = () => (
  <>
    <g className="moveMeet">
      <path d="M2 100Q0 100 0 98V2Q0 0 2 0H29L48 40L67 0H94Q96 0 96 2V98Q96 100 94 100H70V48L54 79H42L26 48V100Z" />
      <path d="M106 0H170Q172 0 172 2V23H132V39H166V61H132V77H172V98Q172 100 170 100H106Q104 100 104 98V2Q104 0 106 0Z" />
      <StretchE x={180} />
    </g>
    <g className="moveT">
      <rect x="256" width="80" height="25" rx="2" />
      <rect x="282" width="28" height="100" rx="2" />
    </g>
  </>
);

const LetterA = ({ x }: { x: number }) => (
  <path
    transform={`translate(${x} 0)`}
    d="M0 98L27 2Q28 0 30 0H65Q67 0 68 2L95 98Q95 100 93 100H67L62 82H33L28 100H2Q0 100 0 98Z M38 61H57L47.5 22Z"
  />
);

const GranthaDev = () => (
  <g className="moveName" fillRule="evenodd">
    <path d="M43 -1C15 -1 0 15 0 42V59C0 86 16 101 43 101C68 101 84 86 84 61V46Q84 44 82 44H43V63H57V66C57 75 51 80 43 80C32 80 28 73 28 61V39C28 27 33 21 43 21C51 21 56 26 56 35H83C82 12 67 -1 43 -1Z" />
    <path
      transform="translate(92 0)"
      d="M2 0H44C66 0 79 12 79 33C79 47 72 57 61 62L79 97Q81 100 77 100H51L34 66H28V98Q28 100 26 100H2Q0 100 0 98V2Q0 0 2 0Z M28 23V44H40C55 44 55 23 40 23Z"
    />
    <LetterA x={178} />
    <path
      transform="translate(279 0)"
      d="M2 0H27L59 51V2Q59 0 61 0H84Q86 0 86 2V98Q86 100 84 100H59L27 49V98Q27 100 25 100H2Q0 100 0 98V2Q0 0 2 0Z"
    />
    <g>
      <rect x="372" width="80" height="25" rx="2" />
      <rect x="398" width="28" height="100" rx="2" />
    </g>
    <path
      transform="translate(459 0)"
      d="M2 0H26Q28 0 28 2V37H56V2Q56 0 58 0H82Q84 0 84 2V98Q84 100 82 100H58Q56 100 56 98V62H28V98Q28 100 26 100H2Q0 100 0 98V2Q0 0 2 0Z"
    />
    <LetterA x={549} />
    <ellipse className="domainDot" cx="665" cy="88" rx="15" ry="12" />
    <path
      transform="translate(688 0)"
      d="M2 0H39C68 0 82 15 82 43V57C82 85 68 100 39 100H2Q0 100 0 98V2Q0 0 2 0Z M28 23V77H37C49 77 54 71 54 57V43C54 29 49 23 37 23Z"
    />
    <StretchE x={778} end />
    <g className="moveV">
      <path
        transform="translate(854 0)"
        d="M2 0H29L47 68L64 0H91Q94 0 93 3L66 98Q65 100 63 100H30Q28 100 27 98L0 3Q-1 0 2 0Z"
      />
    </g>
  </g>
);

// Both passes use the same curve and animation clock. The second pass only paints
// the parts where the ribbon crosses in front of the type.
const Wordmark = ({ compact = false }: { compact?: boolean }) => {
  const art = compact ? stacked : wide;
  const id = compact ? 'grantha-stacked' : 'grantha-wide';
  return (
    <svg
      className={compact ? 'wordmark stackedWordmark' : 'wordmark wideWordmark'}
      viewBox={art.viewBox}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id + '-color'} x1="0" x2={art.width} gradientUnits="userSpaceOnUse">
          <stop offset="2%" stopColor="currentColor" stopOpacity="0" />
          <stop offset="7%" stopColor="currentColor" />
          <stop offset="93%" stopColor="currentColor" />
          <stop offset="98%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <path id={id} d={art.stroke} pathLength={100} />
        <clipPath id={id + '-crossings'}>
          <path d={art.crossings} />
        </clipPath>
      </defs>
      <g className="heroArt">
        <use className="inkRibbon" href={'#' + id} stroke={`url(#${id}-color)`} />
        <g transform={art.intro}>
          <Meet />
        </g>
        <g transform={art.name}>
          <GranthaDev />
        </g>
        <use
          className="inkRibbon"
          href={'#' + id}
          stroke={`url(#${id}-color)`}
          clipPath={`url(#${id}-crossings)`}
        />
      </g>
    </svg>
  );
};

export const HeroLettering = () => (
  <HeroMotion>
    <div role="img" aria-label="Meet Grantha.dev">
      <Wordmark />
      <Wordmark compact />
    </div>
  </HeroMotion>
);
