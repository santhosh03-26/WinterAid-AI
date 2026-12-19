import {
  Building2,
  LayoutDashboard,
  PackagePlus,
  Snowflake,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'donate', label: 'Register Donation', icon: PackagePlus },
  { id: 'requests', label: 'Shelter Requests', icon: Building2 },
  { id: 'matching', label: 'AI Matching', icon: Sparkles },
  { id: 'donations', label: 'Recent Donations', icon: Table2 },
];

export default function Sidebar({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
  pendingRequestsCount,
  recommendationsCount,
}) {
  const handleNav = (id) => {
    onSelectView(id);
    onCloseMobile?.();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Branding */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Snowflake className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-slate-900 leading-none block">
              WinterAid <span className="text-blue-600">AI</span>
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              Donation Management
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Links */}
      <nav aria-label="Main navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const badge =
            item.id === 'requests' && pendingRequestsCount > 0
              ? pendingRequestsCount
              : item.id === 'matching' && recommendationsCount > 0
                ? recommendationsCount
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} aria-hidden="true" />
                {item.label}
              </span>
              {badge !== null && (
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    active ? 'bg-blue-500 text-white' : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer status card */}
      <div className="p-4 border-t border-slate-200">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Local Preview Mode
          </div>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            Interactive sample data is active. Ready to connect AWS services later.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col z-30">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
