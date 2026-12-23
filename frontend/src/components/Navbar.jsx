import { Database, Sparkles } from 'lucide-react';

export default function Navbar({ title, datasetMeta }) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-20">
      <div>
        <h2 className="text-lg font-semibold text-navy-900">{title}</h2>
      </div>
      <div className="flex items-center gap-3">
        {datasetMeta?.filename ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
            <Database className="w-3.5 h-3.5 text-teal-600" />
            <span>{datasetMeta.filename}</span>
            {datasetMeta.is_synthetic && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                <Sparkles className="w-2.5 h-2.5" />
                Synthetic Demo
              </span>
            )}
          </div>
        ) : (
          <span className="px-3 py-1.5 rounded-full bg-slate-100 text-xs text-slate-500">
            No dataset loaded
          </span>
        )}
      </div>
    </header>
  );
}
