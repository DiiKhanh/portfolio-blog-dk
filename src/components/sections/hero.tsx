import { ArrowRight } from "lucide-react";

const websiteInquiryHref = "#contact";

export function Hero() {
    return (
        <section className="frame page-intro" aria-labelledby="intro-title">
            <p className="eyebrow">Software engineer</p>
            <h1 id="intro-title" className="display-heading">Websites and apps that make work easier.</h1>
            <p className="lede">
                From a small business website to a tool a team uses every day, I focus on making the next step clear.
            </p>
            <div className="action-row mt-5">
                <a href="#projects" className="filled-action">See my work</a>
                <a href={websiteInquiryHref} className="text-action">
                    Get a website <ArrowRight size={16} className="action-arrow" aria-hidden="true" />
                </a>
            </div>
        </section>
    );
}
