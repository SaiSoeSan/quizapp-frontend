import Link from "next/link";
import PageContainer from "@/components/ui/PageContainer";

export default function NotFound() {
  return (
    <PageContainer className="flex items-center justify-center">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          404
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
          Page not found
        </h1>
        <p className="mt-3 text-[var(--text-secondary)]">
          The page may have moved or the link may be incorrect.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg bg-[var(--brand)] px-4 py-2.5 font-medium text-white hover:bg-[var(--brand-hover)]"
        >
          Go home
        </Link>
      </div>
    </PageContainer>
  );
}
