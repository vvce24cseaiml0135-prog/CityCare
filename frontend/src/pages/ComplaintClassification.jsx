import { useEffect, useState } from 'react';
import { Award, Play, Sparkles, Tags } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartCard from '../components/ChartCard';
import DataTable from '../components/DataTable';
import { api } from '../services/api';

export default function ComplaintClassification() {
  const [summary, setSummary] = useState(null);
  const [targetCol, setTargetCol] = useState('');
  const [featureCols, setFeatureCols] = useState([]);
  const [training, setTraining] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const [inputs, setInputs] = useState({});
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const sum = await api.getDatasetSummary();
        setSummary(sum);
        if (sum.categorical_columns.length > 0) {
          const defaultTarget =
            sum.categorical_columns.find((c) => c.toLowerCase().includes('type')) ||
            sum.categorical_columns.find((c) => c.toLowerCase().includes('category')) ||
            sum.categorical_columns[0];
          setTargetCol(defaultTarget);
          setFeatureCols(
            sum.columns.filter(
              (c) => c !== defaultTarget && !c.toLowerCase().includes('id') && !c.toLowerCase().includes('date')
            )
          );
        }
        const status = await api.getClassificationStatus();
        if (status.trained) {
          setResult(status);
          const initInputs = {};
          status.feature_schema?.forEach((f) => {
            initInputs[f.name] = f.default;
          });
          setInputs(initInputs);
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
    setPrediction(null);
    try {
      const res = await api.trainClassification({
        feature_cols: featureCols,
        target_col: targetCol,
        test_size: 0.2,
      });
      setResult(res);
      const initInputs = {};
      res.feature_schema?.forEach((f) => {
        initInputs[f.name] = f.default;
      });
      setInputs(initInputs);
    } catch (err) {
      setError(err.message);
    } finally {
      setTraining(false);
    }
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setPredicting(true);
    setError('');
    try {
      const res = await api.predictClassification(inputs);
      setPrediction(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setPredicting(false);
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
          <span className="text-slate-600">Classify service requests into infrastructure categories.</span>
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">Input & Algorithm</span>
          <span className="text-slate-600">Structured attributes → Logistic Regression, Decision Tree, Random Forest.</span>
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">Output</span>
          <span className="text-slate-600">Predicted category + Accuracy, Precision, Recall, F1, Confusion Matrix.</span>
        </div>
        <div>
          <span className="font-semibold text-navy-900 block">Civic Impact</span>
          <span className="text-slate-600">Automates routing of complaints to the right municipal department.</span>
        </div>
      </div>

      <ChartCard
        title="Member 2: Complaint Classification (Supervised)"
        subtitle="Train Logistic Regression, Decision Tree, and Random Forest on structured attributes (no NLP)"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Target Category Column
            </label>
            <select
              value={targetCol}
              onChange={(e) => {
                setTargetCol(e.target.value);
                setFeatureCols((prev) => prev.filter((c) => c !== e.target.value));
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {summary.categorical_columns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Input Features ({featureCols.length} selected)
            </label>
            <div className="flex flex-wrap gap-2">
              {summary.columns
                .filter((c) => c !== targetCol)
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
            disabled={training || !targetCol || featureCols.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
          >
            <Play className="w-4 h-4" />
            {training ? 'Training Classifiers...' : 'Train & Compare Classifiers'}
          </button>
          {error && <span className="text-sm text-rose-600">{error}</span>}
        </div>
      </ChartCard>

      {result && (
        <>
          <div className="bg-navy-900 text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-teal-600">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-teal-200 uppercase font-semibold">Best Classifier</p>
                <p className="text-lg font-bold">{result.best_model}</p>
              </div>
            </div>
            <div className="text-xs text-slate-300">
              Classes: {result.class_names?.join(', ')} • Class imbalance handled via balanced weights
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Classification Model Comparison" subtitle="Weighted metrics on test split">
              <DataTable
                columns={['model', 'accuracy', 'precision', 'recall', 'f1_score']}
                rows={result.metrics}
              />
            </ChartCard>

            <ChartCard title="Class Distribution" subtitle={`Target column: ${result.target_col}`}>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.class_distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Confusion Matrix */}
          {result.confusion_matrix && (
            <ChartCard title="Confusion Matrix (Best Model)" subtitle="Rows = Actual, Columns = Predicted">
              <div className="overflow-x-auto">
                <table className="min-w-full border border-slate-200 text-xs text-center">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 border border-slate-200 text-left font-semibold text-slate-600">
                        Actual \ Pred
                      </th>
                      {result.class_names.map((c) => (
                        <th key={c} className="px-3 py-2 border border-slate-200 font-semibold text-slate-700">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.confusion_matrix.map((row, rIdx) => (
                      <tr key={rIdx}>
                        <td className="px-3 py-2 border border-slate-200 text-left font-semibold bg-slate-50 text-slate-700">
                          {result.class_names[rIdx]}
                        </td>
                        {row.map((val, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3 py-2 border border-slate-200 font-medium ${
                              rIdx === cIdx ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-600'
                            }`}
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          )}

          {/* Prediction Form */}
          <ChartCard title="Predict Complaint Category" subtitle="Enter structured attributes to classify a service request">
            <form onSubmit={handlePredict} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {result.feature_schema?.map((f) => (
                  <div key={f.name}>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{f.name}</label>
                    {f.type === 'numeric' ? (
                      <input
                        type="number"
                        step="any"
                        value={inputs[f.name] ?? ''}
                        onChange={(e) => setInputs({ ...inputs, [f.name]: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    ) : (
                      <select
                        value={inputs[f.name] ?? ''}
                        onChange={(e) => setInputs({ ...inputs, [f.name]: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {f.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={predicting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-800 hover:bg-navy-900 text-white text-sm font-medium"
                >
                  <Tags className="w-4 h-4" />
                  {predicting ? 'Classifying...' : 'Classify Request'}
                </button>

                {prediction && (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-sm">
                    <Sparkles className="w-4 h-4 text-teal-600" />
                    <span>
                      Predicted Category: <strong className="text-base">{prediction.predicted_category}</strong>
                    </span>
                  </div>
                )}
              </div>
            </form>
          </ChartCard>
        </>
      )}
    </div>
  );
}
