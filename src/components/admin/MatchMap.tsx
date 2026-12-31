import { useMemo, useState } from 'preact/hooks';
import { areaShapes } from '../../data/store';
import AreaMap from '../AreaMap';
import type { Lang } from '../../domain/types';
import type { Messages } from '../../lib/i18n';
/** Plain counts by area: candidates for the admin, check-ins for the business. Never points, never names. */
export default function MatchMap({ areaIds, counts, lang, m }: { lang: Lang; m: Pick<Messages, 'map'>; areaIds: string[]; counts: Record<string, number> }) {
  const [ok, setOk] = useState(true), none = useMemo(() => [] as string[], []), key = JSON.stringify(counts);
  const shown = useMemo(() => Object.fromEntries(Object.entries(counts).map(([k, n]) => [k, { kind: 'count' as const, n }])), [key]);
  const dim = useMemo(() => new Set(areaShapes().map((s) => s.properties.id).filter((id) => !areaIds.includes(id))), [areaIds.join()]);
  return ok ? <div class="walk-map"><AreaMap shapes={areaShapes()} {...{ lang, dim }} counts={shown} selected={none} focus={areaIds} label={m.map.mapLabel} limited="" onTap={() => {}} onFail={() => setOk(false)} /></div> : null;
}
