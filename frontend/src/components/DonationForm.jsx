import { useState } from 'react';
import { PackagePlus, CheckCircle2 } from 'lucide-react';
import { ITEM_TYPES, LOCATIONS } from '../data/mockData';

export default function DonationForm({ onAddDonation }) {
  const [donorName, setDonorName] = useState('');
  const [itemType, setItemType] = useState(ITEM_TYPES[0]);
  const [quantity, setQuantity] = useState(10);
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedName = donorName.trim();
    const qty = Number(quantity);

    if (!trimmedName) {
      setError('Please enter the donor name.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 1) {
      setError('Quantity must be at least 1.');
      return;
    }

    onAddDonation({
      donorName: trimmedName,
      itemType,
      quantity: Math.round(qty),
      location,
    });

    setDonorName('');
    setQuantity(10);
    setError('');
    setSavedMsg(`Registered ${Math.round(qty)} ${itemType.toLowerCase()} from ${trimmedName}.`);
    setTimeout(() => setSavedMsg(''), 3500);
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
          <PackagePlus className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="donation-form-title" className="text-lg font-semibold text-slate-900">
            Register Donation
          </h2>
          <p className="text-xs text-slate-500">
            Log winter supplies to update inventory and AI matching.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} aria-labelledby="donation-form-title" noValidate className="space-y-4">
        <div>
          <label htmlFor="don-name" className="block text-sm font-medium text-slate-700 mb-1.5">
            Donor Name <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id="don-name"
            type="text"
            required
            value={donorName}
            onChange={(e) => {
              setDonorName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Emily Carter"
            className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-slate-50/60 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="don-item" className="block text-sm font-medium text-slate-700 mb-1.5">
              Item Type
            </label>
            <select
              id="don-item"
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              {ITEM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="don-qty" className="block text-sm font-medium text-slate-700 mb-1.5">
              Quantity
            </label>
            <input
              id="don-qty"
              type="number"
              min={1}
              max={1000}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="don-location" className="block text-sm font-medium text-slate-700 mb-1.5">
            Location
          </label>
          <select
            id="don-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        {savedMsg && (
          <p role="status" className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {savedMsg}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-xs cursor-pointer"
        >
          Submit Donation
        </button>
      </form>
    </section>
  );
}
