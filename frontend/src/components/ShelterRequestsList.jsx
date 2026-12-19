import { useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, Package } from 'lucide-react';
import { STATUS_STYLES, URGENCY_STYLES } from '../data/mockData';

export default function ShelterRequestsList({ requests, compact = false, onViewAll }) {
  const [filter, setFilter] = useState('All');

  const filtered = requests.filter((r) => {
    if (filter === 'All') return true;
    if (filter === 'Pending' || filter === 'Fulfilled') return r.status === filter;
    return r.urgency === filter;
  });

  const items = compact ? filtered.slice(0, 4) : filtered;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Shelter Requests</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live supply needs submitted by partner shelters and warming centers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter shelter requests"
            className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Requests</option>
            <option value="Pending">Pending Only</option>
            <option value="Critical">Critical Urgency</option>
            <option value="High">High Urgency</option>
            <option value="Fulfilled">Fulfilled</option>
          </select>
          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 px-2 py-1 cursor-pointer"
            >
              View all →
            </button>
          )}
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.length === 0 ? (
          <div className="col-span-full py-8 text-center text-sm text-slate-500">
            No shelter requests match this filter.
          </div>
        ) : (
          items.map((req) => (
            <article
              key={req.id}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 hover:bg-white hover:shadow-xs transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-slate-400">{req.id}</span>
                  <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                    {req.shelterName}
                  </h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    URGENCY_STYLES[req.urgency] || URGENCY_STYLES.Medium
                  }`}
                >
                  {req.urgency === 'Critical' && (
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  )}
                  {req.urgency}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                  <Package className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                  {req.quantity} × {req.itemType}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {req.location}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                <span className="text-slate-400">Posted {req.date}</span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold border ${
                    STATUS_STYLES[req.status] || STATUS_STYLES.Pending
                  }`}
                >
                  {req.status === 'Fulfilled' && (
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  )}
                  {req.status}
                </span>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
