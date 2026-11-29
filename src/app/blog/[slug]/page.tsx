import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
    getAllPosts,
    getPostBySlug,
    getCourseMetadata,
    extractHeadings,
    getRelatedPosts,
    getAdjacentPosts,
} from "@/lib/blog";
import {
    CourseSidebar,
    MDXComponents,
    TableOfContents,
    ReadingProgress,
    AuthorBio,
    RelatedPosts,
    PostNav,
    ShareButtons,
} from "@/components/blog";
import { MDXRemote } from "next-mdx-remote/rsc";
import { ArrowLeft } from "lucide-react";
import { BackToTop } from "@/components/ui/back-to-top";

// Remark plugin: parse filename="..." from fenced code block meta strings
function remarkCodeFilename() {
    return (tree: unknown) => {
        function walk(node: Record<string, unknown>) {
            if (node.type === "code" && node.meta) {
                const match = (node.meta as string).match(/filename=["']?([^"'\s]+)["']?/);
                if (match) {
                    if (!node.data) node.data = {};
                    const data = node.data as Record<string, unknown>;
                    if (!data.hProperties) data.hProperties = {};
                    (data.hProperties as Record<string, unknown>)["data-filename"] = match[1];
                }
            }
            if (Array.isArray(node.children)) {
                (node.children as Record<string, unknown>[]).forEach(walk);
            }
        }
        walk(tree as Record<string, unknown>);
    };
}

const SITE_URL = "https://portfolio-blog-dk.vercel.app";

interface PageProps {
    params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
    const posts = await getAllPosts();
    return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const post = await getPostBySlug(slug);

    if (!post) return { title: "Post Not Found" };

    const postUrl = `${SITE_URL}/blog/${slug}`;

    return {
        title: post.title,
        description: post.description,
        keywords: post.tags,
        openGraph: {
            title: `${post.title} | Khanh Pham`,
            description: post.description,
            url: postUrl,
            type: "article",
            publishedTime: post.date,
            authors: ["Khanh Pham"],
            tags: post.tags,
            images: [{ url: "/og-image.png", width: 1200, height: 630, alt: post.title }],
        },
        twitter: {
            card: "summary_large_image",
            title: post.title,
            description: post.description,
            images: ["/og-image.png"],
        },
        alternates: { canonical: postUrl },
    };
}

export default async function BlogPostPage({ params }: PageProps) {
    const { slug } = await params;
    const [post, allPosts] = await Promise.all([getPostBySlug(slug), getAllPosts()]);

    if (!post) notFound();

    const courseSlug = post.category === "courses" ? post.course : undefined;
    const course = courseSlug ? await getCourseMetadata(courseSlug) : null;
    const headings = extractHeadings(post.content);
    const related = getRelatedPosts(post.slug, post.tags, allPosts, 2);
    const { prev, next } = getAdjacentPosts(post.slug, allPosts);
    const postUrl = `${SITE_URL}/blog/${slug}`;

    const rail = course && courseSlug ? (
        <CourseSidebar
            key={slug}
            course={course}
            courseSlug={courseSlug}
            activeSlug={post.slug}
            publishedSlugs={new Set(allPosts.map((entry) => entry.slug))}
        />
    ) : headings.length > 0 ? <TableOfContents headings={headings} /> : null;

    return (
        <main id="main-content" tabIndex={-1} className="frame post-page">
            <ReadingProgress />
            <BackToTop threshold={500} />

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Article",
                        headline: post.title,
                        description: post.description,
                        author: { "@type": "Person", name: "Khanh Pham", url: SITE_URL },
                        datePublished: post.date,
                        url: postUrl,
                        keywords: post.tags?.join(", "),
                        image: `${SITE_URL}/og-image.png`,
                    }),
                }}
            />

            <article className={rail ? "post-layout post-layout-with-rail" : "post-layout"}>
                <header className="post-header">
                    <Link href="/blog" className="text-action">
                        <ArrowLeft size={16} aria-hidden="true" /> All posts
                    </Link>
                    {post.tags.length > 0 && (
                        <ul className="inline-list article-tags" aria-label="Tags" role="list">
                            {post.tags.map((tag) => (
                                <li key={tag}>
                                    <Link href={`/blog?tag=${encodeURIComponent(tag)}`}>{tag}</Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <h1 className="display-heading post-title">{post.title}</h1>
                    <p className="lede">{post.description}</p>
                    <p className="eyebrow mt-4">
                        Khanh Pham · <time dateTime={post.date}>
                            {new Date(post.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                        </time> · {post.readingTime}
                    </p>
                    <ShareButtons url={postUrl} title={post.title} />
                </header>

                {rail}

                <div className="post-body">
                    <div className="prose-blog reading-measure">
                        <MDXRemote
                            source={post.content}
                            components={MDXComponents}
                            options={{ mdxOptions: { remarkPlugins: [remarkCodeFilename] } }}
                        />
                    </div>
                    <AuthorBio />
                    <RelatedPosts posts={related} />
                    <PostNav prev={prev} next={next} />
                </div>
            </article>
        </main>
    );
}
