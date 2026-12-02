export default function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}
