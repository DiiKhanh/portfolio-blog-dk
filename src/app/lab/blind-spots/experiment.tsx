"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { bays, read, type Reading } from "./lot";
import { Plan } from "./plan";
import type { mount } from "./renderer";

// A low corner: the kind of place where a camera is easy to fix and sees too little.
const corner = { along: 0.08, height: 0.1 };
const middle = { along: 0.5, height: 0.88 };

export function Experiment() {
  const [along, setAlong] = useState(corner.along);
  const [height, setHeight] = useState(corner.height);
  const [measured, setMeasured] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [outside, setOutside] = useState(true);
  const [mode, setMode] = useState<"plan" | "loading" | "ready" | "failed">("plan");
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mount> | null>(null);
  const active = mode === "loading" || mode === "ready";
  const ready = mode === "ready";
  const start = useEffectEvent(() => ({ along, height }));
  const readings = read(along, height);
  const named = (reading: Reading) => bays.filter((_, i) => readings[i] === reading).map(({ name }) => name).join(", ");
  const free = named("free") || "none";
  const unsure = named("unsure");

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
      viewer.current = mount(target, start(), () => {
        if (!cancelled) setMode("ready");
      }, fail);
    }).catch(fail);

    return () => {
      cancelled = true;
      target.removeEventListener("webglcontextlost", fail);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [active]);

  useEffect(() => {
    viewer.current?.hang(along, height);
  }, [along, height, ready]);

  useEffect(() => {
    viewer.current?.travel(outside);
  }, [outside, ready]);

  useEffect(() => {
    viewer.current?.measure(measured);
  }, [measured, ready]);

  // The car park stands still for a moment, so it is recognised before the camera starts to measure it.
  useEffect(() => {
    if (!ready || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setMeasured(true), 1100);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!playing || !ready) return;
    viewer.current?.allow(true);
    const steps: [number, () => void][] = [
      [900, () => setMeasured(true)],
      [4600, () => { setAlong(middle.along); setHeight(middle.height); }],
      [8200, () => setPlaying(false)],
    ];
    const timers = steps.map(([after, act]) => setTimeout(act, after));
    return () => {
      timers.forEach(clearTimeout);
      viewer.current?.allow(false);
    };
  }, [playing, ready]);

  function play() {
    setOutside(true);
    setMeasured(false);
    setAlong(corner.along);
    setHeight(corner.height);
    setPlaying(true);
  }

  return (
    <>
      <div className="lab-view" data-ready={ready || undefined} role="img"
        aria-label={`Parking lot as one camera reads it. Free: ${free}. Not sure: ${unsure || "none"}.`}>
        <Plan along={along} height={height} readings={readings} />
        {active && <canvas ref={canvas} />}
      </div>
      {mode === "failed" && <p role="alert">3D unavailable. The plan still follows the camera.</p>}
      <div className="lab-sliders">
        <label>
          Slide the camera
          <input type="range" min="0" max="100" value={Math.round(along * 100)}
            aria-valuetext={`${Math.round(along * 100)}% of the way to the right`}
            onChange={event => setAlong(Number(event.target.value) / 100)} />
        </label>
        <label>
          Raise the camera
          <input type="range" min="0" max="100" value={Math.round(height * 100)}
            aria-valuetext={`${Math.round(height * 100)}% of the way up`}
            onChange={event => setHeight(Number(event.target.value) / 100)} />
        </label>
      </div>
      <div className="lab-event lab-reading">
        <div role="status" aria-atomic="true">
          <p className="eyebrow">{bays.length - readings.filter(reading => reading === "unsure").length} of {bays.length} bays read · Free {free}</p>
          <p>{unsure
            ? <>Not sure about <strong>{unsure}</strong>. Another car is in the way, or the bay is outside the picture.</>
            : "Every bay is in clear view from here."}</p>
        </div>
        <div className="action-row">
          <button className="filled-action" aria-disabled={mode === "loading"} onClick={() => {
            if (ready) setMeasured(!measured);
            else setMode("loading");
          }}>
            {ready ? measured ? "Show the car park" : "Show what the camera sees"
              : { plan: "Load 3D", loading: "Loading 3D...", failed: "Retry 3D" }[mode]}
          </button>
          {ready && (
            <button onClick={() => playing ? setPlaying(false) : play()}>{playing ? "Stop motion" : "Play motion"}</button>
          )}
        </div>
      </div>
      {ready && (
        <div className="lab-tools lab-view-tools">
          <p>Drag the picture to turn it</p>
          <div className="action-row">
            <button onClick={() => viewer.current?.turn(-30)}>Turn left</button>
            <button onClick={() => viewer.current?.turn(30)}>Turn right</button>
            <button onClick={() => viewer.current?.reset()}>Reset view</button>
            <button onClick={() => setOutside(!outside)}>{outside ? "Look through the lens" : "Step outside"}</button>
            <button onClick={() => {
              setOutside(true);
              setMeasured(false);
              setPlaying(false);
              setMode("plan");
            }}>Show plan</button>
          </div>
        </div>
      )}
      <section className="section-rule lab-notes" aria-label="What the scene shows">
        <div>
          <h2>Only what the lens can reach</h2>
          <p>Every point is a spot the camera has a clear line to. The far side of every car stays a dim outline: it is there, but the camera never saw it.</p>
        </div>
        <div>
          <h2>Hidden is not free</h2>
          <p>Hatched ground lies behind a car. A bay there may be empty or taken, so it gets a question mark instead of a guess.</p>
        </div>
        <div>
          <h2>Position decides</h2>
          <p>From a low corner the vans hide bays in both rows. Raise the camera, bring it to the middle, and every bay can be read.</p>
        </div>
      </section>
      <p className="lab-source">
        The lot, the cars and the camera are invented.{" "}
        <Link prefetch={false} href="/projects/neural-parking">Neural Parking</Link>{" "}
        reads plates with cameras at the gate and uses sensors to keep track of free bays.
      </p>
    </>
  );
}
