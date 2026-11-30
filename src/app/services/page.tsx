import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CONTACT_EMAIL } from "@/lib/profile";
import { getProjectBySlug } from "@/lib/projects";
import "../home.css";
import "./services.css";

const SITE_URL = "https://portfolio-blog-dk.vercel.app";
const PAGE_URL = `${SITE_URL}/services`;
const DESCRIPTION =
    "Landing pages, websites for small businesses, and mentoring and code review for student course and capstone projects.";
const INQUIRY_HREF = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Project inquiry")}`;

export const metadata: Metadata = {
    title: "Services",
    description: DESCRIPTION,
    openGraph: {
        title: "Services | Khanh Pham",
        description: DESCRIPTION,
        url: PAGE_URL,
        type: "website",
    },
    alternates: {
        canonical: PAGE_URL,
    },
};

const offers = [
    {
        title: "Landing pages",
        summary:
            "A focused single page for a product, event, course or campaign that explains the offer and points visitors to one clear next step.",
        includes: [
            "Page structure and copy layout",
            "Responsive build that reads well on phones",
            "Deployment to your domain or hosting",
        ],
        proofSlugs: ["genz-skills-platform"],
    },
    {
        title: "Course and capstone project support",
        summary:
            "Mentoring for students building a course or capstone project. You write and own the project; I help you plan it, review it and get unstuck.",
        includes: [
            "Scoping and architecture guidance",
            "Code review with written feedback",
            "Guided build sessions on the hard parts",
        ],
        proofSlugs: ["neural-parking", "taseven"],
    },
    {
        title: "Websites for small businesses",
        summary:
            "A small multi-page website that shows what your business does, where to find you and how to get in touch.",
        includes: [
            "Pages for services, about and contact",
            "Content structure you can keep up to date",
            "Setup on your domain, plus a short handoff",
        ],
        proofSlugs: ["housing-service-portal"],
    },
];

const steps = [
    { title: "Email", detail: "Send a short note about what you need, your deadline and anything you already have." },
    { title: "Scope", detail: "We agree on the scope in a short call or by email reply." },
    { title: "Quote", detail: "You get a written quote for that scope before any work starts." },
    { title: "Build", detail: "I build the agreed scope and share progress as it takes shape." },
    { title: "Handoff", detail: "You receive the finished work, access to everything it runs on and a walkthrough." },
];

export default function ServicesPage() {
    return (
        <main id="main-content" tabIndex={-1} className="services-page">
            <section className="frame page-intro" aria-labelledby="services-title">
                <p className="eyebrow">Services</p>
                <h1 id="services-title" className="display-heading">Websites and project help for small businesses and students.</h1>
                <p className="lede">
                    For small businesses that need a clear website or landing page, and for students who want
                    guidance and code review on a course or capstone project.
                </p>
                <div className="action-row mt-5">
                    <a href={INQUIRY_HREF} className="filled-action">Email me about a project</a>
                    <Link href="/#projects" className="text-action">
                        See my work <ArrowRight size={16} className="action-arrow" aria-hidden="true" />
                    </Link>
                </div>
            </section>

            <section className="frame section-rule" aria-labelledby="offers-title">
                <h2 id="offers-title" className="eyebrow">What I offer</h2>
                <ul className="offer-list" role="list">
                    {offers.map(({ title, summary, includes, proofSlugs }) => (
                        <li key={title} className="offer-card">
                            <h3>{title}</h3>
                            <p className="offer-summary">{summary}</p>
                            <ul className="offer-includes">
                                {includes.map((item) => <li key={item}>{item}</li>)}
                            </ul>
                            <div className="offer-proof">
                                <p className="eyebrow">Related work</p>
                                {proofSlugs.map((slug) => {
                                    const project = getProjectBySlug(slug);
                                    if (!project) return null;
                                    return (
                                        <Link key={slug} href={`/projects/${slug}`} className="text-action">
                                            {project.title} <ArrowRight size={16} className="action-arrow" aria-hidden="true" />
                                        </Link>
                                    );
                                })}
                            </div>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="frame section-rule home-columns" aria-labelledby="process-title">
                <h2 id="process-title" className="eyebrow">How it works</h2>
                <ol className="process-list reading-measure">
                    {steps.map(({ title, detail }, index) => (
                        <li key={title}>
                            <span className="eyebrow" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                            <div>
                                <h3>{title}</h3>
                                <p>{detail}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="frame section-rule" aria-labelledby="start-title">
                <h2 id="start-title" className="eyebrow">Start a project</h2>
                <p className="lede">Tell me what you are building and when you need it.</p>
                <div className="action-row mt-4">
                    <a href={INQUIRY_HREF} className="filled-action">{CONTACT_EMAIL}</a>
                </div>
            </section>
        </main>
    );
}
