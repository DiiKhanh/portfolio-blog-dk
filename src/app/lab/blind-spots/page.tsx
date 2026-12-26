import type { Metadata } from "next";
import { Scenes } from "../scenes";
import { Experiment } from "./experiment";
import "../lab.css";
import "./blind-spots.css";

const URL = "https://portfolio-blog-dk.vercel.app/lab/blind-spots";
const title = "Blind spots";
const description =
  "A 3D parking lot drawn only from what one camera can see. Move the camera and find out which bays it misses.";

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

export default function BlindSpots() {
  return (
    <main className="frame lab" id="main-content" tabIndex={-1}>
      <Scenes current="/lab/blind-spots" />
      <div className="lab-heading">
        <p className="eyebrow">Neural Parking / Simulated camera</p>
        <h1 className="display-heading">Blind spots</h1>
      </div>
      <Experiment />
    </main>
  );
}
