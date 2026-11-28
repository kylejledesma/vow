export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 rounded-2xl border p-8 text-center"
      style={{ borderColor: "var(--line)", background: "var(--surface)" }}
    >
      <p className="font-medium" style={{ color: "var(--ink)" }}>
        {title}
      </p>
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        {body}
      </p>
    </div>
  );
}
