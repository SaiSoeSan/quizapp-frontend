interface LoadingProps {
  title: string;
}
const LoadingSpinner = ({ title }: LoadingProps) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center"
    >
      <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[var(--brand)] border-t-transparent" />
      <p className="text-[var(--text-secondary)]">{title}</p>
    </div>
  );
};

export default LoadingSpinner;
