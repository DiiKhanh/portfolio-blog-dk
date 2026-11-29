import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { BlogPost } from "@/lib/blog";

export function PostNav({ prev, next }: { prev: BlogPost | null; next: BlogPost | null }) {
    if (!prev && !next) return null;

    return (
        <nav className="section-rule post-neighbors" aria-label="Post navigation">
            {prev && (
                <Link href={`/blog/${prev.slug}`}>
                    <span className="eyebrow flex items-center gap-1.5"><ArrowLeft size={14} aria-hidden="true" /> Older</span>
                    {prev.title}
                </Link>
            )}
            {next && (
                <Link href={`/blog/${next.slug}`}>
                    <span className="eyebrow flex items-center gap-1.5">Newer <ArrowRight size={14} aria-hidden="true" /></span>
                    {next.title}
                </Link>
            )}
        </nav>
    );
}
