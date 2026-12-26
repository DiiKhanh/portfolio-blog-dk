import { bayName, type parking, type delivery } from "./scenarios";

export function Plan({ state }: { state: typeof parking[number] | typeof delivery[number] }) {
  return (
    <svg viewBox="0 0 480 280" fill="none" stroke="currentColor" strokeWidth="2">
      {"bays" in state ? (
        <>
          <path d="M50 140h380" strokeDasharray="16 12" />
          <path d="M36 110v60" strokeWidth="10" strokeDasharray="8 4" />
          {Array.from(state.bays, (bay, i) => (
            <g key={i} transform={`translate(${96 + (i % 4) * 96} ${i < 4 ? 70 : 210})`}>
              <rect x="-45" y="-50" width="90" height="100" stroke="var(--foreground-muted)" />
              {bay === "0" ? <>
                  <circle r="27" strokeWidth="3" />
                  <text y="7" textAnchor="middle" fill="currentColor" stroke="none" fontSize="21">{bayName(i)}</text>
                </> : (
                <>
                  <rect x="-24" y="-40" width="48" height="80" rx="8" fill="var(--foreground-muted)" />
                  <path d="M-19 -26h38l-4 13h-30zM-16 16h32l3 9h-38z" fill="var(--background)" stroke="none" />
                </>
              )}
            </g>
          ))}
        </>
      ) : (
        <>
          <path d="M128 142h56l-10 -10m10 10l-10 10m122 -10h56l-10 -10m10 10l-10 10" />
          {["API", "Kafka", "Sent"].map((name, i) => (
            <g key={name} transform={`translate(${72 + i * 168} 0)`}>
              <text y="218" textAnchor="middle" fill="currentColor" stroke="none" fontSize="21">{name}</text>
              {state.stage === ["api", "queue", "sent"][i] && <circle cy="53" r="9" fill="currentColor" />}
              <path d="M-50 178h100" />
              {Array.from({ length: [3, state.queued, state.sent][i] }, (_, j) => (
                <rect key={j} x="-40" y={146 - j * 36} width="80" height="26" fill={i ? "currentColor" : "none"} />
              ))}
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
