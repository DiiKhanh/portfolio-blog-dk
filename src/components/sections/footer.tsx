import { GITHUB_PROFILE_URL } from "@/lib/profile";

export function Footer() {
    return (
        <footer className="frame section-rule home-footer">
            <p className="eyebrow">© {new Date().getFullYear()} Khanh Pham</p>
            <nav className="footer-links" aria-label="Portfolio sections and profiles">
                <div className="action-row">
                    <a className="text-action" href="#about">About</a>
                    <a className="text-action" href="#skills">Skills</a>
                    <a className="text-action" href="#experience">Experience</a>
                </div>
                <div className="action-row">
                    <a className="text-action" href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
                    <a className="text-action" href="https://linkedin.com/in/duykhanh030803" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                </div>
            </nav>
        </footer>
    );
}
