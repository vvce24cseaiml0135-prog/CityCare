import {
  LayoutDashboard,
  Database,
  TrendingUp,
  Tags,
  Boxes,
  BarChart3,
  Info,
  Building2,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
  { id: 'dataset', label: 'Dataset Management', icon: Database },
  { id: 'prediction', label: 'Demand Prediction', icon: TrendingUp },
  { id: 'classification', label: 'Complaint Classification', icon: Tags },
  { id: 'clustering', label: 'Maintenance Clustering', icon: Boxes },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'about', label: 'About Project', icon: Info },
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-navy-900 text-white flex flex-col shadow-xl z-30">
      <div className="px-6 py-5 border-b border-navy-700 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center shadow-md">
          <Building2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight">CityCare</h1>
          <p className="text-[11px] text-teal-100/80 leading-tight">
            Smarter Cities, Better Maintenance.
          </p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-navy-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-navy-800 text-xs text-slate-400">
        <p className="font-medium text-slate-300">ML Hackathon Edition</p>
        <p className="mt-0.5">FastAPI + Scikit-Learn + React</p>
      </div>
    </aside>
  );
}
