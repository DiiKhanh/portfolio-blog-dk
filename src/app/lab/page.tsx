import type { Metadata } from "next";
import { Experiment } from "./experiment";
import { Scenes } from "./scenes";
import "./lab.css";

const URL = "https://portfolio-blog-dk.vercel.app/lab";
const title = "Systems lab";
const description =
  "A 3D parking lot driven by simulated bay sensors, and a step-by-step view of an email moving through a queue.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: `${title} | Khanh Pham`,
    description,
    url: URL,
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
  alternates: { canonical: URL },
};

export default function Lab() {
  return (
    <main className="frame lab" id="main-content" tabIndex={-1}>
      <Scenes current="/lab" />
      <div className="lab-heading">
        <p className="eyebrow">Systems lab / Simulated sensor data</p>
        <h1 className="display-heading">Neural Parking</h1>
      </div>
      <Experiment />
    </main>
  );
}
