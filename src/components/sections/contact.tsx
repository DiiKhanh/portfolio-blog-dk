import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CONTACT_EMAIL, GITHUB_PROFILE_URL } from "@/lib/profile";

export function Contact() {
    return (
        <section className="frame section-rule" id="contact" tabIndex={-1} aria-labelledby="contact-title">
            <h2 id="contact-title" className="eyebrow">Contact</h2>
            <p className="lede">Have a project in mind? Let&apos;s work together.</p>
            <div className="action-row mt-4">
                <a className="filled-action" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                <Link href="/services" className="text-action">
                    See services <ArrowRight size={16} className="action-arrow" aria-hidden="true" />
                </Link>
            </div>
            <div className="action-row mt-2">
                <a className="text-action" href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
                <a className="text-action" href="https://www.linkedin.com/in/duykhanh030803" target="_blank" rel="noopener noreferrer">
                    LinkedIn
                </a>
            </div>
        </section>
    );
}
