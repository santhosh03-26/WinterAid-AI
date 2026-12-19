export default function StatCard({ label, value, subtitle, icon: Icon, accent = 'blue' }) {
  const accentMap = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="text-3xl font-bold tracking-tight text-slate-900 mt-1.5 tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
            accentMap[accent] || accentMap.blue
          }`}
        >
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>
      {subtitle && (
        <p className="text-xs text-slate-500 mt-3">{subtitle}</p>
      )}
    </div>
  );
}
