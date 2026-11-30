import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GITHUB_PROFILE_URL } from "@/lib/profile";

export function AuthorBio() {
    return (
        <aside className="section-rule mt-8" aria-label="About the author">
            <p className="font-semibold">Khanh Pham</p>
            <p className="text-foreground-muted mt-1">
                Software engineer building products with React, TypeScript, and Go.
                I write about lessons learned shipping real software — the messy,
                honest version.
            </p>
            <div className="action-row mt-2">
                <Link href="/#about" className="text-action">
                    About me <ArrowRight size={16} className="action-arrow" aria-hidden="true" />
                </Link>
                <a className="text-action" href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
                <a className="text-action" href="https://x.com/khanhpham" target="_blank" rel="noopener noreferrer">X / Twitter</a>
            </div>
        </aside>
    );
}
