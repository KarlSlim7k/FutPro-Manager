import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type SectionLink = { href: string; label: string; description: string };

export function SectionLinkList({ label, links }: { label: string; links: SectionLink[] }) {
  return (
    <nav aria-label={label}>
      <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-700"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-gray-900">{link.label}</span>
                <span className="block text-xs text-gray-600">{link.description}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
