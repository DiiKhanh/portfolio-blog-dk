import Link from "next/link";
import type { BlogPost } from "@/lib/blog";

export function RelatedPosts({ posts }: { posts: BlogPost[] }) {
    if (posts.length === 0) return null;

    return (
        <aside className="section-rule" aria-labelledby="related-posts-title">
            <h2 className="eyebrow" id="related-posts-title">Related posts</h2>
            <ul className="post-neighbors mt-2" role="list">
                {posts.map((post) => (
                    <li key={post.slug}>
                        <Link href={`/blog/${post.slug}`}>
                            {post.title}
                            <span className="eyebrow block mt-1">{post.readingTime}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </aside>
    );
}
