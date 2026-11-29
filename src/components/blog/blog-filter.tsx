"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";

interface BlogFilterProps {
    allTags: string[];
    selectedTag: string;
}

export function BlogFilter({ allTags, selectedTag }: BlogFilterProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    function setTag(tag: string) {
        const params = new URLSearchParams(searchParams.toString());
        if (tag) params.set("tag", tag);
        else params.delete("tag");

        const query = params.toString();
        router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }

    return (
        <>
            <div className="tag-buttons" role="group" aria-label="Filter by tag">
                <button type="button" aria-pressed={selectedTag === ""} onClick={() => setTag("")}>All</button>
                {allTags.map((tag) => (
                    <button key={tag} type="button" aria-pressed={selectedTag === tag} onClick={() => setTag(selectedTag === tag ? "" : tag)}>
                        {tag}
                    </button>
                ))}
            </div>
            <label className="tag-select">
                <span className="eyebrow">Filter by tag</span>
                <select value={selectedTag} onChange={(event) => setTag(event.target.value)}>
                    <option value="">All posts</option>
                    {selectedTag && !allTags.includes(selectedTag) && <option>{selectedTag}</option>}
                    {allTags.map((tag) => <option key={tag}>{tag}</option>)}
                </select>
            </label>
        </>
    );
}
