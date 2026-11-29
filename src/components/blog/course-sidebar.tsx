import type { CourseMetadata } from "@/lib/blog";
import { TreeNavigation } from "./tree-navigation";

interface CourseSidebarProps {
    course: CourseMetadata;
    courseSlug: string;
    activeSlug: string;
    publishedSlugs: Set<string>;
}

export function CourseSidebar({ course, courseSlug, activeSlug, publishedSlugs }: CourseSidebarProps) {
    const lessons = <TreeNavigation chapters={course.chapters} courseSlug={courseSlug} activeSlug={activeSlug} publishedSlugs={publishedSlugs} />;

    return (
        <aside className="post-rail course-rail">
            <div className="rail-desktop">
                <p className="eyebrow">{course.title}</p>
                {lessons}
            </div>
            <details className="rail-mobile">
                <summary>{course.title}</summary>
                {lessons}
            </details>
        </aside>
    );
}
