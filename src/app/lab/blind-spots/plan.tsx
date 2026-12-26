import { bays, boxes, frame, hang, pitch, rail, shadow, type Reading } from "./lot";

/** The lot from above, drawn in the page's own colours. It answers the same question as the 3D scene. */
export function Plan({ along, height, readings }: { along: number; height: number; readings: Reading[] }) {
  const { eye, aim } = hang(along, height);
  const way = Math.atan2(aim.x - eye.x, eye.z - aim.z);
  const edge = Math.atan(frame.across);
  const side = (turn: number) => `${eye.x + Math.sin(way + turn) * 60} ${eye.z - Math.cos(way + turn) * 60}`;
  return (
    <svg viewBox="-13 -10.6 26 23.4" fill="none" stroke="currentColor" strokeWidth="0.1">
      <defs>
        <pattern id="unseen" width="0.42" height="0.42" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0v0.42" stroke="var(--foreground-muted)" strokeWidth="0.16" />
        </pattern>
        <clipPath id="lot"><path d="M-12-10.2h24v18.2h-24z" /></clipPath>
      </defs>
      <g clipPath="url(#lot)">
        <path d={`M${eye.x} ${eye.z}L${side(-edge)}L${side(edge)}z`} fill="var(--background)" stroke="none" opacity="0.75" />
        {boxes.map((box, i) => (
          <polygon key={i} points={shadow(eye, box).join(" ")} fill="url(#unseen)" stroke="none" />
        ))}
      </g>
      {bays.map(({ name, kind, x, z }, i) => {
        const [body] = boxes.filter(box => box.bay === i);
        const unsure = readings[i] === "unsure";
        return (
          <g key={name}>
            <rect x={x - pitch / 2 + 0.1} y={z - 2.5} width={pitch - 0.2} height="5" stroke="var(--foreground-muted)"
              strokeDasharray={unsure ? "0.3 0.25" : undefined} />
            {kind !== "-" && (
              <g transform={`translate(${x} ${z}) scale(1 ${z < 0 ? -1 : 1})`} stroke="none" opacity={unsure ? 0.45 : 1}>
                <rect x={-body.wide / 2} y={-body.long / 2} width={body.wide} height={body.long} rx="0.45" fill="var(--foreground-muted)" />
                <path d={kind === "v" ? "M-0.8-1.75h1.6l-0.12 0.75h-1.36z" : "M-0.78-1.05h1.56l-0.16 0.65h-1.24zM-0.62 1.3h1.24l0.14 0.4h-1.52z"} fill="var(--art)" />
              </g>
            )}
            {readings[i] === "free" && <circle cx={x} cy={z} r="0.95" fill="var(--art)" strokeWidth="0.16" />}
            {unsure && <text x={x} y={z + 0.65} textAnchor="middle" fontSize="1.9" fontWeight="700" fill="var(--foreground)"
              stroke="var(--art)" strokeWidth="0.35" paintOrder="stroke">?</text>}
            <text x={x} y={z < 0 ? -3.65 : 1.05} textAnchor="middle" fontSize="0.95" fill="var(--foreground)" stroke="none">{name}</text>
          </g>
        );
      })}
      <path d={`M${-rail.reach - 0.7} ${rail.z + 0.35}h${rail.reach * 2 + 1.4}`} stroke="var(--foreground-muted)" />
      <g transform={`translate(${eye.x} ${eye.z}) rotate(${way * 180 / Math.PI})`} fill="currentColor" stroke="none">
        <rect x="-0.45" y="-0.1" width="0.9" height="1.3" rx="0.15" />
        <path d="M-0.25-0.1L-0.5-0.6h1L0.25-0.1z" />
      </g>
      <text x={eye.x + (along < 0.8 ? 1 : -1)} y={eye.z - 0.1} textAnchor={along < 0.8 ? "start" : "end"} fontSize="0.95"
        fill="var(--foreground)" stroke="none">Camera</text>
    </svg>
  );
}
