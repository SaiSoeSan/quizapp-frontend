import Link from "next/link";
import PageContainer from "@/components/ui/PageContainer";
import Card from "@/components/ui/Card";

export default function NotAllowedPage() {
  return (
    <PageContainer className="flex items-center justify-center">
      <Card className="w-full max-w-xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          Access restricted
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
          You don&apos;t have permission to view this page.
        </h1>
        <p className="mt-3 text-[var(--text-secondary)]">
          Sign in with an account that has the required role, or return to your
          workspace.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-lg bg-[var(--brand)] px-4 py-2.5 font-medium text-white hover:bg-[var(--brand-hover)]"
        >
          Return to my workspace
        </Link>
      </Card>
    </PageContainer>
  );
}
