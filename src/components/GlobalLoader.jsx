

export default function GlobalLoader() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50">
      {/* Aavastay brand spinner */}
      <div className="relative flex items-center justify-center mb-5">
        {/* Outer ping ring */}
        <span className="absolute inline-flex h-16 w-16 rounded-full bg-orange-400 opacity-20 animate-ping" />
        {/* Spinner */}
        <div className="w-12 h-12 rounded-full border-4 border-orange-100 border-t-orange-600 animate-spin" />
      </div>

      <p className="text-sm font-bold text-slate-400 tracking-wide animate-pulse">
        Loading...
      </p>
    </div>
  );
}