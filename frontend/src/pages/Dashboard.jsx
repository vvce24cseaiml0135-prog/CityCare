import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Boxes,
  Construction,
  Droplets,
  Lightbulb,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartCard from '../components/ChartCard';
import DataTable from '../components/DataTable';
import StatCard from '../components/StatCard';
import { api } from '../services/api';

const COLORS = ['#0f2037', '#0d9488', '#3b82f6', '#f59e0b', '#6366f1', '#ec4899'];

export default function Dashboard({ onNavigate, onDatasetLoaded }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboardOverview();
      setData(res);
      if (res.meta) onDatasetLoaded?.(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleLoadSynthetic = async () => {
    setLoading(true);
    try {
      await api.loadSyntheticDataset();
      await fetchDashboard();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-sm">
        Loading CityCare dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm">
        {error}
      </div>
    );
  }

  if (!data?.has_data) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-2xl mx-auto mt-8 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-navy-50 text-navy-700 flex items-center justify-center mx-auto mb-4">
          <Activity className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-bold text-navy-900">Welcome to CityCare</h3>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          No municipal dataset is currently loaded. Upload your own structured CSV/XLSX
          service-request dataset, or load our clearly labelled synthetic demonstration dataset
          to explore all three Machine Learning modules.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('dataset')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-800 hover:bg-navy-900 text-white text-sm font-medium transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload Dataset
          </button>
          <button
            onClick={handleLoadSynthetic}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Load Synthetic Demo Dataset
          </button>
        </div>
      </div>
    );
  }

  const regSummary = data.ml_summary?.regression;
  const cluSummary = data.ml_summary?.clustering;

  return (
    <div className="space-y-6">
      {data.meta?.is_synthetic && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            <strong>Synthetic Demonstration Dataset Active:</strong> Displaying generated sample
            urban maintenance records for demonstration. Upload a real CSV/XLSX file in Dataset
            Management to analyze actual municipal data.
          </span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Service Requests"
          value={data.total_requests.toLocaleString()}
          subtitle="Active dataset records"
          icon={Activity}
          accent="navy"
        />
        <StatCard
          title="Road Complaints"
          value={data.road_complaints.toLocaleString()}
          subtitle="Roads & pavement"
          icon={Construction}
          accent="amber"
        />
        <StatCard
          title="Drainage Complaints"
          value={data.drainage_complaints.toLocaleString()}
          subtitle="Storm & sewer"
          icon={Droplets}
          accent="indigo"
        />
        <StatCard
          title="Streetlight Complaints"
          value={data.streetlight_complaints.toLocaleString()}
          subtitle="Public lighting"
          icon={Lightbulb}
          accent="teal"
        />
        <StatCard
          title="Waste Complaints"
          value={data.waste_complaints.toLocaleString()}
          subtitle="Sanitation & bins"
          icon={Trash2}
          accent="rose"
        />
        <StatCard
          title="Predicted Demand"
          value={
            regSummary?.trained
              ? `${regSummary.mean_predicted_demand}`
              : 'Not Trained'
          }
          subtitle={
            regSummary?.trained
              ? `Avg ${regSummary.target_col} (${regSummary.best_model})`
              : 'Train Member 1 model'
          }
          icon={TrendingUp}
          accent="teal"
        />
        <StatCard
          title="Maintenance Clusters"
          value={cluSummary?.trained ? cluSummary.n_clusters : 'Not Trained'}
          subtitle={
            cluSummary?.trained
              ? `Silhouette: ${cluSummary.silhouette_score}`
              : 'Train Member 3 K-Means'
          }
          icon={Boxes}
          accent="navy"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Complaints by Category"
          subtitle="Distribution of service requests across categories"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.category_counts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Maintenance Requests Over Time"
          subtitle="Monthly trend of urban service requests"
        >
          <div className="h-72">
            {data.time_series?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.time_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="requests"
                    stroke="#0f2037"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#0d9488' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No date column detected in dataset.
              </div>
            )}
          </div>
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ChartCard title="Complaint Distribution" subtitle="Share by category">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.category_counts}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {data.category_counts.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Area-wise Service Requests" subtitle="Top zones by volume">
          <div className="h-64">
            {data.zone_counts?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.zone_counts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="zone" type="category" width={100} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1e3a5f" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No zone/area column detected.
              </div>
            )}
          </div>
        </ChartCard>

        <ChartCard title="Maintenance Cluster Distribution" subtitle="K-Means cluster sizes">
          <div className="h-64">
            {cluSummary?.trained ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cluSummary.cluster_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="cluster" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm text-slate-500">Clustering not yet trained.</p>
                <button
                  onClick={() => onNavigate('clustering')}
                  className="mt-3 text-xs font-medium text-teal-600 hover:underline"
                >
                  Go to Maintenance Clustering →
                </button>
              </div>
            )}
          </div>
        </ChartCard>
      </div>

      {/* Recent Service Requests Table */}
      <ChartCard
        title="Recent Service Requests"
        subtitle="Sample structured records from the active dataset"
      >
        <DataTable columns={data.columns} rows={data.recent_requests} maxRows={10} />
      </ChartCard>

      {/* Simple Data-Driven Recommendations */}
      <ChartCard
        title="Infrastructure Priority & Recommendations"
        subtitle="Actionable insights derived from the active dataset"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-navy-700 uppercase">Highest Demand Zone</p>
            <p className="text-base font-bold text-navy-900 mt-1">
              {data.zone_counts?.[0]?.zone || 'N/A'}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {data.zone_counts?.[0]
                ? `${data.zone_counts[0].count} requests recorded — prioritize preventive inspection teams here.`
                : 'Upload a dataset with a zone/area column to identify hotspot zones.'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-teal-700 uppercase">Top Complaint Category</p>
            <p className="text-base font-bold text-navy-900 mt-1">
              {data.category_counts?.[0]?.name || 'N/A'}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {data.category_counts?.[0]
                ? `${data.category_counts[0].count} total complaints — allocate specialized repair crews and materials.`
                : 'Upload a dataset with a category column to see top complaint types.'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-indigo-700 uppercase">Cluster-Based Planning</p>
            <p className="text-base font-bold text-navy-900 mt-1">
              {cluSummary?.trained ? `${cluSummary.n_clusters} Maintenance Groups` : 'Pending Clustering'}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {cluSummary?.trained
                ? `K-Means grouped assets (Silhouette: ${cluSummary.silhouette_score}). Focus on high-demand clusters first.`
                : 'Run Maintenance Clustering to group zones by workload and repair duration.'}
            </p>
          </div>
        </div>
      </ChartCard>
    </div>
  );
}
