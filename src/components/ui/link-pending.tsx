"use client";

import { useLinkStatus } from "next/link";

/** Marks its link while the page it leads to is still on the way, so the press is answered at once. */
export function LinkPending() {
    const { pending } = useLinkStatus();
    return pending ? <span data-pending hidden /> : null;
}
