"use client";

import { useEffect, useState } from "react";
import type { TocHeading } from "@/lib/blog";

/** In px from the top of the window. Headings reached through a link stop just above it. */
const READING_LINE = 120;

export function TableOfContents({ headings }: { headings: TocHeading[] }) {
    const [activeId, setActiveId] = useState("");

    useEffect(() => {
        const targets = headings.flatMap(({ id }) => document.getElementById(id) ?? []);
        // The section being read is the last one whose heading has passed the line below the masthead.
        const markSection = () => {
            // At the end of the page the last headings cannot rise to the line, so every visible one counts.
            const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
            const line = atEnd ? window.innerHeight : READING_LINE;
            setActiveId(targets.findLast((heading) => heading.getBoundingClientRect().top <= line)?.id ?? "");
        };

        markSection();
        window.addEventListener("scroll", markSection, { passive: true });
        window.addEventListener("resize", markSection);
        return () => {
            window.removeEventListener("scroll", markSection);
            window.removeEventListener("resize", markSection);
        };
    }, [headings]);

    if (headings.length === 0) return null;

    const links = (
        <nav aria-label="Table of contents">
            <ul role="list">
                {headings.map(({ id, text, level }) => (
                    <li key={id} className={level === 3 ? "ps-3" : undefined}>
                        <a href={`#${id}`} aria-current={activeId === id ? "location" : undefined}>{text}</a>
                    </li>
                ))}
            </ul>
        </nav>
    );

    return (
        <aside className="post-rail contents-rail">
            <div className="rail-desktop">
                <p className="eyebrow">On this page</p>
                {links}
            </div>
            <details className="rail-mobile">
                <summary>On this page</summary>
                {links}
            </details>
        </aside>
    );
}
