// An isometric version of the site's three-layer mark.
export const Stack = () => (
  <svg className="stack" viewBox="0 0 600 420" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="glass-side">
        <stop stopColor="#FF9038" />
        <stop offset=".075" stopColor="#FFD59F" />
        <stop offset=".43" stopColor="#FF8637" />
        <stop offset=".5" stopColor="#FFECD7" />
        <stop offset=".55" stopColor="#FA7624" />
        <stop offset=".94" stopColor="#C54004" />
        <stop offset="1" stopColor="#FFE1B6" />
      </linearGradient>
      <linearGradient id="glass-top" x1=".22" y1="0" x2=".76" y2="1">
        <stop stopColor="#FFF4E2" />
        <stop offset=".41" stopColor="#FFAB63" />
        <stop offset="1" stopColor="#FFE2C2" />
      </linearGradient>
      <linearGradient id="plate-top" x1="0" y1="0" x2=".9" y2=".75">
        <stop stopColor="#FFC47C" />
        <stop offset=".46" stopColor="#FF7A22" />
        <stop offset=".85" stopColor="#F45506" />
        <stop offset="1" stopColor="#E74502" />
      </linearGradient>
      <linearGradient id="plate-side">
        <stop stopColor="#ED5607" />
        <stop offset=".06" stopColor="#FF993E" />
        <stop offset=".44" stopColor="#DD4908" />
        <stop offset=".50" stopColor="#FF8632" />
        <stop offset=".56" stopColor="#C53C05" />
        <stop offset=".94" stopColor="#9D2D03" />
        <stop offset="1" stopColor="#FF9A46" />
      </linearGradient>
      <radialGradient id="aura">
        <stop stopColor="#FF802A" stopOpacity=".32" />
        <stop offset="1" stopColor="#FFA864" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="falloff">
        <stop offset=".48" stopColor="white" />
        <stop offset="1" stopColor="white" stopOpacity="0" />
      </radialGradient>
      <mask id="fade">
        <ellipse cx="300" cy="210" rx="310" ry="218" fill="url(#falloff)" />
      </mask>
      <pattern id="mesh" width="64" height="34" patternUnits="userSpaceOnUse">
        <path stroke="currentColor" strokeWidth=".7" opacity=".16" d="M0 0 64 34M64 0 0 34" />
        <circle cx="32" cy="17" r="1.3" fill="currentColor" opacity=".49" />
      </pattern>
      <filter id="blur" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="13" />
      </filter>
      <path
        id="face"
        d="M-132 -11 -20 -71Q0 -82 20 -71L132 -11Q154 0 132 11L20 71Q0 82 -20 71L-132 11Q-154 0 -132 -11Z"
      />
      <path id="rim" d="M-143 0V16Q-143 22 -132 27L-20 87Q0 98 20 87L132 27Q143 22 143 16V0Z" />
      <g id="glass">
        <use href="#rim" fill="url(#glass-side)" stroke="#E87122" />
        <use href="#face" fill="url(#glass-top)" stroke="#FF933D" />
        <use href="#face" transform="scale(.99)" stroke="white" opacity=".88" strokeWidth="2" />
        <use href="#face" transform="scale(.89)" stroke="#FFFAF1" strokeWidth="1" />
        <path d="m-130 16 110 59q20 11 40 0l110-59" stroke="white" opacity=".45" />
      </g>
      <g id="chip">
        <path d="M-14 0V16L0 24V8Z" fill="#FFB765" />
        <path d="M14 0V16L0 24V8Z" fill="#DF560A" />
        <path d="M-14 0 0 -8 14 0 0 8Z" fill="#FFE1B8" stroke="#FFF8ED" />
      </g>
      <g id="socket">
        <ellipse rx="10" ry="5.5" stroke="currentColor" strokeWidth="1" fill="var(--page)" />
        <ellipse rx="5" ry="2.8" fill="currentColor" />
      </g>
    </defs>
    <g mask="url(#fade)">
      <path fill="url(#mesh)" d="M0 0H600V420H0Z" />
      <ellipse fill="url(#aura)" cx="305" cy="220" rx="275" ry="185" />
      <g stroke="currentColor" strokeWidth="1.6" opacity=".76">
        <path d="m217 217-89-47v-34L0 68M395 239l86-46v-34l119-63M202 259l-74 40H64L0 333M385 270l95 51h64l46 25" />
        <path
          d="m225 205-65-35v-34L48 76m342 143 58-32v-34l128-68M235 275 32 383M385 289l173 92"
          strokeDasharray="4 5"
        />
        <path d="M252 292v31l-122 65M354 290v33l132 70M175 245l-47 25H65L0 234M417 254l63 34 118-63" />
      </g>
      <use href="#socket" x="128" y="136" />
      <use href="#socket" x="128" y="299" />
      <use href="#socket" x="480" y="321" />
      <use href="#socket" x="481" y="159" />
      <path stroke="#FBA766" strokeDasharray="3 6" d="M96 255V182M510 222V125M449 101V55" />
    </g>
    <use href="#chip" x="96" y="191" />
    <use href="#chip" transform="translate(511 171) scale(.75)" />
    <use href="#chip" transform="translate(449 64) scale(.52)" />
    <use href="#chip" transform="translate(184 74) scale(.45)" />
    <g transform="translate(304 129)">
      <use href="#face" y="161" fill="#FF6A06" filter="url(#blur)" opacity=".34" />
      <use href="#glass" y="123" opacity=".68" />
      <use
        href="#face"
        transform="translate(0 114) scale(.8)"
        fill="#FC5206"
        filter="url(#blur)"
        opacity=".63"
      />
      <use href="#glass" y="64" opacity=".93" />
      <use
        href="#face"
        transform="translate(0 62) scale(.83)"
        fill="#CE3E00"
        filter="url(#blur)"
        opacity=".76"
      />
      <use href="#rim" fill="url(#plate-side)" transform="scale(1 1.08)" stroke="#CA4704" />
      <use href="#face" fill="url(#plate-top)" stroke="#FF993E" strokeWidth="2" />
      <use href="#face" stroke="white" strokeWidth="1.8" opacity=".66" transform="scale(.991)" />
      <g
        transform="matrix(1 .533 -1 .533 0 -2)"
        stroke="#fff"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m-20-16-16 16 16 16m40-32 16 16-16 16M8-24-8 24" />
      </g>
    </g>
  </svg>
);
