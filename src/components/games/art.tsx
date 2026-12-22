/** Small drawings for the games page. One palette, no gradients. */
const P = "#ffb9c4";
const D = "#f593a4";
const I = "#fff1ec";
const R = "#d8264a";
const K = "#26070f";

const wrap = (children: React.ReactNode) => (
  <svg viewBox="0 0 240 130" className="h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
    {children}
  </svg>
);
const frame = (x: number, y: number, w: number, h: number, fill: string, extra: React.SVGProps<SVGRectElement> = {}) => (
  <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="4" fill={fill} {...extra} />
);

export const ART: Record<string, React.ReactNode> = {
  faceoff: wrap(
    <>
      {[12, 40, 78, 106].map((y) => frame(24, y - 4, 16, 22, D))}
      {[12, 40, 78, 106].map((y) => (
        <g key={y}>{frame(200, y - 4, 16, 22, D)}</g>
      ))}
      <path d="M46 19h14v28H46M60 33h14M46 85h14v28H46M60 99h14M74 33v66M74 66h10M194 19h-14v28h14M180 33h-14M194 85h-14v28h14M180 99h-14M166 33v66M166 66h-10" fill="none" stroke={R} strokeWidth="3" />
      {frame(92, 25, 56, 82, I)}
      <path d="m120 44 6.5 14 15 1.8-11 10.3 2.9 15-13.4-7.4-13.4 7.4 2.9-15-11-10.3 15-1.8z" fill={R} />
    </>
  ),
  veto: wrap(
    <>
      {[0, 1, 2, 3].flatMap((c) =>
        [0, 1].map((r) => {
          const x = 48 + c * 38;
          const y = 12 + r * 56;
          const safe = c === 2 && r === 0;
          return (
            <g key={`${c}${r}`}>
              <rect x={x} y={y} width="30" height="48" rx="3" fill={safe ? P : "#6b1a2e"} />
              {!safe && <path d={`m${x + 7} ${y + 16} 16 16m0-16-16 16`} stroke={D} strokeWidth="4" strokeLinecap="round" />}
              {safe && <path d={`m${x + 8} ${y + 25} 5 6 10-13`} stroke={K} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          );
        })
      )}
    </>
  ),
  coin: wrap(
    <>
      <ellipse cx="120" cy="117" rx="34" ry="5" fill={K} />
      <g transform="rotate(-18 120 58)">
        <ellipse cx="120" cy="64" rx="46" ry="38" fill={R} />
        <ellipse cx="120" cy="56" rx="46" ry="38" fill={P} />
        <ellipse cx="120" cy="56" rx="36" ry="29" fill="none" stroke={D} strokeWidth="4" />
        <path d="M110 42v28l24-14z" fill={K} />
      </g>
      <path d="M52 92c-6-12-7-24-3-38M188 92c6-12 7-24 3-38" stroke={D} strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  match: wrap(
    <>
      <rect x="66" y="22" width="60" height="90" rx="6" fill="#8d2a41" transform="rotate(-13 96 67)" />
      <rect x="92" y="16" width="62" height="94" rx="6" fill={D} />
      <g transform="rotate(14 150 66)">
        <rect x="122" y="18" width="62" height="94" rx="6" fill={I} />
        <path d="M153 80c-12-9-18-15-18-23 0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 8-6 14-18 23z" fill={R} />
      </g>
    </>
  ),
  wheel: wrap(
    <>
      <rect x="0" y="26" width="240" height="80" fill={K} />
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} fill={I}>
          <rect x={4 + i * 17.5} y="31" width="9" height="6" rx="1" />
          <rect x={4 + i * 17.5} y="95" width="9" height="6" rx="1" />
        </g>
      ))}
      {[-14, 38, 94, 150, 206].map((x, i) => (
        <rect key={x} x={x} y="42" width="48" height="48" rx="2" fill={i === 2 ? P : i % 2 ? "#8d2a41" : "#6b1a2e"} />
      ))}
      <path d="M118 104l-11 18h22zM118 28l-11-18h22z" fill={R} />
    </>
  ),
  slots: wrap(
    <>
      <rect x="42" y="22" width="142" height="90" rx="10" fill={R} />
      {[52, 96, 140].map((x) => (
        <rect key={x} x={x} y="38" width="36" height="52" rx="3" fill={I} />
      ))}
      <path d="M62 52v24l18-12z" fill={K} />
      <path d="m114 50 4 9 10 1-7.5 7 2 10-8.5-5-8.5 5 2-10-7.5-7 10-1z" fill={R} />
      <path d="M158 80c-8-6-11-9-11-14 0-4 2.5-6 5.5-6 2.5 0 4.5 1 5.5 4 1-3 3-4 5.5-4 3 0 5.5 2 5.5 6 0 5-3 8-11 14z" fill={R} />
      <path d="M184 74h14V34" stroke={D} strokeWidth="6" fill="none" strokeLinejoin="round" />
      <circle cx="198" cy="28" r="10" fill={P} />
    </>
  ),
  double: wrap(
    <>
      <g transform="rotate(-9 90 70)">
        <path d="M34 36h110v18a11 11 0 0 0 0 22v18H34V76a11 11 0 0 0 0-22z" fill={D} />
        <path d="M112 40v50" stroke={K} strokeWidth="3" strokeDasharray="5 5" />
      </g>
      <g transform="rotate(7 150 70)">
        <path d="M94 40h110v18a11 11 0 0 0 0 22v18H94V80a11 11 0 0 0 0-22z" fill={I} />
        <path d="M172 44v50" stroke={R} strokeWidth="3" strokeDasharray="5 5" />
        <path d="M122 54v30l25-15z" fill={R} />
      </g>
    </>
  ),
  gauntlet: wrap(
    <>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i}>
          <rect x={14 + i * 31} y={92 - i * 11} width="26" height={26 + i * 11} rx="3" fill={i < 4 ? P : "#6b1a2e"} />
          {i < 4 && <path d={`m${20 + i * 31} ${106 - i * 11} 5 6 9-12`} stroke={K} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      ))}
      <path d="M212 22V2l18 7-18 7" fill={R} stroke={R} strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
};
