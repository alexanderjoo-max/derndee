/**
 * The cast: original cut-paper sellers, drawn in code. An accent on a serious site, so use them sparingly. No names and no real people.
 * Trays hold plain coloured slips, never real lottery artwork. The wave lives in src/styles/cast.css.
 */
export type Kind = 'ponytail' | 'auntie' | 'grandma' | 'bucket' | 'uncle' | 'wheels' | 'shop';
type Arm = 'hold' | 'wave' | 'fist' | 'give';
interface Look { skin: string; deep: string; hair: string; top: string; print: string; sleeve: string; legs: string; shoe: string }

const C = { orange: '#F04E23', ink: '#1F1B3A', sun: '#FFC33D', pink: '#FF9EC4', sky: '#63B7E6', teal: '#17857C', plum: '#5B3B8C', white: '#FFFFFF' };
const LOOK: Record<Kind, Look> = {
  ponytail: { skin: '#E7AE84', deep: '#C98A5F', hair: '#241A2E', top: C.pink, print: '#F47BAA', sleeve: C.pink, legs: C.plum, shoe: C.orange },
  auntie: { skin: '#D3966A', deep: '#B2774D', hair: '#2B1D22', top: '#FFFFFF', print: C.teal, sleeve: C.teal, legs: '#4F6B1E', shoe: C.orange },
  grandma: { skin: '#EDBE98', deep: '#CF9A72', hair: '#B9B4C4', top: C.sun, print: C.orange, sleeve: C.sun, legs: C.teal, shoe: C.plum },
  bucket: { skin: '#C48758', deep: '#A46A40', hair: '#1E1726', top: '#FFFFFF', print: C.orange, sleeve: C.orange, legs: '#2F5FA8', shoe: C.pink },
  uncle: { skin: '#D9A078', deep: '#B87F57', hair: '#3A3340', top: C.sky, print: '#FFFFFF', sleeve: C.sky, legs: C.ink, shoe: '#8A4B22' },
  wheels: { skin: '#DDA57B', deep: '#BC825A', hair: '#33202A', top: C.orange, print: '#FFD9C9', sleeve: C.orange, legs: C.ink, shoe: C.sky },
  shop: { skin: '#E3A97F', deep: '#C4875D', hair: '#2A1C28', top: C.sky, print: '#2F5FA8', sleeve: C.sky, legs: C.plum, shoe: C.ink },
};
const SLIPS = [C.pink, C.sun, C.sky, C.sun, C.teal, C.pink, C.plum, C.pink, C.sun];
const BODY = 'M150 152C204 151 231 184 237 240C241 288 226 326 196 333L104 333C74 326 59 288 63 240C69 184 96 151 150 152Z';

/** Repeating prints for the tops. Hand-spaced, so they look cut from cloth rather than ruled. */
function Print({ kind, id, look }: { kind: Kind; id: string; look: Look }) {
  const p = look.print, box = (n: number, body: preact.ComponentChildren, turn = 0) => <pattern id={id} width={n} height={n} patternUnits="userSpaceOnUse" patternTransform={`rotate(${turn})`}><rect width={n} height={n} fill={look.top} />{body}</pattern>;
  switch (kind) {
    case 'auntie': return box(22, <><path d="M0 0h11v22H0z" fill={p} opacity=".5" /><path d="M0 0h22v11H0z" fill={p} opacity=".5" /></>, 4);
    case 'grandma': return box(38, <>{[[10, 11, p], [29, 30, '#FFFFFF']].map(([x, y, f]) => <g fill={f as string}><circle cx={+x} cy={+y - 5} r="4.4" /><circle cx={+x + 5} cy={+y - 1} r="4.4" /><circle cx={+x + 3} cy={+y + 5} r="4.4" /><circle cx={+x - 3} cy={+y + 5} r="4.4" /><circle cx={+x - 5} cy={+y - 1} r="4.4" /><circle cx={+x} cy={+y} r="2.6" fill={C.ink} /></g>)}</>);
    case 'bucket': return box(26, <path d="M0 5C9 3 17 7 26 5V16C17 18 9 14 0 16Z" fill={p} />);
    case 'uncle': return box(46, <><path d="M8 30C10 16 24 10 32 6C32 20 22 30 8 30Z" fill={p} /><path d="M10 29L28 11" stroke={look.top} stroke-width="2" /><circle cx="38" cy="36" r="4.5" fill={C.sun} /></>);
    case 'wheels': return box(20, <><circle cx="5" cy="6" r="3.4" fill={p} /><circle cx="15" cy="16" r="3.4" fill={p} /></>);
    case 'shop': return box(16, <path d="M3 0h4v16H3z" fill={p} opacity=".55" />);
    default: return box(30, <path d="M0 9L7 5L15 9L22 5L30 9V14L22 10L15 14L7 10L0 14Z" fill={p} />);
  }
}

