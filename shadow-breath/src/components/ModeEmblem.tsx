import type { CSSProperties } from 'react';

/**
 * Premium filled mode emblems for the title-screen bands, drawn in the
 * app icon's language (diamond/torii/blade motifs, gold center accents)
 * with glossy accent gradients, dark detail cut-ins, and light cores.
 * Keyed by HomeModeCard id; unique gradient ids per mode. Campaign gets
 * its own gold torii-in-diamond emblem (CampaignEmblem).
 *
 * Each ModeEmblem also renders the earlier line glyph as a sibling svg;
 * CSS shows filled glyphs on wide screens and line glyphs at <=820px,
 * where filled details (lantern ribs, sword hilts) would turn to mush.
 */
type Glyph = (gid: string) => React.ReactNode;

const DARK = 'rgba(0,0,0,.3)';

const flame: Glyph = (gid) => (
  <>
    <path
      fillRule="evenodd"
      fill={`url(#${gid})`}
      d="M256 146C290 194 324 228 324 284a68 68 0 1 1-136 0c0-56 34-90 68-138ZM256 218c20 30 36 46 36 72a36 36 0 1 1-72 0c0-26 16-42 36-72Z"
    />
    <circle cx="338" cy="174" r="10" fill={`url(#${gid})`} />
    <circle cx="360" cy="212" r="6" fill={`url(#${gid})`} opacity=".75" />
  </>
);

const crown: Glyph = (gid) => (
  <>
    <path fill={`url(#${gid})`} d="M158 346V216l66 56 32-84 32 84 66-56v130Z" />
    <circle cx="158" cy="207" r="13" fill={`url(#${gid})`} />
    <circle cx="256" cy="177" r="15" fill={`url(#${gid})`} />
    <circle cx="354" cy="207" r="13" fill={`url(#${gid})`} />
    <rect x="158" y="346" width="196" height="24" rx="9" fill={`url(#${gid})`} />
    <circle cx="256" cy="302" r="12" fill={DARK} />
    <circle cx="198" cy="315" r="8" fill={DARK} />
    <circle cx="314" cy="315" r="8" fill={DARK} />
  </>
);

const lantern: Glyph = (gid) => (
  <>
    <circle cx="256" cy="158" r="17" fill="none" stroke={`url(#${gid})`} strokeWidth="11" />
    <rect x="251" y="172" width="10" height="26" fill={DARK} />
    <path d="M224 204h64l-10-26h-44Z" fill={DARK} />
    <rect x="196" y="202" width="120" height="130" rx="54" fill={`url(#${gid})`} />
    <path d="M224 208c-8 34-8 82 0 118M288 208c8 34 8 82 0 118" fill="none" stroke={DARK} strokeWidth="7" strokeLinecap="round" />
    <circle cx="256" cy="266" r="36" fill="#ffffff" opacity=".22" />
    <circle cx="256" cy="266" r="22" fill="#fff3d6" />
    <ellipse cx="256" cy="260" rx="10" ry="16" fill="#ffd98a" />
    <rect x="228" y="332" width="56" height="14" rx="7" fill={DARK} />
    <rect x="250" y="346" width="12" height="28" rx="6" fill={`url(#${gid})`} />
    <circle cx="256" cy="388" r="9" fill={`url(#${gid})`} />
  </>
);

const sword = (gid: string, angle: number) => (
  <g transform={`rotate(${angle} 256 256)`}>
    <path d="M256 126 L273 164 L267 266 L245 266 L239 164 Z" fill={`url(#${gid})`} />
    <path d="M256 158 V248" stroke={DARK} strokeWidth="5" strokeLinecap="round" fill="none" />
    <rect x="222" y="264" width="68" height="15" rx="7.5" fill="#caa25e" />
    <rect x="248.5" y="279" width="15" height="36" rx="7" fill="#33291d" />
    <circle cx="256" cy="326" r="12" fill="#caa25e" />
  </g>
);

const arena: Glyph = (gid) => (
  <>
    {sword(gid, -38)}
    {sword(gid, 38)}
  </>
);

const toriiGlyph: Glyph = (gid) => (
  <>
    <path fill={`url(#${gid})`} d="M142 198Q256 164 370 198l-8 28Q256 200 150 226Z" />
    <rect x="245" y="196" width="22" height="52" rx="6" fill={`url(#${gid})`} />
    <rect x="178" y="248" width="156" height="22" rx="10" fill={`url(#${gid})`} />
    <rect x="204" y="210" width="26" height="154" rx="11" fill={`url(#${gid})`} />
    <rect x="282" y="210" width="26" height="154" rx="11" fill={`url(#${gid})`} />
    <circle cx="256" cy="308" r="10" fill="#f6d58a" />
  </>
);

