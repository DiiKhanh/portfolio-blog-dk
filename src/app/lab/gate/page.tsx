import type { Metadata } from "next";
import Link from "next/link";
import { Scenes } from "../scenes";
import { CheckIn } from "./check-in";
import "../lab.css";
import "./gate.css";

const url = "https://portfolio-blog-dk.vercel.app/lab/gate";
const title = "Gate check-in";
const description = "Confirm a suggested plate, disconnect the phone and see how a parking entry survives an outage.";

export const metadata: Metadata = {
  title, description,
  openGraph: {
    title: `${title} | Khanh Pham`, description, url, type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
  alternates: { canonical: url },
};

export default function Gate() {
  return (
    <main className="frame lab" id="main-content" tabIndex={-1}>
      <Scenes current="/lab/gate" />
      <div className="gate-experiment">
        <div className="lab-heading">
          <p className="eyebrow">Neural Parking Rebuild / Simulated entries</p>
          <h1 className="display-heading">Gate check-in</h1>
        </div>
        <CheckIn />
      </div>
      <p className="gate-note">
        The iPhone suggests a plate. An operator confirms each entry.
        The moving barrier is an illustration. The app doesn’t control it.
      </p>
      <Link prefetch={false} href="/projects/neural-parking-rebuild">Read about Neural Parking Rebuild</Link>
    </main>
  );
}
