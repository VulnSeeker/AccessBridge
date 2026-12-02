import { SyncStatusBanner } from './components/SyncStatusBanner';
import { HealthSurveyForm } from './components/HealthSurveyForm';
import { LayoutDashboard, FileText, RefreshCw, AlertTriangle, Settings, Search, Bell } from 'lucide-react';

export default function App() {
  return (
    <div className="flex h-screen bg-gray-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 flex items-center gap-3 text-xl font-bold border-b border-slate-800">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">A</div>
          AccessBridge
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <a href="#" className="flex items-center gap-3 bg-brand-600 text-white px-4 py-2.5 rounded-lg"><LayoutDashboard size={18}/> Dashboard</a>
          <a href="#" className="flex items-center gap-3 text-slate-400 hover:text-white px-4 py-2.5 rounded-lg hover:bg-slate-800 transition"><FileText size={18}/> Field Forms</a>
          <a href="#" className="flex items-center gap-3 text-slate-400 hover:text-white px-4 py-2.5 rounded-lg hover:bg-slate-800 transition"><RefreshCw size={18}/> Sync Center</a>
          <a href="#" className="flex items-center gap-3 text-slate-400 hover:text-white px-4 py-2.5 rounded-lg hover:bg-slate-800 transition"><AlertTriangle size={18}/> Conflicts</a>
          <a href="#" className="flex items-center gap-3 text-slate-400 hover:text-white px-4 py-2.5 rounded-lg hover:bg-slate-800 transition"><Settings size={18}/> Settings</a>
        </nav>
        <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
          <p className="font-semibold text-slate-300">System Status</p>
          <p className="text-emerald-400 mt-1 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400"></span> Online</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input type="text" placeholder="Search anything..." className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-lg outline-none focus:ring-2 focus:ring-brand-500 text-sm" />
          </div>
          <div className="flex items-center gap-4">
            <Bell className="text-gray-400 w-5 h-5 cursor-pointer hover:text-gray-600" />
            <div className="w-8 h-8 bg-brand-100 text-brand-700 rounded-full flex items-center justify-center font-bold text-sm">JD</div>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-500 text-sm mt-1">Your field operations at a glance</p>
            </div>
            <SyncStatusBanner />
          </div>

          <HealthSurveyForm />
        </div>
      </main>
    </div>
  );
}
