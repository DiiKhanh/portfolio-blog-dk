"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { bayName, delivery, parking } from "./scenarios";
import { Plan } from "./plan";
import type { mount } from "./renderer";

export function Experiment() {
  const [index, setIndex] = useState(0);
  const [reading, setReading] = useState(0);
  const [email, setEmail] = useState(0);
  const [mode, setMode] = useState<"plan" | "loading" | "ready" | "failed">("plan");
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mount> | null>(null);
  const active = mode === "loading" || mode === "ready";
  const ready = mode === "ready";
  const initialStep = useEffectEvent(() => index);
  const state = parking[ready ? reading : index];
  const free = Array.from(state.bays).flatMap((bay, i) => bay === "0" ? [bayName(i)] : []);
  const message = delivery[email];

  useEffect(() => {
    const target = canvas.current;
    if (!active || !target) return;
    let cancelled = false;
    function fail() {
      if (!cancelled) setMode("failed");
    }
    target.addEventListener("webglcontextlost", fail);
    import("./renderer").then(({ mount }) => {
      if (cancelled) return;
      const step = initialStep();
      setReading(step);
      viewer.current = mount(target, step, () => {
        if (!cancelled) setMode("ready");
      }, fail, setReading);
    }).catch(fail);

    return () => {
      cancelled = true;
      target.removeEventListener("webglcontextlost", fail);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [active]);

  useEffect(() => {
    viewer.current?.update(index);
  }, [index, ready]);

  return (
    <>
      <div className="lab-view" data-ready={ready || undefined} role="img" aria-label={`Parking lot. Free bays ${free.join(", ")}.`}>
        <Plan state={state} />
        {active && <canvas ref={canvas} />}
      </div>
      <div className="lab-tools">
        <div className="action-row">
          <button aria-disabled={mode === "loading"} onClick={() => setMode(ready ? "plan" : "loading")}>
            {{ plan: "Load 3D", loading: "Loading 3D...", ready: "Show plan", failed: "Retry 3D" }[mode]}
          </button>
          {ready && (
            <>
              <button onClick={() => viewer.current?.turn(-30)}>Turn left</button>
              <button onClick={() => viewer.current?.turn(30)}>Turn right</button>
              <button onClick={() => viewer.current?.reset()}>Reset view</button>
            </>
          )}
        </div>
        {ready && <p>Drag sideways to orbit</p>}
      </div>
      {mode === "failed" && <p role="alert">3D unavailable. The diagram still follows each event.</p>}
      <div className="lab-event">
        <div role="status" aria-atomic="true">
          <p className="eyebrow">{free.length} free / 8 bays · {free.join("  ")}</p>
          <p>{state.note}</p>
        </div>
        <div className="action-row">
          {/* Always present, so Next event does not move under the finger. */}
          <button aria-disabled={index === 0} onClick={() => setIndex(Math.max(0, index - 1))}>Previous</button>
          <button className="filled-action" onClick={() => setIndex((index + 1) % parking.length)}>
            {index === parking.length - 1 ? "Start again" : "Next event"}
          </button>
        </div>
      </div>
      <Link prefetch={false} href="/projects/neural-parking">Read about Neural Parking</Link>
      <section className="section-rule lab-mail" aria-label="Worklane">
        <div role="img" aria-label={`Worklane. ${message.queued} queued, ${message.sent} sent.`}>
          <Plan state={message} />
        </div>
        <div>
          <p className="eyebrow">Worklane / Simulated requests</p>
          <h2>When does an email leave?</h2>
          <p>The dot tracks the third request through the queue.</p>
          <p className="lab-note" aria-live="polite">{message.note}</p>
          <div className="action-row">
            <button onClick={() => setEmail((email + 1) % delivery.length)}>
              {email === delivery.length - 1 ? "Reset requests" : "Next request step"}
            </button>
            <Link prefetch={false} href="/projects/worklane">Read about Worklane</Link>
          </div>
        </div>
      </section>
    </>
  );
}
