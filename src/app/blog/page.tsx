import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAllPosts, type BlogPost } from "@/lib/blog";
import { BlogFilter } from "@/components/blog";
import { ArrowRight } from "lucide-react";
import { GITHUB_PROFILE_URL } from "@/lib/profile";

const SITE_URL = "https://portfolio-blog-dk.vercel.app";

export const metadata: Metadata = {
    title: "Blog",
    description:
        "Notes on software engineering — React, Next.js, TypeScript, Golang, and lessons from real projects by Khanh Pham.",
    openGraph: {
        title: "Blog | Khanh Pham",
        description:
            "Notes on software engineering from a builder's perspective.",
        url: `${SITE_URL}/blog`,
        type: "website",
    },
    alternates: {
        canonical: `${SITE_URL}/blog`,
    },
};

interface BlogPageProps {
    searchParams: Promise<{ tag?: string | string[] }>;
}

function formatDate(date: string, year?: "numeric") {
    return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year });
}

function FeaturedPost({ post }: { post: BlogPost }) {
    return (
        <article className="featured-post">
            <p className="eyebrow">Latest</p>
            <h2 className="mt-1 text-2xl font-bold leading-tight">
                <Link className="cover-link" href={`/blog/${post.slug}`}>{post.title}</Link>
            </h2>
            <p className="mt-2 text-foreground-muted">{post.description}</p>
            <p className="eyebrow mt-3">
                <time dateTime={post.date}>{formatDate(post.date, "numeric")}</time> · {post.readingTime}
            </p>
            {post.tags.length > 0 && (
                <ul className="inline-list" aria-label="Tags" role="list">
                    {post.tags.slice(0, 3).map((tag) => <li key={tag}>{tag}</li>)}
                </ul>
            )}
        </article>
    );
}

function PostRow({ post }: { post: BlogPost }) {
    return (
        <article className="post-row">
            <time className="eyebrow" dateTime={post.date}>{formatDate(post.date)}</time>
            <div>
                <h3 className="text-lg font-semibold leading-snug">
                    <Link className="cover-link" href={`/blog/${post.slug}`}>{post.title}</Link>
                </h3>
                {post.series && <p className="eyebrow mt-1">{post.seriesTitle ?? post.series}</p>}
                <p className="text-foreground-muted mt-1">{post.description}</p>
                <ul className="inline-list" aria-label="Post metadata" role="list">
                    {post.tags.slice(0, 2).map((tag) => <li key={tag}>{tag}</li>)}
                    <li>{post.readingTime}</li>
                </ul>
            </div>
        </article>
    );
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
    const { tag: tagParam } = await searchParams;
    const tag = (Array.isArray(tagParam) ? tagParam[0] : tagParam) ?? "";
    const allPosts = await getAllPosts();
    const allTags = Array.from(new Set(allPosts.flatMap((post) => post.tags))).sort();
    const posts = tag ? allPosts.filter((post) => post.tags.includes(tag)) : allPosts;
    const [featured, ...rest] = posts;
    const listPosts = tag ? posts : rest;
    const postsByYear = listPosts.reduce(
        (groups, post) => {
            const year = new Date(post.date).getFullYear();
            (groups[year] ??= []).push(post);
            return groups;
        },
        {} as Record<number, BlogPost[]>,
    );
    const years = Object.keys(postsByYear).map(Number).sort((a, b) => b - a);

    return (
        <main id="main-content" tabIndex={-1} className="frame blog-index">
            <header className="page-intro">
                <h1 className="display-heading blog-heading">Writing</h1>
                <p className="lede">
                    Notes on React, TypeScript, Go, and lessons from shipping real products.
                </p>
                <div className="action-row mt-2">
                    <a className="text-action" href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
                    <a className="text-action" href="/blog/rss.xml">RSS <ArrowRight size={16} className="action-arrow" aria-hidden="true" /></a>
                </div>
            </header>

            {allTags.length > 0 && (
                <div className="blog-filter">
                    <Suspense fallback={null}>
                        <BlogFilter allTags={allTags} selectedTag={tag} />
                    </Suspense>
                </div>
            )}

            <section className="section-rule post-list" aria-label="Posts">
                <p className="eyebrow">
                    {posts.length === allPosts.length
                        ? `${posts.length} ${posts.length === 1 ? "post" : "posts"}`
                        : `${posts.length} of ${allPosts.length} posts`}
                    {tag && <> · tagged {tag}</>}
                </p>

                {posts.length === 0 && (
                    <div className="mt-4">
                        <p className="text-foreground-muted">{tag ? "No posts match this tag." : "No posts yet."}</p>
                        {tag && <Link href="/blog" className="text-action">Clear filter</Link>}
                    </div>
                )}

                {!tag && featured && <FeaturedPost post={featured} />}

                {years.map((year) => (
                    <section key={year} className="mt-6">
                        <h2 className="eyebrow">{year}</h2>
                        {postsByYear[year].map((post) => <PostRow key={post.slug} post={post} />)}
                    </section>
                ))}
            </section>
        </main>
    );
}
