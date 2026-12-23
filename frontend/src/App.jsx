import { useState } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import About from './pages/About';
import Analytics from './pages/Analytics';
import ComplaintClassification from './pages/ComplaintClassification';
import Dashboard from './pages/Dashboard';
import DatasetManagement from './pages/DatasetManagement';
import DemandPrediction from './pages/DemandPrediction';
import MaintenanceClustering from './pages/MaintenanceClustering';

const PAGE_TITLES = {
  dashboard: 'Overview Dashboard',
  dataset: 'Dataset Management',
  prediction: 'Maintenance Demand Prediction',
  classification: 'Complaint Classification',
  clustering: 'Maintenance Pattern Clustering',
  analytics: 'Integrated Analytics & Reports',
  about: 'About CityCare',
};

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [datasetMeta, setDatasetMeta] = useState(null);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard onNavigate={setActivePage} onDatasetLoaded={setDatasetMeta} />;
      case 'dataset':
        return <DatasetManagement onDatasetLoaded={setDatasetMeta} />;
      case 'prediction':
        return <DemandPrediction />;
      case 'classification':
        return <ComplaintClassification />;
      case 'clustering':
        return <MaintenanceClustering />;
      case 'analytics':
        return <Analytics />;
      case 'about':
        return <About />;
      default:
        return <Dashboard onNavigate={setActivePage} onDatasetLoaded={setDatasetMeta} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <Navbar title={PAGE_TITLES[activePage]} datasetMeta={datasetMeta} />
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
