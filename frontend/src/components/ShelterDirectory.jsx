import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { CATEGORIES, CATEGORY_MAP, URGENCY_META } from '../constants';

export default function ShelterDirectory({
  shelters,
  loading,
  filters,
  onFilterChange,
  onOpenAddNeed,
  onQuickDonate,
}) {
  const [summaries, setSummaries] = useState({});
  const [loadingSummaryId, setLoadingSummaryId] = useState(null);

  const handleSummarize = async (shelterId) => {
    setLoadingSummaryId(shelterId);
    try {
      const data = await api.getShelterSummary(shelterId);
      setSummaries((prev) => ({ ...prev, [shelterId]: data }));
    } finally {
      setLoadingSummaryId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter bar */}
      <search className="block bg-white rounded-2xl border border-[#E5DFD5] p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label htmlFor="shelter-search" className="block text-xs font-semibold uppercase tracking-wide text-[#4E5952] mb-1.5">
              Search shelters or items
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B736D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                id="shelter-search"
                type="search"
                value={filters.q}
                onChange={(e) => onFilterChange({ ...filters, q: e.target.value })}
                placeholder="Search by neighborhood, shelter, or item…"
                className="w-full min-h-[44px] rounded-xl border border-[#C9C1B4] bg-[#FBF8F3] pl-10 pr-3.5 text-sm text-[#1F2421]"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="shelter-cat" className="block text-xs font-semibold uppercase tracking-wide text-[#4E5952] mb-1.5">
              Needed item category
            </label>
            <select
              id="shelter-cat"
              value={filters.category}
              onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-[#C9C1B4] bg-white px-3 text-sm text-[#1F2421]"
            >
              <option value="all">All winter essentials</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="shelter-urgency" className="block text-xs font-semibold uppercase tracking-wide text-[#4E5952] mb-1.5">
              Urgency level
            </label>
            <select
              id="shelter-urgency"
              value={filters.urgency}
              onChange={(e) => onFilterChange({ ...filters, urgency: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-[#C9C1B4] bg-white px-3 text-sm text-[#1F2421]"
            >
              <option value="all">All urgency levels</option>
              <option value="critical">Critical only</option>
              <option value="high">High priority</option>
              <option value="moderate">Moderate</option>
            </select>
          </div>
        </div>
      </search>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-[#EFEAE0] animate-pulse" />
          ))}
        </div>
      ) : shelters.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DFD5] p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#1F2421]">No matching shelters found</p>
          <p className="text-sm text-[#4E5952] mt-1">Try clearing your category or urgency filter.</p>
          <button
            type="button"
            onClick={() => onFilterChange({ q: '', category: 'all', urgency: 'all' })}
            className="mt-4 px-4 py-2 rounded-xl bg-[#F3EDE3] text-sm font-semibold text-[#1F2421] hover:bg-[#E7DEC9] cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {shelters.map((shelter) => {
            const topUrgency = URGENCY_META[shelter.highestUrgency] || URGENCY_META.moderate;
            const occupancyPct = Math.round(
              (Number(shelter.currentOccupancy || 0) / Math.max(1, Number(shelter.capacity || 1))) * 100
            );
            const summary = summaries[shelter.shelterId];

            return (
              <article
                key={shelter.shelterId}
                className="bg-white rounded-2xl border border-[#E5DFD5] p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${topUrgency.className}`}>
                          {shelter.highestUrgency === 'critical' && (
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                          )}
                          {topUrgency.label}
                        </span>
                        <span className="text-xs font-medium text-[#6B736D]">
                          {shelter.neighborhood} • {occupancyPct}% full
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#1F2421]">
                        {shelter.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSummarize(shelter.shelterId)}
                        disabled={loadingSummaryId === shelter.shelterId}
                        title="Generate AI briefing"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF3EF] text-[#234B3E] hover:bg-[#D8EAE2] text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        {loadingSummaryId === shelter.shelterId ? 'Summarizing…' : 'AI Brief'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAddNeed(shelter)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5DFD5] text-[#1F2421] hover:bg-[#F3EDE3] text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Need
                      </button>
                    </div>
                  </div>

                  {summary && (
                    <div className="mb-4 rounded-xl bg-[#EAF3EF] border border-[#C6DFD4] p-3 text-xs text-[#234B3E]">
                      <p className="font-medium leading-relaxed">{summary.summary}</p>
                      {summary.priorityAction && (
                        <p className="mt-1 font-semibold">{summary.priorityAction}</p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4E5952] mb-4">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#6B736D]" aria-hidden="true" />
                      {shelter.address}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#6B736D]" aria-hidden="true" />
                      {shelter.dropOffHours}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {shelter.needs.map((need) => {
                      const pct = Math.min(
                        100,
                        Math.round(
                          (Number(need.quantityFulfilled || 0) / Math.max(1, Number(need.quantityNeeded || 1))) * 100
                        )
                      );
                      const remaining = Math.max(
                        0,
                        Number(need.quantityNeeded || 0) - Number(need.quantityFulfilled || 0)
                      );
                      const uMeta = URGENCY_META[need.urgency] || URGENCY_META.moderate;
                      const fulfilled = remaining === 0;

                      return (
                        <div
                          key={need.needId}
                          className="rounded-xl bg-[#FBF8F3] border border-[#EFEAE0] p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[#1F2421] leading-snug">
                                {need.title}
                              </p>
                              <p className="text-xs text-[#6B736D] mt-0.5">
                                {CATEGORY_MAP[need.category] || need.category} • Size: {need.size || 'Any'}
                              </p>
                            </div>
                            {fulfilled ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#19623A] shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Fulfilled
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onQuickDonate(shelter, need)}
                                className="shrink-0 text-xs font-semibold text-[#C85A32] hover:text-[#A64623] underline underline-offset-2 cursor-pointer"
                              >
                                Donate
                              </button>
                            )}
                          </div>

                          <div className="mt-2.5 flex items-center gap-2.5">
                            <div
                              className="flex-1 h-2 rounded-full bg-[#E5DFD5] overflow-hidden"
                              role="progressbar"
                              aria-valuenow={pct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${need.title} progress`}
                            >
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  fulfilled ? 'bg-[#19623A]' : uMeta.barColor
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-[#4E5952] tabular-nums shrink-0">
                              {need.quantityFulfilled}/{need.quantityNeeded}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="mt-4 pt-3 border-t border-[#EFEAE0] text-xs text-[#6B736D]">
                  <span className="font-semibold text-[#4E5952]">Drop-off tip:</span>{' '}
                  {shelter.dropOffInstructions}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