const EMBLEMS: Record<string, { accent: string; glyph: Glyph; scale: number }> = {
  survival: { accent: '#f87171', glyph: flame, scale: 1.75 },
  bossRush: { accent: '#fbbf24', glyph: crown, scale: 1.5 },
  lanternDefense: { accent: '#34d399', glyph: lantern, scale: 1.6 },
  arena: { accent: '#a78bfa', glyph: arena, scale: 1.6 },
  training: { accent: '#38bdf8', glyph: toriiGlyph, scale: 1.35 },
};

/** Line glyphs (stroke, currentColor) — shown at <=820px for legibility. */
const LINE_GLYPHS: Record<string, React.ReactNode> = {
  survival: <path d="M256 158C292 208 318 238 318 288a62 62 0 1 1-124 0C194 238 220 208 256 158Z" />,
  bossRush: <path d="M168 338 168 218 232 278 256 196 280 278 344 218 344 338Z" />,
  lanternDefense: (
    <>
      <path d="M256 150v22M218 172h76" />
      <rect x="204" y="196" width="104" height="128" rx="38" />
      <path d="M256 196v128M218 348h76M256 348v30" />
    </>
  ),
  arena: <path d="M153 352 350 146M179 154l167 204" />,
  training: <path d="M146 206Q256 178 366 206M182 258h148M208 206v156M304 206v156" />,
};

function premiumDefs(id: string, accent: string) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stopColor="#ffffff" stopOpacity=".5" />
      <stop offset=".45" stopColor={accent} />
      <stop offset="1" stopColor={accent} />
    </linearGradient>
  );
}

export function ModeEmblem({ mode, className, style }: { mode: string; className?: string; style?: CSSProperties }) {
  const entry = EMBLEMS[mode] ?? EMBLEMS.arena;
  const gid = `mp-${mode}`;
  return (
    <span className={className} style={style} aria-hidden="true">
      <svg className="mode-emblem-filled" viewBox="0 0 512 512" focusable="false">
        <defs>{premiumDefs(gid, entry.accent)}</defs>
        <g transform={`translate(256 256) scale(${entry.scale}) translate(-256 -256)`}>{entry.glyph(gid)}</g>
      </svg>
      <svg className="mode-emblem-line" viewBox="0 0 512 512" focusable="false">
        <g
          transform="translate(256 256) scale(1.28) translate(-256 -256)"
          fill="none"
          stroke="currentColor"
          strokeWidth="26"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {LINE_GLYPHS[mode] ?? LINE_GLYPHS.arena}
        </g>
        {mode === 'lanternDefense' && <circle cx="256" cy="260" r="30" fill="currentColor" />}
      </svg>
    </span>
  );
}

/** Campaign emblem (widescreen-row mock remake): chunky double-diamond gold
 *  frame with a big torii gate breaking the inner line — kasagi curve, shimaki,
 *  nuki crossbeam, tapered pillars, dark gaku plaque, top sheen. */
export function CampaignEmblem({ className, style }: { className?: string; style?: CSSProperties }) {
  const gid = 'mp-campaign';
  return (
    <svg className={className} style={style} viewBox="0 0 512 512" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#ffedb8" />
          <stop offset=".45" stopColor="#eeba55" />
          <stop offset="1" stopColor="#a9711f" />
        </linearGradient>
      </defs>
      {/* double diamond frame */}
      <path d="M256 66 446 256 256 446 66 256Z" fill="rgba(24,14,2,.16)" stroke={`url(#${gid})`} strokeWidth="24" strokeLinejoin="round" />
      <path d="M256 106 406 256 256 406 106 256Z" fill="none" stroke="#f6d58a" strokeWidth="6" strokeLinejoin="round" opacity=".85" />
      {/* torii gate */}
      <path fill={`url(#${gid})`} d="M122 212Q256 170 390 212l-10 32Q256 208 132 244Z" />
      <path fill={`url(#${gid})`} d="M152 262Q256 236 360 262l-6 22Q256 260 158 284Z" />
      <rect x="168" y="300" width="176" height="22" rx="10" fill={`url(#${gid})`} />
      <path fill={`url(#${gid})`} d="M198 252h28l-5 140h-28Z" />
      <path fill={`url(#${gid})`} d="M286 252h28l5 140h-28Z" />
      <rect x="243" y="250" width="26" height="46" rx="5" fill="#6e4a12" opacity=".92" />
      <circle cx="256" cy="311" r="8" fill="#ffe9b0" />
      {/* top sheen on the kasagi curve */}
      <path d="M134 208Q256 178 378 208" fill="none" stroke="#fff6dc" strokeWidth="8" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}
