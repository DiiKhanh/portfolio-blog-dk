import Link from "next/link";
import { LinkPending } from "@/components/ui/link-pending";

// One line for each scene. A new scene adds its folder under lab/ and its line here.
const scenes = [
  { href: "/lab", name: "Bay sensors" },
  { href: "/lab/blind-spots", name: "Blind spots" },
  { href: "/lab/gate", name: "Gate check-in" },
];

export function Scenes({ current }: { current: string }) {
  return (
    <nav className="lab-scenes" aria-label="Lab scenes">
      {scenes.map(({ href, name }) => (
        <Link key={href} href={href} prefetch={false} aria-current={href === current ? "page" : undefined}>{name}<LinkPending /></Link>
      ))}
    </nav>
  );
}
