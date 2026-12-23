import { useEffect, useState } from 'react';
import { BarChart3, Boxes, Tags, TrendingUp } from 'lucide-react';
import ChartCard from '../components/ChartCard';
import StatCard from '../components/StatCard';
import { api } from '../services/api';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboardOverview()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-500 p-6">Loading consolidated analytics...</div>;
  }

  const reg = data?.ml_summary?.regression;
  const clf = data?.ml_summary?.classification;
  const clu = data?.ml_summary?.clustering;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="Member 1: Regression"
          value={reg?.trained ? reg.best_model : 'Not Trained'}
          subtitle={reg?.trained ? `Target: ${reg.target_col}` : 'Train in Demand Prediction'}
          icon={TrendingUp}
          accent="teal"
        />
        <StatCard
          title="Member 2: Classification"
          value={clf?.trained ? clf.best_model : 'Not Trained'}
          subtitle={clf?.trained ? `Target: ${clf.target_col}` : 'Train in Complaint Classification'}
          icon={Tags}
          accent="navy"
        />
        <StatCard
          title="Member 3: Clustering"
          value={clu?.trained ? `${clu.n_clusters} Clusters` : 'Not Trained'}
          subtitle={clu?.trained ? `Silhouette: ${clu.silhouette_score}` : 'Train in Maintenance Clustering'}
          icon={Boxes}
          accent="indigo"
        />
      </div>

      <ChartCard
        title="Integrated CityCare Model Performance Summary"
        subtitle="Consolidated view of all three independent Machine Learning pipelines"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h4 className="font-semibold text-navy-900 mb-2 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-teal-600" />
              Demand Prediction
            </h4>
            {reg?.trained ? (
              <ul className="space-y-1 text-xs text-slate-600">
                <li>Best Model: <strong>{reg.best_model}</strong></li>
                <li>Mean Predicted: <strong>{reg.mean_predicted_demand}</strong></li>
                <li>Test Samples: <strong>{reg.test_samples}</strong></li>
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No regression model trained yet.</p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h4 className="font-semibold text-navy-900 mb-2 flex items-center gap-2">
              <Tags className="w-4 h-4 text-navy-700" />
              Complaint Classification
            </h4>
            {clf?.trained ? (
              <ul className="space-y-1 text-xs text-slate-600">
                <li>Best Model: <strong>{clf.best_model}</strong></li>
                <li>Classes: <strong>{clf.class_names?.length}</strong></li>
                <li>Test Samples: <strong>{clf.test_samples}</strong></li>
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No classification model trained yet.</p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h4 className="font-semibold text-navy-900 mb-2 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              Pattern Clustering
            </h4>
            {clu?.trained ? (
              <ul className="space-y-1 text-xs text-slate-600">
                <li>Clusters (k): <strong>{clu.n_clusters}</strong></li>
                <li>Silhouette Score: <strong>{clu.silhouette_score}</strong></li>
                <li>Inertia: <strong>{clu.inertia}</strong></li>
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No clustering model trained yet.</p>
            )}
          </div>
        </div>
      </ChartCard>
    </div>
  );
}
