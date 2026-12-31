const ink = '#1F1B3A', orange = '#F04E23', sun = '#FFC33D', pink = '#FF9EC4', sky = '#63B7E6', teal = '#17857C', wood = '#8A4B22';

/** What walkers carry, by product icon name. */
export default function Thing({ name }: { name: string }) {
  const art: Record<string, preact.ComponentChildren> = {
    coupon: <><path d="M36 20L150 12L156 104L42 112Z" fill={sun} /><path d="M30 28H146V74C138 75 138 87 146 88V118H30V88C38 87 38 75 30 74Z" fill={orange} /><rect x="86" y="42" width="46" height="46" rx="3" fill="#fff" /><path d="M92 48h13v13H92zM113 48h13v13h-13zM92 69h13v13H92zM113 69h6v6h-6zM121 76h5v6h-5z" fill={ink} /><path d="M42 48h32M42 60h22" stroke="#fff" stroke-width="7" stroke-linecap="round" /></>,
    flyer: <><path d="M58 18L130 10L140 116L68 124Z" fill={pink} /><path d="M46 14L122 18L116 124L40 120Z" fill="#fff" stroke={ink} stroke-width="4" stroke-linejoin="round" /><path d="M55 28L113 31L110 72L53 69Z" fill={sky} /><circle cx="96" cy="44" r="8" fill={sun} /><path d="M53 69L70 48L84 62L93 54L110 72Z" fill={teal} /><path d="M54 84l50 3M53 98l34 2" stroke={ink} stroke-width="6" stroke-linecap="round" /></>,
    sample: <><path d="M44 58H136L128 124H52Z" fill={sun} /><path d="M40 52H140V68H40Z" fill={orange} /><path d="M66 18h18v10c8 4 10 10 10 24H56c0-14 2-20 10-24z" fill={sky} /><rect x="64" y="10" width="22" height="11" rx="3" fill={ink} /><path d="M104 26h22v26h-22z" fill={pink} /><path d="M104 26l11-10 11 10z" fill="#E2669B" /></>,
    cap: <><path d="M36 92C32 42 64 22 90 22C120 22 142 44 138 92C106 82 68 82 36 92Z" fill={teal} /><path d="M88 22C72 40 68 62 70 85M94 22C110 40 112 62 108 85" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" /><path d="M34 90C66 78 110 78 140 90C156 98 160 112 150 116C118 100 66 100 40 110C32 106 30 98 34 90Z" fill={orange} /><circle cx="90" cy="20" r="6" fill={sun} /><circle cx="90" cy="60" r="14" fill="#fff" /></>,
    survey: <><path d="M46 20H130V126H46Z" fill={wood} /><path d="M54 30H122V118H54Z" fill="#fff" /><rect x="70" y="10" width="36" height="20" rx="6" fill={ink} /><path d="M62 50l6 6 10 -12M62 74l6 6 10 -12M62 98l6 6 10 -12" stroke={orange} stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" /><path d="M88 52h24M88 76h20M88 100h24" stroke={ink} stroke-width="5" stroke-linecap="round" opacity=".6" /><path d="M128 92l18 -44 12 5 -18 44 -13 8z" fill={sun} /></>,
  };
  return <svg class="thing" viewBox="20 0 145 130" aria-hidden="true" focusable="false">{art[name] ?? art.flyer}</svg>;
}
