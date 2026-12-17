export default function EmptyState({ children, action }) {
  return (
    <div className="py-12 px-4 text-center">
      <p className="text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
