import { useState } from 'react';
import { Search } from 'lucide-react';
import { STATUS_STYLES } from '../data/mockData';

export default function DonationsTable({ donations, compact = false, onViewAll }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = donations.filter((d) => {
    const matchesStatus = statusFilter === 'All' || d.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      d.donorName.toLowerCase().includes(q) ||
      d.itemType.toLowerCase().includes(q) ||
      d.location.toLowerCase().includes(q) ||
      d.id.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const rows = compact ? filtered.slice(0, 5) : filtered;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Recent Donations</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track registered winter supplies and match availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search donor or item..."
                aria-label="Search donations"
                className="min-h-[38px] w-48 sm:w-56 rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-xs text-slate-900"
              />
            </div>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter donations by status"
            className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Matched">Matched</option>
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

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-5">ID</th>
              <th className="py-3 px-5">Donor</th>
              <th className="py-3 px-5">Item Type</th>
              <th className="py-3 px-5">Quantity</th>
              <th className="py-3 px-5">Location</th>
              <th className="py-3 px-5">Date</th>
              <th className="py-3 px-5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                  No donations match your current filter.
                </td>
              </tr>
            ) : (
              rows.map((donation) => (
                <tr key={donation.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-500">{donation.id}</td>
                  <td className="py-3.5 px-5 font-medium text-slate-900">{donation.donorName}</td>
                  <td className="py-3.5 px-5 text-slate-700">{donation.itemType}</td>
                  <td className="py-3.5 px-5 font-semibold text-slate-900 tabular-nums">
                    {donation.quantity}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">{donation.location}</td>
                  <td className="py-3.5 px-5 text-slate-500 text-xs">{donation.date}</td>
                  <td className="py-3.5 px-5 text-right">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        STATUS_STYLES[donation.status] || STATUS_STYLES.Available
                      }`}
                    >
                      {donation.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
