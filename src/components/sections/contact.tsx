import { GITHUB_PROFILE_URL } from "@/lib/profile";

export function Contact() {
    return (
        <section className="frame section-rule contact-layout" id="contact" tabIndex={-1} aria-labelledby="contact-title">
            <div>
                <h2 id="contact-title" className="eyebrow">Contact</h2>
                <p className="lede">Have a project in mind? Let&apos;s work together.</p>
                <a className="text-action mt-2" href="mailto:duykhanh.030803@gmail.com">
                    duykhanh.030803@gmail.com
                </a>
                <div className="action-row">
                    <a className="text-action" href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
                    <a className="text-action" href="https://www.linkedin.com/in/duykhanh030803" target="_blank" rel="noopener noreferrer">
                        LinkedIn
                    </a>
                </div>
            </div>

            <form className="contact-form">
                <div>
                    <label htmlFor="name">Name</label>
                    <input type="text" id="name" name="name" placeholder="Your name" />
                </div>
                <div>
                    <label htmlFor="email">Email</label>
                    <input type="email" id="email" name="email" placeholder="your@email.com" />
                </div>
                <div>
                    <label htmlFor="message">Message</label>
                    <textarea id="message" name="message" rows={4} placeholder="Tell me about your project..." />
                </div>
                <button type="submit" className="filled-action justify-self-start">Send message</button>
            </form>
        </section>
    );
}
