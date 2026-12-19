import { useState } from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import { ITEM_TYPES, LOCATIONS, URGENCY_LEVELS } from '../data/mockData';

export default function ShelterRequestForm({ onAddRequest }) {
  const [shelterName, setShelterName] = useState('');
  const [itemType, setItemType] = useState(ITEM_TYPES[0]);
  const [quantity, setQuantity] = useState(15);
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [urgency, setUrgency] = useState('High');
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedName = shelterName.trim();
    const qty = Number(quantity);

    if (!trimmedName) {
      setError('Please enter the shelter name.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 1) {
      setError('Quantity must be at least 1.');
      return;
    }

    onAddRequest({
      shelterName: trimmedName,
      itemType,
      quantity: Math.round(qty),
      location,
      urgency,
    });

    setShelterName('');
    setQuantity(15);
    setUrgency('High');
    setError('');
    setSavedMsg(`Posted ${urgency.toLowerCase()} request for ${trimmedName}.`);
    setTimeout(() => setSavedMsg(''), 3500);
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="request-form-title" className="text-lg font-semibold text-slate-900">
            Post Shelter Request
          </h2>
          <p className="text-xs text-slate-500">
            Request urgent blankets, coats, warm clothes, or food kits.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} aria-labelledby="request-form-title" noValidate className="space-y-4">
        <div>
          <label htmlFor="req-shelter" className="block text-sm font-medium text-slate-700 mb-1.5">
            Shelter Name <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id="req-shelter"
            type="text"
            required
            value={shelterName}
            onChange={(e) => {
              setShelterName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Maple Street Shelter"
            className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-slate-50/60 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="req-item" className="block text-sm font-medium text-slate-700 mb-1.5">
              Item Type
            </label>
            <select
              id="req-item"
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
            <label htmlFor="req-qty" className="block text-sm font-medium text-slate-700 mb-1.5">
              Quantity
            </label>
            <input
              id="req-qty"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="req-location" className="block text-sm font-medium text-slate-700 mb-1.5">
              Location
            </label>
            <select
              id="req-location"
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

          <div>
            <label htmlFor="req-urgency" className="block text-sm font-medium text-slate-700 mb-1.5">
              Urgency
            </label>
            <select
              id="req-urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              {URGENCY_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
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
          className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors shadow-xs cursor-pointer"
        >
          Submit Request
        </button>
      </form>
    </section>
  );
}
