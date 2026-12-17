export default function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="bg-neg/10 border border-neg/30 text-neg text-sm p-3 rounded-lg">
      {children}
    </div>
  );
}
