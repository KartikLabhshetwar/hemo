const ARTERY = 'M 70 84 C 130 84 150 50 200 50 S 270 84 330 84 S 410 50 460 50 S 530 84 590 84';
const VEIN = 'M 590 116 C 530 116 510 150 460 150 S 390 116 330 116 S 250 150 200 150 S 130 116 70 116';
const CELLS = [0, 1, 2, 3, 4];

function Vessel({ path, color }: { path: string; color: string }) {
  return (
    <g className={color}>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" opacity="0.16" />
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      {CELLS.map((n) => (
        <ellipse
          key={n}
          className="cell"
          rx="7"
          ry="5"
          fill="currentColor"
          style={{ offsetPath: `path("${path}")`, animationDelay: `${-n}s` }}
        />
      ))}
    </g>
  );
}

function Organ({ x, name, detail }: { x: number; name: string; detail: string }) {
  return (
    <g>
      <rect x={x - 62} y="60" width="124" height="80" rx="16" className="fill-fd-card stroke-fd-border" strokeWidth="1.5" />
      <text x={x} y="97" textAnchor="middle" className="fill-fd-foreground text-[15px] font-semibold">
        {name}
      </text>
      <text x={x} y="118" textAnchor="middle" className="fill-fd-muted-foreground font-mono text-[9px]">
        {detail}
      </text>
    </g>
  );
}

export function Circulation() {
  return (
    <svg
      viewBox="0 0 660 200"
      role="img"
      aria-label="A request goes from a visitor through your relay to your machine, and the response comes back the same way."
      className="w-full"
    >
      <Vessel path={ARTERY} color="text-artery" />
      <Vessel path={VEIN} color="text-vein" />
      <text x="200" y="28" textAnchor="middle" className="fill-artery text-[13px] font-medium">
        request
      </text>
      <text x="460" y="184" textAnchor="middle" className="fill-vein text-[13px] font-medium">
        response
      </text>
      <Organ x={70} name="A visitor" detail="any browser" />
      <Organ x={330} name="Your relay" detail="hemo server" />
      <Organ x={590} name="Your machine" detail="hemo http 3000" />
    </svg>
  );
}
