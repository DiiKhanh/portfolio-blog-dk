"use client";

import { useEffect, useState } from "react";
import type { TocHeading } from "@/lib/blog";

export function TableOfContents({ headings }: { headings: TocHeading[] }) {
    const [activeId, setActiveId] = useState("");

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length > 0) setActiveId(visible[0].target.id);
            },
            { rootMargin: "-80px 0px -60% 0px" },
        );

        for (const { id } of headings) {
            const heading = document.getElementById(id);
            if (heading) observer.observe(heading);
        }
        return () => observer.disconnect();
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
