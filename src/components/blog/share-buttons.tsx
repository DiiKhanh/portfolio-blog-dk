"use client";

import { CopyLabel } from "./copy-label";
import { useCopyFeedback } from "./use-copy-feedback";

interface ShareButtonsProps {
    url: string;
    title: string;
}

export function ShareButtons({ url, title }: ShareButtonsProps) {
    const { copy, feedback } = useCopyFeedback();
    const twitterUrl = `https://x.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

    return (
        <div className="action-row post-share" role="group" aria-label="Share this post">
            <button type="button" className="quiet-control" onClick={() => copy(url)} aria-label="Copy link to clipboard">
                <CopyLabel idle="Copy link" feedback={feedback} />
            </button>
            <a className="quiet-control" href={twitterUrl} target="_blank" rel="noopener noreferrer" aria-label="Share on X / Twitter">
                X
            </a>
            <a className="quiet-control" href={linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn">
                LinkedIn
            </a>
            <span className="sr-only" role="status">{feedback}</span>
        </div>
    );
}