function Arms({ side, how, look }: { side: -1 | 1; how: Arm; look: Look }) {
  // Drawn for the right side, mirrored for the left.
  const draw = { hold: ['M214 190C240 214 247 254 239 284', 'M239 280C237 296 232 306 226 313', 226, 315], wave: ['M213 192C242 192 264 174 270 148', 'M270 150C274 130 274 114 273 98', 273, 87], fist: ['M211 190C240 184 254 158 252 124', 'M252 128C251 104 246 84 240 66', 239, 55], give: ['M213 190C236 206 254 220 270 226', 'M266 225C278 229 290 229 301 226', 309, 224] }[how] as [string, string, number, number];
  const [sleeve, fore, x, y] = draw;
  return <g transform={side < 0 ? 'translate(300 0) scale(-1 1)' : undefined}><g class={`s-arm s-${how}`}>
    <path d={fore} fill="none" stroke={look.skin} stroke-width="23" stroke-linecap="round" />
    <path d={sleeve} fill="none" stroke={look.sleeve} stroke-width="37" stroke-linecap="round" />
    {how === 'fist' ? <g fill={look.skin}><rect x={x - 17} y={y - 17} width="34" height="32" rx="13" /><path d={`M${x - 8} ${y - 15}v13M${x + 1} ${y - 16}v14M${x + 9} ${y - 15}v13M${x - 15} ${y + 3}h20`} stroke={look.deep} stroke-width="2.6" stroke-linecap="round" fill="none" /></g>
      : how === 'wave' ? <g stroke={look.skin} stroke-width="9" stroke-linecap="round"><circle cx={x} cy={y} r="10" fill={look.skin} /><path d={`M${x - 8} ${y - 4}l-5 -17M${x - 1} ${y - 7}l0 -20M${x + 7} ${y - 5}l6 -17M${x - 9} ${y + 6}l-14 -6`} /></g>
        : <circle cx={x} cy={y} r="14.5" fill={look.skin} />}
    {how === 'give' && <Card x={312} y={190} turn={12} />}
  </g></g>;
}
/** The orange card is the one thing in the tray that is Derndee's. */
const Card = ({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) => <g class="s-card" transform={`translate(${x} ${y}) rotate(${turn})`}><rect x="-17" y="-25" width="38" height="52" rx="4" fill={C.orange} /><rect x="-11" y="-18" width="26" height="24" rx="2" fill="#fff" /><path d="M-7 -14h7v7h-7zM5 -14h6v6h-6zM-7 -4h6v6h-6zM4 -4h3v3h-3zM8 0h3v3h-3z" fill={C.ink} /><path d="M-8 13C-3 20 7 20 12 13" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" /></g>;

function Tray() {
  const mark = (i: number) => ['M8 5l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z', 'M3 11h9M7.5 6.5v9', 'M3 8c3-3 5 2 9-1M3 14c3-3 5 2 9-1'][i % 3];
  return <g class="s-tray"><path d="M112 166L88 226M188 166L212 226" stroke="#8A4B22" stroke-width="6" stroke-linecap="round" />
    <path d="M77 213L224 211L225 299L76 300Z" fill="#FFF1DC" stroke="#8A4B22" stroke-width="6" stroke-linejoin="round" />
    {SLIPS.map((f, i) => { const x = 86 + (i % 3) * 45, y = 220 + ((i / 3) | 0) * 25; return <g transform={`translate(${x} ${y}) rotate(${[-1.5, 1, -0.5, 2, -1, 1.5, 0, -2, 1][i]} 19 10)`}><rect width="39" height="21" rx="2" fill="#fff" stroke={C.ink} stroke-opacity=".18" /><rect width="15" height="21" rx="2" fill={f} /><path d={mark(i)} fill={i % 3 ? 'none' : '#fff'} stroke="#fff" stroke-width="2" /><path d="M19 7h15M19 13h10" stroke={C.ink} stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round" /></g>; })}
    <Card x={204} y={232} turn={9} />
    <path d="M76 299L225 298L246 333L55 334Z" fill="#F6DDB9" stroke="#8A4B22" stroke-width="6" stroke-linejoin="round" />
    {[0, 1, 2, 3].map((i) => <path d={`M${82 + i * 35} 305h27l${3 + i} 20h-29z`} transform={`translate(${-6 + i * 1.5} 0)`} fill={[C.sky, C.pink, C.orange, C.sun][i]} stroke="#fff" stroke-width="2.5" />)}</g>;
}

function Legs({ look }: { look: Look }) {
  const leg = <><path d="M112 402h22v44h-22z" fill={look.skin} /><path d="M104 318C97 356 104 392 107 418L139 419C143 388 151 356 152 326Z" fill={look.legs} /><path d="M137 440C140 452 138 460 134 461H92C82 461 84 450 95 447C105 444 110 441 113 437C120 446 130 446 137 440Z" fill={look.shoe} /></>;
  return <><g class="s-leg s-l">{leg}</g><g transform="translate(300 0) scale(-1 1)"><g class="s-leg s-r">{leg}</g></g></>;
}
const Chair = ({ look }: { look: Look }) => <><path d="M84 330H216V402H84Z" fill="#8E8AA6" /><g fill={look.legs}><path d="M100 330C90 360 94 384 108 390H146V330Z" /><path d="M200 330C210 360 206 384 192 390H154V330Z" /></g><path d="M112 384h24v50h-24zM164 384h24v50h-24z" fill={look.legs} /><path d="M98 446C100 434 112 430 138 432V448H98ZM202 446C200 434 188 430 162 432V448H202Z" fill={look.shoe} /><path d="M92 452H208" stroke={C.ink} stroke-width="7" stroke-linecap="round" />
  {[60, 240].map((x) => <g class="s-wheel" ><ellipse cx={x} cy="388" rx="17" ry="74" fill="none" stroke={C.ink} stroke-width="9" /><ellipse cx={x} cy="388" rx="9" ry="60" fill="none" stroke={C.sun} stroke-width="5" /><path d={`M${x} 328V448M${x - 8} 360L${x + 8} 416M${x + 8} 360L${x - 8} 416`} stroke={C.ink} stroke-width="2.5" /></g>)}</>;

/** What sits behind the head, then what sits in front of it. */
function Back({ kind, look }: { kind: Kind; look: Look }) {
  const h = look.hair;
  if (kind === 'ponytail') return <path class="s-pony" d="M184 74C226 78 232 128 219 170C214 188 204 198 197 208C196 178 188 150 176 118Z" fill={h} />;
  if (kind === 'auntie') return <path d="M106 74C94 108 98 134 103 148C116 154 184 154 197 148C202 134 206 108 194 74Z" fill={h} />;
  if (kind === 'bucket') return <path d="M108 70C86 110 92 160 82 192C108 200 192 200 218 192C208 160 214 110 192 70Z" fill={h} />;
  if (kind === 'wheels') return <path d="M150 42C102 40 96 84 100 126C104 148 118 154 128 152H172C182 154 196 148 200 126C204 84 198 40 150 42Z" fill={h} />;
  if (kind === 'grandma') return <><circle cx="152" cy="40" r="21" fill={h} /><path d="M140 33C148 27 158 28 165 35M138 42C148 36 160 38 168 45" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" /></>;
  if (kind === 'shop') return <path d="M172 60C206 52 214 74 208 90L186 84Z" fill={C.orange} />;
  return null;
}
function Front({ kind, look }: { kind: Kind; look: Look }) {
  const h = look.hair;
  switch (kind) {
    case 'ponytail': return <><path d="M109 106C99 62 126 45 152 46C186 47 202 76 190 112C187 96 180 86 168 78C152 92 124 92 109 106Z" fill={h} /><path d="M184 72l13 -6 4 14 -10 8z" fill={C.orange} /></>;
    case 'auntie': return <g transform="translate(0 -10)"><path d="M108 84C113 34 126 25 151 25C176 25 188 36 192 84Z" fill="#F2C879" /><path d="M109 74C134 82 168 82 191 73L192 86H108Z" fill={C.orange} /><path d="M66 90C80 74 220 72 235 88C240 100 196 104 150 104C102 104 60 102 66 90Z" fill="#F2C879" /><path d="M84 92C120 98 180 98 217 90M122 44C140 38 162 38 178 44M117 58C138 52 164 52 184 58" fill="none" stroke="#C9974A" stroke-width="2.6" stroke-linecap="round" /></g>;
    case 'grandma': return <><path d="M109 104C100 60 128 48 150 48C174 48 200 60 191 104C184 82 170 74 150 72C130 74 116 82 109 104Z" fill={h} /><g transform="translate(182 52)" fill={C.orange}><circle cy="-8" r="7" /><circle cx="8" cy="-2" r="7" /><circle cx="5" cy="7" r="7" /><circle cx="-5" cy="7" r="7" /><circle cx="-8" cy="-2" r="7" /><circle r="4.5" fill={C.sun} /></g><g fill="none" stroke={C.ink} stroke-width="3.4"><circle cx="133" cy="98" r="13" /><circle cx="168" cy="98" r="13" /><path d="M146 97q4 -4 9 0" /></g></>;
    case 'bucket': return <><path d="M112 74C114 38 126 28 150 28C175 28 186 38 189 74Z" fill={C.pink} /><path d="M112 68C136 74 166 74 188 67L190 78H110Z" fill="#E2669B" /><path d="M110 72C92 82 86 98 90 104C122 90 180 90 210 104C214 98 208 82 190 72C166 80 134 80 110 72Z" fill={C.pink} /></>;
    case 'uncle': return <><path d="M107 78C104 44 128 34 152 34C182 34 197 50 194 78C164 70 134 70 107 78Z" fill={C.teal} /><path d="M106 76C96 80 92 90 98 94C128 80 176 80 196 82L195 72C166 66 132 68 106 76Z" fill="#0E625B" /><rect x="116" y="90" width="30" height="21" rx="10" fill={C.ink} /><rect x="155" y="90" width="30" height="21" rx="10" fill={C.ink} /><path d="M144 98h13M116 97l-9 -4M185 97l8 -4M122 96l6 7M161 96l6 7" stroke={C.ink} stroke-width="3.5" stroke-linecap="round" /><path d="M123 95l5 5M162 95l5 5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" /></>;
    case 'wheels': return <><path d="M110 100C104 62 126 50 150 50C176 50 196 62 190 100C184 90 178 84 172 82C146 86 124 84 110 100Z" fill={h} /><path d="M106 70C130 52 172 52 196 70L194 80C170 64 132 64 108 80Z" fill={C.sky} /></>;
    default: return <><path d="M108 100C102 60 126 46 150 46C176 46 198 58 192 100C186 86 174 78 150 78C126 78 114 86 108 100Z" fill={C.orange} /><g fill="#fff"><circle cx="126" cy="70" r="4" /><circle cx="146" cy="58" r="4" /><circle cx="168" cy="66" r="4" /><circle cx="184" cy="82" r="4" /></g><path d="M112 100C114 88 122 82 132 80C126 88 120 92 116 104ZM188 100C186 88 178 82 168 80C174 88 180 92 184 104Z" fill={h} /></>;
  }
}

export interface SellerProps { kind: Kind; left?: Arm; right?: Arm; holds?: 'tray' | 'none'; cls?: string; uid?: string }
export default function Seller({ kind, left = 'hold', right = 'hold', holds = 'tray', cls = '', uid = '' }: SellerProps) {
  const look = LOOK[kind], id = `cloth-${kind}${uid}`, dots = `dots-${kind}${uid}`, front = (a: Arm) => a === 'hold';
  return <svg class={`seller ${cls}`} viewBox="-10 0 350 476" aria-hidden="true" focusable="false">
    <defs><Print {...{ kind, id, look }} /><pattern id={dots} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="3" cy="3" r="1.7" fill={C.ink} /></pattern></defs>
    <ellipse class="s-shadow" cx="150" cy="462" rx={kind === 'wheels' ? 122 : 98} ry="9" fill={C.ink} opacity=".1" />
    {kind !== 'wheels' && <Legs look={look} />}
    <g class="s-body">{kind === 'wheels' && <Chair look={look} />}
      {!front(left) && <Arms side={-1} how={left} look={look} />}{!front(right) && <Arms side={1} how={right} look={look} />}
      <g class="s-head s-behind"><Back {...{ kind, look }} /></g>
      <path d={BODY} fill={`url(#${id})`} /><path d="M196 162C229 184 236 220 237 240C241 288 226 326 196 333H176C206 300 214 214 196 162Z" fill={`url(#${dots})`} opacity=".3" />
      <path d="M128 150C132 172 168 172 172 150L170 128H130Z" fill={look.deep} />
      {kind === 'shop' && <path d="M112 196C136 206 164 206 188 196L206 333H94Z" fill="#fff" stroke={C.ink} stroke-width="3" stroke-linejoin="round" />}
      <g class="s-head">
        <path d="M108 100C106 66 124 54 150 54C177 54 194 66 192 100C191 130 174 149 150 149C126 149 109 130 108 100Z" fill={look.skin} />
        <g fill={C.orange} opacity=".28"><ellipse cx="120" cy="116" rx="9" ry="7" /><ellipse cx="180" cy="116" rx="9" ry="7" /></g>
        {kind !== 'uncle' && <path class="s-eyes" d="M127 101q6 -8 12 0M161 101q6 -8 12 0" fill="none" stroke={C.ink} stroke-width="3.8" stroke-linecap="round" />}
        <path d="M130 115C142 119 158 119 170 115C170 133 162 141 150 141C138 141 130 133 130 115Z" fill="#fff" /><path d="M139 135C144 130 156 130 161 135C158 139 155 141 150 141C145 141 142 139 139 135Z" fill="#E8607A" />
        <Front {...{ kind, look }} /></g>
      {holds === 'tray' && <Tray />}
      {front(left) && holds !== 'none' && <Arms side={-1} how="hold" look={look} />}{front(right) && holds !== 'none' && <Arms side={1} how="hold" look={look} />}
    </g></svg>;
}
