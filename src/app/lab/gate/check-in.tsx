"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTheme } from "next-themes";
import type { mount } from "./stage";

const plates = ["TEST248", "TEST249"] as const;
export type Phase = "still" | "arriving" | "review" | "leaving" | "clear";

type Movement = { plate: string; recorded: boolean };

export function CheckIn() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const crop = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mount> | null>(null);
  const view = useRef({ elapsed: 0, angle: 0 });
  const { resolvedTheme } = useTheme();
  const [mode, setMode] = useState<"poster" | "loading" | "ready" | "failed">("poster");
  const [phase, setPhase] = useState<Phase>("still");
  const [online, setOnline] = useState(true);
  const [entries, setEntries] = useState<Movement[]>([]);
  const [car, setCar] = useState(0);
  const active = mode === "loading" || mode === "ready";
  const ready = mode === "ready";
  const plate = plates[car];
  const pending = entries.some(entry => !entry.recorded);
  const receipt = phase === "leaving" || phase === "clear";
  const recorded = entries.filter(entry => entry.recorded);
  const reduced = useRef(false);

  function changePhase(next: Phase) {
    view.current.elapsed = 0;
    setPhase(next);
  }

  const initialize = useEffectEvent(() => {
    if (mode === "loading") {
      reduced.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduced.current && phase === "still") changePhase("arriving");
      setMode("ready");
    }
    return { phase, plate };
  });

  useEffect(() => {
    const target = canvas.current;
    const guide = crop.current;
    if (!active || !target || !guide) return;
    let cancelled = false;
    const fail = () => {
      if (!cancelled) setMode("failed");
    };
    target.addEventListener("webglcontextlost", fail);
    import("./stage").then(({ mount }) => {
      if (cancelled) return;
      viewer.current = mount(target, guide, resolvedTheme === "dark", view.current, setPhase, fail);
      const initial = initialize();
      viewer.current.show(initial.phase, initial.plate);
    }).catch(fail);
    return () => {
      cancelled = true;
      target.removeEventListener("webglcontextlost", fail);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [active, resolvedTheme]);

  useEffect(() => {
    viewer.current?.show(phase, plate);
  }, [phase, plate, ready]);

  function connect() {
    setOnline(!online);
    if (!online && pending) {
      // A retry updates the same local ticket. Its identity survives the outage.
      setEntries(list => list.map(entry => entry.recorded ? entry : { ...entry, recorded: true }));
    }
  }

  function advance() {
    if (!active) return setMode("loading");
    if (!ready) return;
    if (phase === "still") return changePhase("arriving");
    if (phase === "review") {
      setEntries(list => [...list, { plate, recorded: online }]);
      return changePhase("leaving");
    }
    if (phase !== "clear") return;
    if (pending) return connect();
    if (car === 0) {
      setCar(1);
      return changePhase("arriving");
    }
    setCar(0);
    setEntries([]);
    setOnline(true);
    changePhase(reduced.current ? "still" : "arriving");
  }

  const message = {
    still: "Motion is off. Play to bring the first car to the gate.",
    arriving: "The car is pulling up to the barrier.",
    review: `Suggested plate ${plate}. Check it against the car.`,
    leaving: pending ? `Waiting on the phone · ${plate}` : `Entry recorded · ${plate}`,
    clear: pending ? `Waiting on the phone · ${plate}. Reconnect to send it.`
      : car === 0 ? online ? "Disconnect before the next car to try an outage." : "Confirm the next car while offline."
      : `${plate} recorded once. Reconnecting won’t add another entry.`,
  }[phase];
  const action = {
    still: "Play motion", arriving: "Reading plate…", review: "Confirm entry",
    leaving: "Car entering…", clear: pending ? "Reconnect" : car === 0 ? "Next car" : "Start again",
  }[phase];
  const busy = mode === "loading" || (ready && (phase === "arriving" || phase === "leaving"));

  return (
    <>
      <div
        className="gate-scene"
        data-ready={ready || undefined}
        role="img"
        tabIndex={ready ? 0 : undefined}
        aria-label={ready ? `${message} Use left and right arrows to turn, Home to reset.` : "An iPhone frames TEST248 on a car at a parking barrier."}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") viewer.current?.turn(-5);
          else if (event.key === "ArrowRight") viewer.current?.turn(5);
          else if (event.key === "Home") viewer.current?.reset();
          else return;
          event.preventDefault();
        }}
      >
        <div className="gate-poster" />
        {active && (
          <>
            <canvas key={resolvedTheme} ref={canvas} />
            <div className="gate-phone" aria-hidden="true">
              <div className="gate-top">9:41 <i /> ▰</div>
              <div className="gate-station">
                NORTH GATE <span className={online ? "" : "offline"}>● {online ? "Online" : "Offline"}</span>
              </div>
              <strong>{receipt ? "Gate receipt" : "Plate check-in"}</strong>
              <div className="gate-guide" hidden={receipt}>
                <canvas ref={crop} width={420} height={240} />
              </div>
              {receipt ? (
                <div className="gate-receipt">
                  <h2>{pending ? "Pending actions" : "Entry ticket"}</h2>
                  <small>PLATE NUMBER</small>
                  <b>{plate}</b>
                  <div className={pending ? "offline" : ""}>{pending ? "↙ Entry · Pending" : "✓ COMMITTED"}</div>
                  <strong className={pending ? "offline" : ""}>{pending ? "Waiting on phone" : "Entry recorded"}</strong>
                  <p>{pending ? "Saved offline" : `Event ID · #${car + 1}`}</p>
                </div>
              ) : (
                <div className="gate-ticket">
                  <small>{phase === "review" ? "SUGGESTED PLATE" : "CAMERA GUIDE"}</small>
                  <b>{phase === "review" ? plate : "·······"}</b>
                  <div>✓ Entry　　 ↗ Exit</div>
                  <strong>{phase === "review" ? "↙ Review entry" : "Frame plate"}</strong>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <div className="lab-event gate-actions">
        <p role="status">{ready ? message : "Check in two cars. Try one offline."}</p>
        <div className="action-row">
          <button className="filled-action" aria-disabled={busy} onClick={advance}>
            {ready ? action : mode === "failed" ? "Retry 3D" : active ? "Loading 3D…" : "Load 3D"}
          </button>
          {ready && !(pending && phase === "clear") &&
            <button onClick={connect}>{online ? "Disconnect" : "Reconnect"}</button>}
        </div>
      </div>
      {ready && (
        <div className="lab-tools gate-tools">
          <p>Drag sideways to turn</p>
          <div className="action-row">
            <button onClick={() => viewer.current?.turn(-5)}>Turn left</button>
            <button onClick={() => viewer.current?.turn(5)}>Turn right</button>
            <button onClick={() => viewer.current?.reset()}>Reset view</button>
          </div>
        </div>
      )}
      {mode === "failed" && <p role="alert">3D unavailable. The picture shows the suggested plate before confirmation.</p>}
      {ready && (
        <div className="gate-log">
          <p className="eyebrow">Gate history · {recorded.length} recorded</p>
          <ol>{recorded.map((entry, index) => <li key={entry.plate}>#{index + 1} · {entry.plate} · Entry</li>)}</ol>
        </div>
      )}
    </>
  );
}
