import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { api } from '../api';
import { CATEGORIES, CATEGORY_MAP, CONDITIONS, NEIGHBORHOODS, URGENCY_META } from '../constants';

const SAMPLE_NOTES = [
  '4 heavy wool blankets and 2 twin fleece throws, freshly laundered',
  '2 kids size M puffer jackets with hoods, barely worn last winter',
  '12 pairs of brand-new merino wool hiking socks still sealed',
];

export default function DonorMatchPanel({ onSelectMatch }) {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('blankets');
  const [size, setSize] = useState('Any');
  const [condition, setCondition] = useState('like_new');
  const [quantity, setQuantity] = useState(2);
  const [neighborhood, setNeighborhood] = useState('Downtown');

  const [parsing, setParsing] = useState(false);
  const [matching, setMatching] = useState(false);
  const [parsedMeta, setParsedMeta] = useState(null);
  const [matchResult, setMatchResult] = useState(null);
  const [error, setError] = useState('');
  const [touchedDesc, setTouchedDesc] = useState(false);

  const handleAutoParse = async () => {
    if (description.trim().length < 4) {
      setTouchedDesc(true);
      setError('Type a short description of your winter gear first so AI can extract details.');
      return;
    }
    setError('');
    setParsing(true);
    try {
      const parsed = await api.parseItemDescription(description.trim());
      setParsedMeta(parsed);
      if (parsed.category) setCategory(parsed.category);
      if (parsed.quantity) setQuantity(parsed.quantity);
      if (parsed.size) setSize(parsed.size);
      if (parsed.condition) setCondition(parsed.condition);
    } catch (err) {
      setError(err.message);
    } finally {
      setParsing(false);
    }
  };

  const handleFindMatches = async (event) => {
    event.preventDefault();
    setError('');
    setTouchedDesc(true);
    if (description.trim().length < 4) {
      setError('Please describe the item(s) you are donating so we can match accurately.');
      return;
    }
    setMatching(true);
    try {
      const res = await api.matchDonation({
        category,
        description: description.trim(),
        size: size.trim() || 'Any',
        condition,
        quantity: Math.max(1, Number(quantity) || 1),
        donorNeighborhood: neighborhood,
      });
      setMatchResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setMatching(false);
    }
  };

  const useSample = (sample) => {
    setDescription(sample);
    setError('');
    setParsedMeta(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left: Donation Form */}
      <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DFD5] p-6 shadow-xs">
        <div className="flex items-center gap-2 text-[#C85A32] text-xs font-semibold uppercase tracking-wider mb-2">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Amazon Bedrock Smart Intake</span>
        </div>
        <h2 id="donate-form-heading" className="font-display text-2xl font-semibold text-[#1F2421]">
          Match your winter gear
        </h2>
        <p className="text-sm text-[#4E5952] mt-1.5 mb-5">
          Describe what you have—we&apos;ll extract key details and rank the shelters with the highest urgent need nearby.
        </p>

        <form onSubmit={handleFindMatches} aria-labelledby="donate-form-heading" noValidate className="space-y-4">
          <div>
            <label htmlFor="donor-desc" className="block text-sm font-medium text-[#1F2421] mb-1.5">
              Describe your items <span className="text-[#C85A32]" aria-hidden="true">*</span>
            </label>
            <textarea
              id="donor-desc"
              name="description"
              rows={3}
              required
              minLength={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (error) setError('');
              }}
              onBlur={() => setTouchedDesc(true)}
              aria-invalid={touchedDesc && description.trim().length < 4 ? 'true' : undefined}
              aria-describedby="donor-desc-help"
              placeholder="e.g., 3 clean heavy wool blankets and 1 waterproof men's parka (XL)"
              className="w-full rounded-xl border border-[#C9C1B4] bg-[#FBF8F3] px-3.5 py-2.5 text-[15px] text-[#1F2421] placeholder:text-[#7B827C] transition-colors"
            />
            <div id="donor-desc-help" className="flex flex-wrap items-center justify-between gap-2 mt-2">
              <button
                type="button"
                onClick={handleAutoParse}
                disabled={parsing}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C5E4F] hover:text-[#1E4338] cursor-pointer disabled:opacity-60"
              >
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                {parsing ? 'Analyzing with Bedrock…' : 'Auto-fill details with AI'}
              </button>
              <span className="text-xs text-[#6B736D]">Try a sample:</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {SAMPLE_NOTES.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => useSample(sample)}
                  className="text-xs px-2.5 py-1 rounded-full bg-[#F3EDE3] text-[#4E5952] hover:bg-[#E7DEC9] hover:text-[#1F2421] transition-colors cursor-pointer"
                >
                  {idx === 0 ? 'Wool blankets' : idx === 1 ? 'Kids puffers' : 'Merino socks'}
                </button>
              ))}
            </div>
            {parsedMeta && (
              <div className="mt-3 rounded-xl bg-[#EAF3EF] border border-[#C6DFD4] p-3 text-xs text-[#234B3E]">
                <div className="font-semibold flex items-center justify-between gap-2">
                  <span>{parsedMeta.summary}</span>
                  <span className="text-[11px] uppercase tracking-wide opacity-80">
                    {parsedMeta.engine === 'amazon-bedrock' ? 'Bedrock' : 'Local AI'}
                  </span>
                </div>
                {parsedMeta.warmthTags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {parsedMeta.warmthTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-full bg-white/80 text-[#234B3E] border border-[#C6DFD4]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="donor-category" className="block text-sm font-medium text-[#1F2421] mb-1.5">
                Category
              </label>
              <select
                id="donor-category"
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#C9C1B4] bg-white px-3 text-[15px] text-[#1F2421]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="donor-neighborhood" className="block text-sm font-medium text-[#1F2421] mb-1.5">
                Your neighborhood
              </label>
              <select
                id="donor-neighborhood"
                name="neighborhood"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#C9C1B4] bg-white px-3 text-[15px] text-[#1F2421]"
              >
                {NEIGHBORHOODS.map((nb) => (
                  <option key={nb} value={nb}>
                    {nb}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="donor-quantity" className="block text-sm font-medium text-[#1F2421] mb-1.5">
                Quantity
              </label>
              <input
                id="donor-quantity"
                name="quantity"
                type="number"
                min={1}
                max={200}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[44px] rounded-xl border border-[#C9C1B4] bg-white px-3.5 text-[15px] text-[#1F2421]"
              />
            </div>

            <div>
              <label htmlFor="donor-size" className="block text-sm font-medium text-[#1F2421] mb-1.5">
                Size / Fit
              </label>
              <input
                id="donor-size"
                name="size"
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="e.g., Twin, L-XL, Kids M"
                className="w-full min-h-[44px] rounded-xl border border-[#C9C1B4] bg-white px-3.5 text-[15px] text-[#1F2421]"
              />
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-[#1F2421] mb-2">Condition</legend>
            <div className="space-y-1.5">
              {CONDITIONS.map((item) => (
                <label
                  key={item.id}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                    condition === item.id
                      ? 'border-[#2C5E4F] bg-[#EAF3EF]/60 text-[#1F2421]'
                      : 'border-[#E5DFD5] bg-[#FBF8F3]/60 text-[#4E5952] hover:border-[#C9C1B4]'
                  }`}
                >
                  <input
                    type="radio"
                    name="condition"
                    value={item.id}
                    checked={condition === item.id}
                    onChange={() => setCondition(item.id)}
                    className="accent-[#2C5E4F] w-4 h-4"
                  />
                  <span className="text-sm">{item.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <div role="alert" className="rounded-xl bg-[#FEF3F2] border border-[#FECDCA] px-3.5 py-2.5 text-sm text-[#9A2D13] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={matching}
            className="w-full min-h-[48px] rounded-xl bg-[#C85A32] hover:bg-[#A64623] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:opacity-70"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {matching ? 'Finding best shelters…' : 'Find best shelter matches'}
          </button>
        </form>
      </section>

      {/* Right: Ranked Match Results */}
      <section className="lg:col-span-7 space-y-4">
        {!matchResult ? (
          <div className="bg-[#F3EDE3]/70 border border-dashed border-[#CFC6B8] rounded-2xl p-8 sm:p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#E5DFD5] mx-auto flex items-center justify-center text-[#C85A32] mb-4">
              <Sparkles className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-xl font-semibold text-[#1F2421]">
              Ready to match your donation
            </h3>
            <p className="text-sm text-[#4E5952] max-w-md mx-auto mt-2">
              Enter what winter gear you have on the left. Our matching engine evaluates live DynamoDB shelter deficits, urgency ratings, size fit, and drop-off proximity.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 text-left max-w-lg mx-auto">
              {[
                { label: 'Category & size fit', desc: 'Matches exact coats, boots, blankets, or socks.' },
                { label: 'Urgency priority', desc: 'Surfaces shelters facing overnight cold deficits.' },
                { label: 'Neighborhood proximity', desc: 'Reduces travel friction for faster drop-offs.' },
              ].map((step) => (
                <div key={step.label} className="bg-white/80 rounded-xl p-3 border border-[#E5DFD5]">
                  <p className="text-xs font-semibold text-[#1F2421]">{step.label}</p>
                  <p className="text-xs text-[#4E5952] mt-1">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1F2421]">
                  Top shelter matches
                </h3>
                <p className="text-xs text-[#4E5952] mt-0.5">
                  Ranked by {matchResult.engine === 'amazon-bedrock' ? `Amazon Bedrock (${matchResult.modelId})` : 'local semantic matching fallback (Bedrock-compatible)'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-[#EAF3EF] text-[#234B3E] border border-[#C6DFD4]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {matchResult.matches.length} ranked matches
              </span>
            </div>

            <div className="space-y-4">
              {matchResult.matches.map((match, index) => {
                const urgency = URGENCY_META[match.urgency] || URGENCY_META.moderate;
                return (
                  <article
                    key={match.needId}
                    className={`bg-white rounded-2xl border p-5 transition-shadow hover:shadow-md ${
                      index === 0 ? 'border-[#C85A32]/60 ring-1 ring-[#C85A32]/15' : 'border-[#E5DFD5]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {index === 0 && (
                            <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C85A32] text-white">
                              Best Match
                            </span>
                          )}
                          <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border ${urgency.className}`}>
                            {match.urgency === 'critical' && <AlertTriangle className="w-3 h-3" aria-hidden="true" />}
                            {urgency.label} urgency
                          </span>
                          <span className="text-xs text-[#6B736D]">
                            {CATEGORY_MAP[match.category] || match.category}
                          </span>
                        </div>
                        <h4 className="font-display text-lg font-semibold text-[#1F2421]">
                          {match.shelterName}
                        </h4>
                        <p className="text-sm font-medium text-[#2C5E4F]">{match.needTitle}</p>
                      </div>

                      <div className="text-right">
                        <div className="text-2xl font-bold text-[#C85A32] leading-none">
                          {match.matchScore}%
                        </div>
                        <div className="text-[11px] font-medium text-[#6B736D] mt-1">match score</div>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-[#36403A] bg-[#FBF8F3] border border-[#EFEAE0] rounded-xl p-3">
                      {match.rationale}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {match.highlights?.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#F3EDE3] text-[#4E5952]"
                        >
                          {tag}
                        </span>
                      ))}
                      <span className="text-xs font-medium text-[#1F2421] ml-auto">
                        {match.remainingQty} still needed ({match.quantityFulfilled}/{match.quantityNeeded} met)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-[#EFEAE0]">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4E5952]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#6B736D]" aria-hidden="true" />
                          {match.address}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#6B736D]" aria-hidden="true" />
                          {match.dropOffHours}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectMatch(match, {
                            category,
                            description: description.trim(),
                            size: size.trim() || 'Any',
                            condition,
                            quantity: Math.max(1, Number(quantity) || 1),
                            donorNeighborhood: neighborhood,
                          })
                        }
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#2C5E4F] hover:bg-[#224A3E] text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Pledge to this shelter
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
