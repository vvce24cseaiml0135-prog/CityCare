import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Database, Sparkles } from 'lucide-react';
import ChartCard from '../components/ChartCard';
import DataTable from '../components/DataTable';
import FileUpload from '../components/FileUpload';
import StatCard from '../components/StatCard';
import { api } from '../services/api';

export default function DatasetManagement({ onDatasetLoaded }) {
  const [summary, setSummary] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadCurrentData = async () => {
    try {
      const [sumRes, prevRes] = await Promise.all([
        api.getDatasetSummary(),
        api.getDatasetPreview(25),
      ]);
      setSummary(sumRes);
      setPreview(prevRes);
      if (sumRes.meta) onDatasetLoaded?.(sumRes.meta);
    } catch {
      // No dataset loaded yet
    }
  };

  useEffect(() => {
    loadCurrentData();
  }, []);

  const handleFileUpload = async (file) => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await api.uploadDataset(file);
      setSummary(res.summary);
      const prevRes = await api.getDatasetPreview(25);
      setPreview(prevRes);
      if (res.summary?.meta) onDatasetLoaded?.(res.summary.meta);
      setMessage(`Successfully uploaded "${file.name}".`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSynthetic = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await api.loadSyntheticDataset();
      setSummary(res.summary);
      const prevRes = await api.getDatasetPreview(25);
      setPreview(prevRes);
      if (res.summary?.meta) onDatasetLoaded?.(res.summary.meta);
      setMessage('Loaded synthetic demonstration dataset (450 structured records).');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <FileUpload onFileSelect={handleFileUpload} loading={loading} />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm">
          <div>
            <h3 className="text-sm font-semibold text-navy-900">Synthetic Demo Dataset</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Need sample data for your hackathon demo? Generate a clearly labelled synthetic
              urban infrastructure dataset with structured attributes.
            </p>
          </div>
          <button
            onClick={handleSynthetic}
            disabled={loading}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Generate Synthetic Dataset
          </button>
        </div>
      </div>

      {message && (
        <div className="bg-teal-50 border border-teal-200 text-teal-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600" />
          {message}
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          {error}
        </div>
      )}

      {summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Row Count" value={summary.row_count.toLocaleString()} icon={Database} accent="navy" />
            <StatCard title="Column Count" value={summary.column_count} subtitle={`${summary.numerical_columns.length} numeric, ${summary.categorical_columns.length} categorical`} accent="teal" />
            <StatCard title="Missing Values" value={summary.total_missing} subtitle="Across all columns" accent="amber" />
            <StatCard title="Duplicate Rows" value={summary.duplicate_rows} subtitle="Exact row duplicates" accent="rose" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Numerical Columns & Statistical Summary" subtitle="Includes IQR-based outlier count">
              <DataTable
                columns={['column', 'count', 'mean', 'std', 'min', 'median', 'max', 'outliers_iqr']}
                rows={summary.numeric_stats}
                maxRows={20}
              />
            </ChartCard>

            <ChartCard title="Categorical Columns Summary" subtitle="Unique values, mode, and missing counts">
              <DataTable
                columns={['column', 'unique_count', 'top_value', 'missing']}
                rows={summary.categorical_stats}
                maxRows={20}
              />
            </ChartCard>
          </div>

          {preview && (
            <ChartCard title="Dataset Preview" subtitle={`Showing first ${preview.rows.length} of ${preview.total_rows} rows`}>
              <DataTable columns={preview.columns} rows={preview.rows} maxRows={25} />
            </ChartCard>
          )}
        </>
      )}
    </div>
  );
}
