import Link from "next/link";

export function BackLink() {
  return (
    <Link href="/catalog" className="inline-block text-sm font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline">
      ← Catalog
    </Link>
  );
}
