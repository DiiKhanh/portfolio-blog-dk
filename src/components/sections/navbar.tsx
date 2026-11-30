"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function Navbar() {
    const pathname = usePathname();
    const inProject = pathname.startsWith("/projects/");
    const inBlog = pathname === "/blog" || pathname.startsWith("/blog/");

    return (
        <header className="masthead">
            <a className="skip-link" href="#main-content">Skip to content</a>
            <div className="frame masthead-inner">
                <Link href="/" className="wordmark" aria-current={pathname === "/" ? "page" : undefined}>
                    Khanh Pham
                </Link>
                <nav className="masthead-links" aria-label="Main navigation">
                    <Link href="/#projects" className="nav-work" aria-current={inProject ? "true" : undefined}>Work</Link>
                    <Link href="/blog" aria-current={inBlog ? (pathname === "/blog" ? "page" : "true") : undefined}>Writing</Link>
                    <Link href="/services" aria-current={pathname === "/services" ? "page" : undefined}>Services</Link>
                    <Link href="/#contact" className="nav-contact">Contact</Link>
                </nav>
                <ThemeToggle />
            </div>
        </header>
    );
}
