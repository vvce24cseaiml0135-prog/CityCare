import { useEffect, useState } from 'react';
import { Boxes, Play } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import ChartCard from '../components/ChartCard';
import StatCard from '../components/StatCard';
import { api } from '../services/api';

const CLUSTER_COLORS = ['#0f2037', '#0d9488', '#f59e0b', '#6366f1', '#ec4899', '#10b981'];

export default function MaintenanceClustering() {
  const [summary, setSummary] = useState(null);
  const [featureCols, setFeatureCols] = useState([]);
  const [nClusters, setNClusters] = useState(3);
  const [training, setTraining] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const sum = await api.getDatasetSummary();
        setSummary(sum);
        setFeatureCols(sum.numerical_columns.slice(0, 4));
        const status = await api.getClusteringStatus();
        if (status.trained) {
          setResult(status);
        }
      } catch {
        // No dataset
      }
    };
    init();
  }, []);

  const toggleFeature = (col) => {
    setFeatureCols((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const handleTrain = async () => {
    setTraining(true);
    setError('');
    try {
      const res = await api.trainClustering({
        feature_cols: featureCols,
        n_clusters: Number(nClusters),
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setTraining(false);
    }
  };

  if (!summary) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        Please upload a dataset or load the synthetic demo dataset in Dataset Management first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-navy-50 border border-navy-100 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="font-semibold text-navy-900 block">Problem</span>
          <span className="text-slate-600">Group zones/assets with similar maintenance patterns (unsupervised).</span>
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">Input & Algorithm</span>
          <span className="text-slate-600">Scaled numeric & encoded categorical features → K-Means Clustering.</span>
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">Output</span>
          <span className="text-slate-600">Cluster groups, Silhouette Score, Inertia, and 2D PCA plot.</span>
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">Civic Impact</span>
          <span className="text-slate-600">Identifies high-demand vs low-demand zones for targeted maintenance.</span>
        </div>
      </div>

      <ChartCard
        title="Member 3: Maintenance Pattern Clustering (K-Means)"
        subtitle="Unsupervised grouping of urban assets and zones based on maintenance features"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Number of Clusters (k = {nClusters})
            </label>
            <input
              type="range"
              min="2"
              max="8"
              value={nClusters}
              onChange={(e) => setNClusters(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>2</span>
              <span>5</span>
              <span>8</span>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Clustering Features ({featureCols.length} selected)
            </label>
            <div className="flex flex-wrap gap-2">
              {summary.columns
                .filter((c) => !c.toLowerCase().includes('id') && !c.toLowerCase().includes('date'))
                .map((col) => {
                  const selected = featureCols.includes(col);
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleFeature(col)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-navy-800 text-white border-navy-800'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {col}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <button
            onClick={handleTrain}
            disabled={training || featureCols.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
          >
            <Play className="w-4 h-4" />
            {training ? 'Running K-Means...' : 'Run K-Means Clustering'}
          </button>
          {error && <span className="text-sm text-rose-600">{error}</span>}
        </div>
      </ChartCard>

      {result && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard title="Clusters (k)" value={result.n_clusters} icon={Boxes} accent="navy" />
            <StatCard
              title="Silhouette Score"
              value={result.silhouette_score}
              subtitle="Closer to 1.0 = better separation"
              accent="teal"
            />
            <StatCard
              title="Inertia (WCSS)"
              value={result.inertia}
              subtitle="Within-cluster sum of squares"
              accent="indigo"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Cluster Distribution" subtitle="Number of records per cluster">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.cluster_distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="cluster" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {result.cluster_distribution.map((_, idx) => (
                        <Cell key={idx} fill={CLUSTER_COLORS[idx % CLUSTER_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="2D Cluster Visualization (PCA)" subtitle="Principal Component Analysis projection">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" dataKey="x" name="PC1" tick={{ fontSize: 11 }} />
                    <YAxis type="number" dataKey="y" name="PC2" tick={{ fontSize: 11 }} />
                    <ZAxis range={[35, 35]} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter name="Records" data={result.pca_points}>
                      {result.pca_points.map((pt, idx) => (
                        <Cell
                          key={idx}
                          fill={CLUSTER_COLORS[pt.cluster % CLUSTER_COLORS.length]}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <ChartCard
            title="Cluster Profiles & Data-Driven Interpretation"
            subtitle="Descriptions derived from actual cluster feature means compared to dataset averages"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {result.cluster_profiles.map((cp) => (
                <div
                  key={cp.cluster_id}
                  className="border border-slate-200 rounded-xl p-4 bg-slate-50/50"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-navy-900">{cp.label}</span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                      {cp.count} ({cp.percentage}%)
                    </span>
                  </div>
                  <p className="text-xs font-medium text-navy-700 mb-3">{cp.description}</p>
                  <div className="space-y-1 text-xs text-slate-600">
                    {Object.entries(cp.numeric_means).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span>{k}:</span>
                        <span className="font-semibold text-slate-800">{v}</span>
                      </div>
                    ))}
                    {Object.entries(cp.top_categories).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span>Top {k}:</span>
                        <span className="font-semibold text-slate-800">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}
