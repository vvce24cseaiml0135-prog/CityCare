const BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch (err) {
    throw new Error(
      `Cannot connect to CityCare backend at ${BASE_URL}. Please ensure the FastAPI server is running.`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),

  // Dataset Management
  uploadDataset: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/dataset/upload', { method: 'POST', body: formData });
  },
  loadSyntheticDataset: () => request('/api/dataset/synthetic', { method: 'POST' }),
  getDatasetPreview: (limit = 50) => request(`/api/dataset/preview?limit=${limit}`),
  getDatasetSummary: () => request('/api/dataset/summary'),
  getDashboardOverview: () => request('/api/dataset/dashboard'),

  // Member 1: Regression
  trainRegression: (payload) =>
    request('/api/prediction/train', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  predictRegression: (inputs) =>
    request('/api/prediction/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs }),
    }),
  getRegressionStatus: () => request('/api/prediction/status'),

  // Member 2: Classification
  trainClassification: (payload) =>
    request('/api/classification/train', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  predictClassification: (inputs) =>
    request('/api/classification/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs }),
    }),
  getClassificationStatus: () => request('/api/classification/status'),

  // Member 3: Clustering
  trainClustering: (payload) =>
    request('/api/clustering/train', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getClusteringStatus: () => request('/api/clustering/status'),
};
