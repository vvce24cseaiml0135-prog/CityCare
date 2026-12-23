import { useRef } from 'react';
import { UploadCloud } from 'lucide-react';

export default function FileUpload({ onFileSelect, loading }) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
      e.target.value = '';
    }
  };

  return (
    <div
      onClick={() => !loading && inputRef.current?.click()}
      className="border-2 border-dashed border-slate-300 hover:border-teal-500 bg-slate-50/60 hover:bg-teal-50/30 rounded-xl p-8 text-center cursor-pointer transition-all"
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleChange}
        className="hidden"
      />
      <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3">
        <UploadCloud className="w-6 h-6" />
      </div>
      <p className="text-sm font-semibold text-navy-900">
        {loading ? 'Uploading and analyzing dataset...' : 'Click to upload CSV or XLSX dataset'}
      </p>
      <p className="text-xs text-slate-500 mt-1">
        Supports structured municipal service-request datasets (.csv, .xlsx)
      </p>
    </div>
  );
}
