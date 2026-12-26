import type { Metadata } from "next";
import { Experiment } from "./experiment";
import "./lab.css";

export const metadata: Metadata = {
  title: "Systems lab",
  alternates: { canonical: "/lab" },
  robots: { index: false },
};

export default async function Lab({ searchParams }: PageProps<"/lab">) {
  const { look } = await searchParams;
  const night = look !== "diorama";
  return (
    <main className="frame lab" id="main-content">
      <div className="lab-heading">
        <div>
          <p className="eyebrow">Systems lab / Simulated sensor data</p>
          <h1 className="display-heading">Neural Parking</h1>
        </div>
        <nav className="action-row" aria-label="Lighting">
          <a aria-current={night ? "page" : undefined} href="/lab?look=night">Night</a>
          <a aria-current={night ? undefined : "page"} href="/lab?look=diorama">Diorama</a>
        </nav>
      </div>
      <Experiment night={night} autoLoad={look === "night" || look === "diorama"} />
    </main>
  );
}
