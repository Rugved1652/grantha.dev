const Response = () => (
  <g transform="rotate(-8 170 82)">
    <path d="M133 28h57l24 24v74q0 10-10 10h-71q-10 0-10-10V38q0-10 10-10Z" fill="currentColor" />
    <path d="M128 23h57l24 24v74q0 10-10 10h-71q-10 0-10-10V33q0-10 10-10Z" fill="var(--sheet)" />
    <path d="M185 23v16q0 8 8 8h16Z" fill="var(--warm)" />
    <path d="M144 44q-6 0-6 6v5q0 5-5 5 5 0 5 5v5q0 6 6 6m14-32q6 0 6 6v5q0 5 5 5-5 0-5 5v5q0 6-6 6m-23 19h27m-27 14h37" />
    <g className="artDetail">
      <path d="m216 103 22 25q4 5-1 9-5 3-9-1l-21-27" fill="var(--sheet)" />
      <circle cx="198" cy="86" r="29" fill="var(--action)" />
      <circle cx="198" cy="86" r="19" fill="var(--warm)" />
      <path d="m189 85 7 7 12-13" />
    </g>
  </g>
);

const Payload = () => (
  <>
    <path strokeDasharray="5 7" d="M62 77c-3 33 69 64 76 31 6-26-50-1-27 24 12 13 50 4 63-20" />
    <g className="artDetail">
      <path d="m110 67 139-35-52 104-36-42-30 4Z" fill="currentColor" />
      <path d="m99 62 147-39-52 108-31-35-30-3Z" fill="var(--sheet)" />
      <path d="m133 93 113-70-83 73-13 27Z" fill="var(--action)" />
      <path d="m150 123 13-27 14 16Z" fill="var(--warm)" />
      <path d="m163 96 83-73-52 108Z" fill="var(--action)" />
      <path d="m219 65-12 24" stroke="var(--sheet)" />
    </g>
  </>
);

const Authentication = () => (
  <g transform="rotate(-34 170 80)">
    <path
      d="M166 70a38 38 0 1 0 0 31h12v13h19v-13h12v13h19v-13h11l13-15-14-16Z"
      fill="currentColor"
    />
    <path
      d="M164 63a38 38 0 1 0 0 31h12v13h19V94h12v13h19V94h11l13-15-14-16Z"
      fill="var(--action)"
    />
    <circle cx="125" cy="78.5" r="13.5" fill="var(--sheet)" />
    <path d="M171 76h60M128 50q17-1 25 12" />
    <path d="M173 70h58" stroke="var(--warm)" />
    <g transform="rotate(39 200 124)">
      <g className="artDetail">
        <path d="M185 105v-9a15 15 0 0 1 30 0v8" strokeWidth="10" />
        <path d="M185 105v-9a15 15 0 0 1 30 0v8" stroke="var(--sheet)" strokeWidth="4" />
        <rect x="176" y="100" width="49" height="38" rx="8" fill="var(--sheet)" />
        <path d="M200 119v6" />
        <circle cx="200" cy="116" r="3" fill="currentColor" />
      </g>
    </g>
  </g>
);

export const ScenarioArt = ({ id }: { id: string }) => (
  <div className="scenarioArt" aria-hidden="true">
    <svg
      viewBox="0 0 340 164"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g strokeWidth="2.8">
        {id === 'listUsers' ? <Response /> : id === 'createUser' ? <Payload /> : <Authentication />}
      </g>
      <g strokeWidth="2.5" className="artSpark">
        <path d="m79 47 6 5m7-18 3 10m-23 17 9 1" />
        <path d="m260 101 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="var(--warm)" />
      </g>
    </svg>
  </div>
);
