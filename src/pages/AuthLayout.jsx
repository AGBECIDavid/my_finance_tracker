export default function AuthLayout({ subtitle, title, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-slate-100 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/icons/icon.svg" alt="" className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-slate-900">My Finance Tracker</h1>
          <p className="text-slate-500 mt-2">{subtitle}</p>
        </div>
        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-bold mb-6">{title}</h2>
          {children}
        </div>
      </div>
    </div>
  );
}
