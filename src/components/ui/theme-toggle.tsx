"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useHydrated } from "@/hooks/use-hydrated";

export function ThemeToggle() {
    const hydrated = useHydrated();
    const { resolvedTheme, setTheme } = useTheme();
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";

    return (
        <button
            type="button"
            className="icon-control"
            onClick={() => setTheme(nextTheme)}
            aria-label={hydrated ? `Switch to ${nextTheme} mode` : "Toggle color theme"}
        >
            <Moon size={18} className="dark:hidden" aria-hidden="true" />
            <Sun size={18} className="hidden dark:block" aria-hidden="true" />
        </button>
    );
}
