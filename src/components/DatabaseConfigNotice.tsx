interface DatabaseConfigNoticeProps {
  message: string;
}

export function DatabaseConfigNotice({ message }: DatabaseConfigNoticeProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">
          Database Connection Needed
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Ajaia Docs could not connect to MongoDB. Verify your environment
          variables in <code className="font-mono">.env</code> or Vercel
          Project Settings and ensure MongoDB Atlas Network Access allows
          connections.
        </p>
        <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 font-mono text-xs text-rose-700">
          {message}
        </div>
      </div>
    </div>
  );
}
