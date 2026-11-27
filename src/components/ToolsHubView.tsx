import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Leaf,
  Loader2,
  Scale,
} from 'lucide-react';
import { REPAIR_CATEGORIES } from '../data/categoriesAndGuides';
import { CostEstimate, RepairVsReplaceResult } from '../types/repair';

interface ToolsHubViewProps {
  initialMode: 'cost' | 'decision';
  userCity: string;
  prefillDecision?: {
    itemName: string;
    category: string;
    repairCostInr: number;
    replacementCostInr: number;
    issueDescription: string;
  };
  onBack: () => void;
  onFindNearbyPros: (query: string) => void;
}

export const ToolsHubView: React.FC<ToolsHubViewProps> = ({
  initialMode,
  userCity,
  prefillDecision,
  onBack,
  onFindNearbyPros,
}) => {
  const [mode, setMode] = useState<'cost' | 'decision'>(initialMode);

  // Cost estimator state
  const [costCategory, setCostCategory] = useState('Home Appliances');
  const [costItem, setCostItem] = useState('');
  const [costProblem, setCostProblem] = useState('');
  const [costLocation, setCostLocation] = useState(userCity || 'Bengaluru, India');
  const [costLoading, setCostLoading] = useState(false);
  const [costError, setCostError] = useState<string | null>(null);
  const [costResult, setCostResult] = useState<CostEstimate | null>(null);

  // Repair vs Replace state
  const [rvItem, setRvItem] = useState(prefillDecision?.itemName || '');
  const [rvCategory, setRvCategory] = useState(prefillDecision?.category || 'Electronics');
  const [rvRepairCost, setRvRepairCost] = useState(
    prefillDecision?.repairCostInr ? String(prefillDecision.repairCostInr) : '1800'
  );
  const [rvReplaceCost, setRvReplaceCost] = useState(
    prefillDecision?.replacementCostInr ? String(prefillDecision.replacementCostInr) : '14000'
  );
  const [rvAge, setRvAge] = useState('3');
  const [rvRemaining, setRvRemaining] = useState('3');
  const [rvWarranty, setRvWarranty] = useState('Out of warranty');
  const [rvIssue, setRvIssue] = useState(prefillDecision?.issueDescription || '');
  const [rvLoading, setRvLoading] = useState(false);
  const [rvError, setRvError] = useState<string | null>(null);
  const [rvResult, setRvResult] = useState<RepairVsReplaceResult | null>(null);

  const handleEstimateCost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!costItem.trim() || !costProblem.trim()) {
      setCostError('Please enter both item name and problem description.');
      return;
    }
    setCostLoading(true);
    setCostError(null);
    try {
      const res = await fetch('/api/estimate-cost', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: costCategory,
          itemName: costItem.trim(),
          problemDescription: costProblem.trim(),
          location: costLocation.trim() || 'India',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not estimate cost.');
      setCostResult(data as CostEstimate);
    } catch (err) {
      setCostError(err instanceof Error ? err.message : 'Unable to estimate repair cost.');
    } finally {
      setCostLoading(false);
    }
  };

  const handleCompareDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rvItem.trim()) {
      setRvError('Please enter the item name.');
      return;
    }
    setRvLoading(true);
    setRvError(null);
    try {
      const res = await fetch('/api/repair-vs-replace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: rvItem.trim(),
          category: rvCategory,
          repairCostInr: Number(rvRepairCost) || 0,
          replacementCostInr: Number(rvReplaceCost) || 0,
          itemAgeYears: Number(rvAge) || 0,
          expectedRemainingLifespanYears: Number(rvRemaining) || 0,
          underWarranty: rvWarranty,
          issueDescription: rvIssue.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not complete comparison.');
      setRvResult(data as RepairVsReplaceResult);
    } catch (err) {
      setRvError(err instanceof Error ? err.message : 'Unable to evaluate repair vs replace.');
    } finally {
      setRvLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#4C1D95] hover:bg-[#EDE9FE] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Segmented Tool Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#EDE9FE] rounded-xl">
          <button
            type="button"
            onClick={() => setMode('cost')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'cost' ? 'bg-white text-[#4C1D95] shadow-sm' : 'text-[#5B5273] hover:text-[#1E1633]'
            }`}
          >
            <Calculator className="w-4 h-4" />
            INR Cost Estimator
          </button>
          <button
            type="button"
            onClick={() => setMode('decision')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'decision' ? 'bg-white text-[#4C1D95] shadow-sm' : 'text-[#5B5273] hover:text-[#1E1633]'
            }`}
          >
            <Scale className="w-4 h-4" />
            Repair vs Replace
          </button>
        </div>
      </div>

      {mode === 'cost' ? (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-purple-900/10 p-6 shadow-sm space-y-5">
            <div>
              <h1 className="text-2xl font-bold font-display text-[#1E1633]">
                Smart Repair Cost Estimator (₹ INR)
              </h1>
              <p className="text-sm text-[#5B5273] mt-1">
                Automatically estimate parts, labour, total repair cost, and replacement benchmark in Indian Rupees.
              </p>
            </div>

            <form onSubmit={handleEstimateCost} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Category</span>
                  <select
                    value={costCategory}
                    onChange={(e) => setCostCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  >
                    {REPAIR_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Item Name</span>
                  <input
                    type="text"
                    value={costItem}
                    onChange={(e) => setCostItem(e.target.value)}
                    placeholder="e.g., Front-load washing machine"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    required
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">City / Location</span>
                  <input
                    type="text"
                    value={costLocation}
                    onChange={(e) => setCostLocation(e.target.value)}
                    placeholder="e.g., Chennai, Mumbai"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#5B5273]">Problem Description</span>
                <textarea
                  value={costProblem}
                  onChange={(e) => setCostProblem(e.target.value)}
                  rows={3}
                  placeholder="Describe the fault (e.g., water not draining, drum making grinding sound)..."
                  className="w-full p-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  required
                />
              </label>

              {costError && (
                <div className="p-3 rounded-xl bg-[#FFF1EF] text-sm text-[#B43025] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {costError}
                </div>
              )}

              <button
                type="submit"
                disabled={costLoading}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] disabled:opacity-60 transition-colors"
              >
                {costLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Calculating INR Range...
                  </>
                ) : (
                  <>
                    <Calculator className="w-4 h-4" />
                    Generate Approximate Estimate
                  </>
                )}
              </button>
            </form>
          </div>

          {costResult && (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold font-display text-[#1E1633]">
                    Approximate Repair Cost Breakdown
                  </h2>
                  <p className="text-xs text-[#5B5273]">
                    Approximate range only — not a confirmed shop quotation.
                  </p>
                </div>
                <span className="text-sm font-bold text-[#4C1D95]">
                  {costResult.repairVsReplaceRecommendation}
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10">
                  <div className="text-xs text-[#5B5273]">Estimated Parts</div>
                  <div className="text-lg font-bold font-mono-num text-[#1E1633] mt-1">
                    ₹{costResult.partsMinInr.toLocaleString('en-IN')} – ₹
                    {costResult.partsMaxInr.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10">
                  <div className="text-xs text-[#5B5273]">Estimated Labour</div>
                  <div className="text-lg font-bold font-mono-num text-[#1E1633] mt-1">
                    ₹{costResult.labourMinInr.toLocaleString('en-IN')} – ₹
                    {costResult.labourMaxInr.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#EDE9FE]/60 border border-purple-900/15">
                  <div className="text-xs font-semibold text-[#4C1D95]">Estimated Total</div>
                  <div className="text-lg font-bold font-mono-num text-[#4C1D95] mt-1">
                    ₹{costResult.totalMinInr.toLocaleString('en-IN')} – ₹
                    {costResult.totalMaxInr.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10">
                  <div className="text-xs text-[#5B5273]">New Replacement</div>
                  <div className="text-lg font-bold font-mono-num text-[#1E1633] mt-1">
                    ₹{costResult.replacementMinInr.toLocaleString('en-IN')} – ₹
                    {costResult.replacementMaxInr.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-sm text-[#1E1633]">
                <p>{costResult.repairVsReplaceReason}</p>
                <p className="text-xs text-[#5B5273]">{costResult.uncertaintyNote}</p>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setRvItem(costItem);
                    setRvCategory(costCategory);
                    setRvRepairCost(String(Math.round((costResult.totalMinInr + costResult.totalMaxInr) / 2)));
                    setRvReplaceCost(
                      String(Math.round((costResult.replacementMinInr + costResult.replacementMaxInr) / 2))
                    );
                    setRvIssue(costProblem);
                    setMode('decision');
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-sm font-semibold hover:bg-[#DDD6FE] transition-colors"
                >
                  Run Repair vs Replace Check
                </button>
                <button
                  type="button"
                  onClick={() => onFindNearbyPros(`${costItem} repair`)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FFF1EF] text-[#C83B2E] text-sm font-semibold hover:bg-[#FFE3DF] transition-colors"
                >
                  Get Real Quotes Nearby
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-purple-900/10 p-6 shadow-sm space-y-5">
            <div>
              <h1 className="text-2xl font-bold font-display text-[#1E1633]">
                Repair vs Replace Decision Assistant
              </h1>
              <p className="text-sm text-[#5B5273] mt-1">
                Weigh repair cost, replacement price, age, remaining lifespan, warranty, and sustainability before buying new.
              </p>
            </div>

            <form onSubmit={handleCompareDecision} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Item Name</span>
                  <input
                    type="text"
                    value={rvItem}
                    onChange={(e) => setRvItem(e.target.value)}
                    placeholder="e.g., 5-year-old Laptop, Split AC, Microwave"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    required
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Category</span>
                  <select
                    value={rvCategory}
                    onChange={(e) => setRvCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  >
                    {REPAIR_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Est. Repair Cost (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={rvRepairCost}
                    onChange={(e) => setRvRepairCost(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Replacement Cost (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={rvReplaceCost}
                    onChange={(e) => setRvReplaceCost(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Item Age (Years)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={rvAge}
                    onChange={(e) => setRvAge(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Expected Remaining (Yrs)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={rvRemaining}
                    onChange={(e) => setRvRemaining(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Warranty Status</span>
                  <select
                    value={rvWarranty}
                    onChange={(e) => setRvWarranty(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  >
                    <option value="Active manufacturer warranty">Active manufacturer warranty</option>
                    <option value="Extended warranty / AMC">Extended warranty / AMC</option>
                    <option value="Out of warranty">Out of warranty</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#5B5273]">Current Fault / Issue</span>
                  <input
                    type="text"
                    value={rvIssue}
                    onChange={(e) => setRvIssue(e.target.value)}
                    placeholder="e.g., Display backlight dim, battery swelling"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </label>
              </div>

              {rvError && (
                <div className="p-3 rounded-xl bg-[#FFF1EF] text-sm text-[#B43025] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {rvError}
                </div>
              )}

              <button
                type="submit"
                disabled={rvLoading}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] disabled:opacity-60 transition-colors"
              >
                {rvLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Comparing Options...
                  </>
                ) : (
                  <>
                    <Scale className="w-4 h-4" />
                    Get Repair vs Replace Recommendation
                  </>
                )}
              </button>
            </form>
          </div>

          {rvResult && (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#6D28D9]">Recommended Verdict</div>
                  <h2 className="text-2xl font-bold font-display text-[#1E1633] flex items-center gap-2">
                    <CheckCircle2 className="w-6 h-6 text-[#4C1D95]" />
                    {rvResult.verdict}
                  </h2>
                </div>
                <div className="font-mono-num text-sm text-[#5B5273]">
                  Repair ₹{Number(rvRepairCost || 0).toLocaleString('en-IN')} vs New ₹
                  {Number(rvReplaceCost || 0).toLocaleString('en-IN')}
                </div>
              </div>

              <p className="text-base font-medium text-[#1E1633]">{rvResult.headline}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-1">
                  <div className="text-xs font-semibold text-[#5B5273]">Financial Comparison</div>
                  <p className="text-sm text-[#1E1633]">{rvResult.financialSummary}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-1">
                  <div className="text-xs font-semibold text-[#5B5273]">Lifespan & Value</div>
                  <p className="text-sm text-[#1E1633]">{rvResult.lifespanAnalysis}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-1">
                  <div className="text-xs font-semibold text-[#5B5273]">Warranty Advice</div>
                  <p className="text-sm text-[#1E1633]">{rvResult.warrantyAdvice}</p>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-900/10 space-y-1">
                  <div className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5" />
                    Environmental Impact
                  </div>
                  <p className="text-sm text-emerald-950">{rvResult.environmentalImpact}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#1E1633]">Key Reasons</h3>
                <ul className="list-disc pl-5 text-sm text-[#5B5273] space-y-1">
                  {rvResult.reasons.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>

              <p className="text-xs text-[#5B5273]">{rvResult.caveat}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
