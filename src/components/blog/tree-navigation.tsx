import Link from "next/link";
import type { CourseMetadata } from "@/lib/blog";

interface TreeNavigationProps {
    courseSlug: string;
    chapters: CourseMetadata["chapters"];
    activeSlug: string;
    publishedSlugs: Set<string>;
}

export function TreeNavigation({ courseSlug, chapters, activeSlug, publishedSlugs }: TreeNavigationProps) {
    return (
        <nav aria-label="Course lessons">
            {chapters.map((chapter) => (
                <details key={chapter.slug} open={chapter.lessons.some((lesson) => `${courseSlug}-${lesson.slug}` === activeSlug)}>
                    <summary>{chapter.title}</summary>
                    <ul role="list">
                        {chapter.lessons.map((lesson) => {
                            const slug = `${courseSlug}-${lesson.slug}`;
                            if (!publishedSlugs.has(slug) && slug !== activeSlug) {
                                return (
                                    <li key={slug} className="unpublished-lesson">
                                        {lesson.title}
                                        <span className="eyebrow">Coming soon</span>
                                    </li>
                                );
                            }
                            return (
                                <li key={slug}>
                                    <Link href={`/blog/${slug}`} aria-current={activeSlug === slug ? "page" : undefined}>
                                        {lesson.title}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </details>
            ))}
        </nav>
    );
}
