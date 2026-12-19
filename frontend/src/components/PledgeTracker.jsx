import { CheckCircle2, PackageCheck, Truck } from 'lucide-react';
import { CATEGORY_MAP, STATUS_META } from '../constants';

const NEXT_STATUS = {
  matched: { target: 'scheduled', label: 'Mark Scheduled' },
  scheduled: { target: 'dropped_off', label: 'Mark Dropped Off' },
  dropped_off: { target: 'delivered', label: 'Confirm Delivered' },
};

export default function PledgeTracker({ donations, loading, onUpdateStatus }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-[#EFEAE0] animate-pulse" />
        ))}
      </div>
    );
  }

  if (donations.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#E5DFD5] p-10 text-center">
        <PackageCheck className="w-8 h-8 text-[#6B736D] mx-auto mb-2" aria-hidden="true" />
        <p className="font-display text-lg font-semibold text-[#1F2421]">No pledges yet</p>
        <p className="text-sm text-[#4E5952] mt-1">
          Use the Donate &amp; Match tab to match winter essentials to a shelter.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F2421]">
            Active pledges &amp; deliveries
          </h2>
          <p className="text-sm text-[#4E5952] mt-0.5">
            Track every donation from AI match through verified shelter delivery.
          </p>
        </div>
        <div className="text-xs font-medium text-[#4E5952] bg-[#F3EDE3] px-3 py-1.5 rounded-full">
          {donations.filter((d) => d.status !== 'cancelled').reduce((sum, d) => sum + Number(d.quantity || 0), 0)} total items pledged
        </div>
      </div>

      <div className="space-y-3">
        {donations.map((donation) => {
          const status = STATUS_META[donation.status] || STATUS_META.matched;
          const next = NEXT_STATUS[donation.status];
          return (
            <article
              key={donation.donationId}
              className="bg-white rounded-2xl border border-[#E5DFD5] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${status.className}`}>
                    {donation.status === 'delivered' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {status.label}
                  </span>
                  <span className="text-xs font-semibold text-[#1F2421]">
                    {donation.quantity}x {CATEGORY_MAP[donation.category] || donation.category}
                  </span>
                  {donation.matchScore > 0 && (
                    <span className="text-xs text-[#C85A32] font-semibold">
                      {donation.matchScore}% AI match
                    </span>
                  )}
                </div>

                <h3 className="text-base font-semibold text-[#1F2421]">
                  {donation.donorName}{' '}
                  <span className="font-normal text-[#4E5952]">→</span>{' '}
                  {donation.matchedShelterName || 'Unassigned shelter'}
                </h3>
                <p className="text-sm text-[#4E5952]">{donation.description}</p>
                {donation.aiRationale && (
                  <p className="text-xs text-[#6B736D] italic">{donation.aiRationale}</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-2 shrink-0">
                {donation.dropOffWindow && (
                  <span className="text-xs text-[#4E5952] bg-[#FBF8F3] border border-[#E5DFD5] px-2.5 py-1 rounded-lg">
                    Window: {donation.dropOffWindow}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  {next && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(donation.donationId, next.target)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#2C5E4F] hover:bg-[#224A3E] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {next.label}
                    </button>
                  )}
                  {donation.status !== 'cancelled' && donation.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(donation.donationId, 'cancelled')}
                      className="min-h-[38px] px-3 rounded-xl border border-[#E5DFD5] text-[#6B736D] hover:bg-[#FEF3F2] hover:text-[#9A2D13] hover:border-[#F6C8BC] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
