import { ComponentProps, ReactNode, createElement, isValidElement } from "react";
import { slugifyHeading } from "@/lib/blog";
import { CodeBlock } from "./code-block";
import { LevelBadge } from "./level-badge";

function headingText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(headingText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return headingText(node.props.children);
  return "";
}

function createHeading(level: 1 | 2 | 3 | 4 | 5 | 6) {
  return function Heading({ children, id: explicitId, ...props }: ComponentProps<"h1">) {
    const text = headingText(children);
    const hasAnchor = level === 2 || level === 3;
    const id = explicitId ?? (hasAnchor ? slugifyHeading(text) : undefined);
    // Keep existing fragment URLs for headings that previously stringified inline markup.
    const legacyId = hasAnchor && !explicitId ? slugifyHeading(String(children)) : undefined;

    return createElement(
      `h${level}`,
      { ...props, id, tabIndex: id ? -1 : undefined },
      legacyId && legacyId !== id ? <span id={legacyId} aria-hidden="true" /> : null,
      children,
      hasAnchor && id ? (
        <a href={`#${id}`} className="heading-anchor" aria-label={`Link to section: ${text}`}>#</a>
      ) : null,
    );
  };
}

function A({ href, children }: { href?: string; children: ReactNode }) {
  const external = href?.startsWith("http");
  return (
    <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
      {children}
    </a>
  );
}

// Inline code
function InlineCode({ children }: { children: ReactNode }) {
  return <code className="inline-code">{children}</code>;
}

// Pre/Code block wrapper
interface PreProps extends ComponentProps<"pre"> {
  children?: React.ReactElement<{ children?: string; className?: string; "data-filename"?: string }>;
}

function Pre({ children }: PreProps) {
  const code = children?.props?.children || "";
  const className = children?.props?.className || "";
  const language = className.replace("language-", "") || "plaintext";
  const filename = children?.props?.["data-filename"];

  return <CodeBlock language={language} filename={filename}>{code}</CodeBlock>;
}

function Table({ children }: { children: ReactNode }) {
  return (
    <div className="article-table" tabIndex={0} role="region" aria-label="Scrollable table">
      <table>{children}</table>
    </div>
  );
}

// Image
function Img({ src, alt }: { src?: string; alt?: string }) {
  return (
    <figure className="my-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt || ""}
        className="rounded border border-border max-w-full"
      />
      {alt && (
        <figcaption className="text-center text-sm text-foreground-muted mt-2">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}

// Export all MDX components mapping
export const MDXComponents = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  a: A,
  code: InlineCode,
  pre: Pre,
  table: Table,
  img: Img,
  // Custom components available in MDX
  CodeBlock,
  LevelBadge,
};
