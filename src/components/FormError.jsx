export default function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg">
      {children}
    </div>
  );
}
