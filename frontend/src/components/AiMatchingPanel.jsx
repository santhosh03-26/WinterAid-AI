import { ArrowRight, CheckCircle2, MapPin, Sparkles } from 'lucide-react';
import { URGENCY_STYLES } from '../data/mockData';

export default function AiMatchingPanel({
  recommendations,
  completedMatches,
  onApproveMatch,
  compact = false,
  onViewAll,
}) {
  const visibleRecs = compact ? recommendations.slice(0, 3) : recommendations;

  return (
    <section className="space-y-6">
      {/* Recommended Matches */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-blue-50/80 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                AI Donation Matching
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Recommended pairings scored by item fit, location proximity, urgency, and quantity coverage.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800">
              {recommendations.length} recommended
            </span>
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

        <div className="p-5 space-y-4">
          {visibleRecs.length === 0 ? (
            <div className="py-10 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800">
                All compatible donations are matched
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Register a new donation or post a shelter request to generate fresh AI recommendations.
              </p>
            </div>
          ) : (
            visibleRecs.map((rec) => (
              <article
                key={rec.key}
                className="rounded-xl border border-slate-200 p-4 sm:p-5 hover:border-blue-300 hover:shadow-xs transition-all bg-white"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-600 text-white">
                        {rec.score}% Match
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          URGENCY_STYLES[rec.urgency] || URGENCY_STYLES.Medium
                        }`}
                      >
                        {rec.urgency} priority
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {rec.donorLocation} → {rec.location}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>{rec.donorName}</span>
                      <span className="text-xs font-normal text-slate-400">({rec.donationId})</span>
                      <ArrowRight className="w-4 h-4 text-blue-600" aria-hidden="true" />
                      <span className="text-blue-700">{rec.shelterName}</span>
                      <span className="text-xs font-normal text-slate-400">({rec.requestId})</span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      <strong className="text-slate-800">
                        {rec.quantity} × {rec.itemType}:
                      </strong>{' '}
                      {rec.rationale}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:block w-24">
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${rec.score}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 text-right mt-1">Confidence</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onApproveMatch(rec)}
                      className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      Approve Match
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {/* Approved Matches History (shown in full AI Matching view) */}
      {!compact && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Completed Matches ({completedMatches.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified donation-to-shelter pairings approved on this dashboard.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {completedMatches.map((m) => (
              <div
                key={m.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {m.donorName}{' '}
                    <span className="text-slate-400 font-normal">→</span>{' '}
                    {m.shelterName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {m.quantity} × {m.itemType} • {m.location} • Approved {m.approvedAt}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 self-start sm:self-auto px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {m.score}% Matched
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
