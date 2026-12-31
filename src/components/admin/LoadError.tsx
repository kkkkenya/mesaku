import { AlertCircle, RefreshCw } from "lucide-react";

/** Shown when a list could not be fetched, so a bad connection never looks like an empty list. */
export default function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-white px-6 py-14 text-center">
      <AlertCircle className="h-7 w-7 text-red-600" />
      <p className="font-semibold text-slate-900">The {what} could not be loaded</p>
      <p className="max-w-sm text-sm text-slate-500">Nothing has been deleted. Check your internet connection, then try again.</p>
      <button onClick={onRetry} className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-brand-foreground hover:opacity-90">
        <RefreshCw className="h-4 w-4" /> Try again
      </button>
    </div>
  );
}
