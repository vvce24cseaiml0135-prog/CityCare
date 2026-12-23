import { Building2, Users, Cpu, ShieldCheck } from 'lucide-react';
import ChartCard from '../components/ChartCard';

export default function About() {
  return (
    <div className="space-y-6 max-w-4xl">
      <ChartCard
        title="CityCare — Smarter Cities, Better Maintenance"
        subtitle="Urban Infrastructure and Maintenance Prediction System"
      >
        <p className="text-sm text-slate-600 leading-relaxed">
          CityCare is a full-stack Machine Learning web application built for urban service-request
          analysis and infrastructure maintenance planning. It integrates three independent
          Scikit-learn pipelines into a unified civic analytics dashboard powered by FastAPI and React.
        </p>
      </ChartCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChartCard title="Member 1" subtitle="Maintenance Demand Prediction">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Cpu className="w-4 h-4 text-teal-600 shrink-0" />
            <span>Linear Regression, Decision Tree, and Random Forest Regressor with MAE, RMSE, and R².</span>
          </div>
        </ChartCard>
        <ChartCard title="Member 2" subtitle="Complaint Classification">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Users className="w-4 h-4 text-navy-700 shrink-0" />
            <span>Logistic Regression, Decision Tree, and Random Forest Classifier on structured attributes.</span>
          </div>
        </ChartCard>
        <ChartCard title="Member 3" subtitle="Pattern Clustering & Integration">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>K-Means Clustering with Silhouette Score, Inertia, PCA visualization, and full-stack integration.</span>
          </div>
        </ChartCard>
      </div>

      <ChartCard title="ML Engineering Best Practices" subtitle="Built-in safeguards">
        <ul className="space-y-2 text-xs text-slate-600">
          <li className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>Zero data leakage: preprocessing pipelines are fit strictly on training splits.</span>
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>Model persistence using Joblib for real-time inference on unseen inputs.</span>
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>Supports both CSV and XLSX structured municipal datasets.</span>
          </li>
        </ul>
      </ChartCard>
    </div>
  );
}
