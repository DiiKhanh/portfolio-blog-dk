import Link from "next/link";

export default function NotFound() {
    return (
        <main id="main-content" tabIndex={-1} className="frame page-intro">
            <p className="eyebrow">404</p>
            <h1 className="display-heading">Page not found</h1>
            <Link href="/" className="text-action mt-4">Back to home</Link>
        </main>
    );
}
