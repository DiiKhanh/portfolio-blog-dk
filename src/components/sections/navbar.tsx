"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkPending } from "@/components/ui/link-pending";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function Navbar() {
    const pathname = usePathname();
    const inProject = pathname.startsWith("/projects/");
    const inBlog = pathname === "/blog" || pathname.startsWith("/blog/");
    const inLab = pathname === "/lab" || pathname.startsWith("/lab/");
    // Client-side routing does not update :target, which marks the current section, so home uses native anchors.
    const SectionLink = pathname === "/" ? "a" : Link;

    return (
        <header className="masthead">
            <a className="skip-link" href="#main-content">Skip to content</a>
            <div className="frame masthead-inner">
                <Link href="/" className="wordmark" aria-current={pathname === "/" ? "page" : undefined}>
                    Khanh Pham
                </Link>
                <nav className="masthead-links" aria-label="Main navigation">
                    <SectionLink href="/#projects" className="nav-work" aria-current={inProject ? "true" : undefined}>Work<LinkPending /></SectionLink>
                    <Link href="/blog" aria-current={inBlog ? (pathname === "/blog" ? "page" : "true") : undefined}>Writing<LinkPending /></Link>
                    <Link href="/services" aria-current={pathname === "/services" ? "page" : undefined}>Services<LinkPending /></Link>
                    <Link href="/lab" prefetch={false} aria-current={inLab ? (pathname === "/lab" ? "page" : "true") : undefined}>Lab<LinkPending /></Link>
                    <SectionLink href="/#contact" className="nav-contact">Contact<LinkPending /></SectionLink>
                </nav>
                <ThemeToggle />
            </div>
        </header>
    );
}
