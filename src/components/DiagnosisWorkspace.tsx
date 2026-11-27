import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  MessageSquare,
  Scale,
  ShieldAlert,
  Square,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { REPAIR_CATEGORIES } from '../data/categoriesAndGuides';
import { DiagnosisResult } from '../types/repair';

interface DiagnosisWorkspaceProps {
  initialCategory?: string;
  initialItemName?: string;
  initialProblem?: string;
  userCity: string;
  onClose?: () => void;
  onSaveDiagnosis: (diag: DiagnosisResult) => Promise<void>;
  onFindNearbyPros: (proQuery: string) => void;
  onOpenRepairVsReplace: (prefill: {
    itemName: string;
    category: string;
    repairCostInr: number;
    replacementCostInr: number;
    issueDescription: string;
  }) => void;
  onOpenChatWithContext: (diag: DiagnosisResult) => void;
  onDiagnosisComplete?: (diag: DiagnosisResult) => void;
}

export const DiagnosisWorkspace: React.FC<DiagnosisWorkspaceProps> = ({
  initialCategory = 'Electronics',
  initialItemName = '',
  initialProblem = '',
  userCity,
  onClose,
  onSaveDiagnosis,
  onFindNearbyPros,
  onOpenRepairVsReplace,
  onOpenChatWithContext,
  onDiagnosisComplete,
}) => {
  const [category, setCategory] = useState(initialCategory);
  const [itemName, setItemName] = useState(initialItemName);
  const [problemDescription, setProblemDescription] = useState(initialProblem);
  const [location, setLocation] = useState(userCity || 'India');

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const [checkedTools, setCheckedTools] = useState<Record<string, boolean>>({});
  const [toolSearchQuery, setToolSearchQuery] = useState('');

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please choose an image smaller than 6 MB.');
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      setImageBase64(dataUrl);
      setImageMimeType(file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(null);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleDiagnoseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || !problemDescription.trim()) {
      setError('Please enter both the item name and a short description of the issue.');
      return;
    }

    setLoading(true);
    setError(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          itemName: itemName.trim(),
          problemDescription: problemDescription.trim(),
          imageBase64: imageBase64 || undefined,
          imageMimeType: imageBase64 ? imageMimeType : undefined,
          location: location.trim() || 'India',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not complete AI diagnosis.');
      }

      setResult(data as DiagnosisResult);
      setCheckedTools({});
      if (onDiagnosisComplete) {
        onDiagnosisComplete(data as DiagnosisResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error while analysing repair.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!result || saving) return;
    setSaving(true);
    try {
      await onSaveDiagnosis(result);
      setSavedSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save repair diagnosis.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Form Card */}
      <div className="bg-white rounded-3xl border border-purple-900/10 p-5 sm:p-7 shadow-sm space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#6D28D9]">AI Smart Repair Assistant</p>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#1E1633] mt-0.5">
              Describe or photograph the problem
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close diagnosis assistant"
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#5B5273] hover:bg-[#EDE9FE] hover:text-[#4C1D95] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleDiagnoseSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#5B5273]">Item Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm text-[#1E1633] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              >
                {REPAIR_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#5B5273]">Item Name</span>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., Ceiling fan, Kitchen tap, Laptop"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm text-[#1E1633] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#5B5273]">City / Location (for INR rates)</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Pune, Bengaluru, Delhi"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm text-[#1E1633] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#5B5273]">Problem Description</span>
            <textarea
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              rows={3}
              placeholder="Explain what happened, sounds, leaks, warning lights, or visible damage..."
              className="w-full p-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm text-[#1E1633] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              required
            />
          </label>

          {/* Photo Capture / Upload */}
          <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#1E1633]">Photo-Based AI Diagnosis (Optional)</div>
                <p className="text-xs text-[#5B5273]">
                  Take a picture or upload from gallery. External photos help observe visible damage, though hidden internal faults require physical inspection.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-purple-900/15 text-xs sm:text-sm font-semibold text-[#4C1D95] hover:bg-[#EDE9FE] transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  Take Photo
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-purple-900/15 text-xs sm:text-sm font-semibold text-[#4C1D95] hover:bg-[#EDE9FE] transition-colors"
                >
                  <ImagePlus className="w-4 h-4" />
                  Upload Gallery
                </button>
              </div>
            </div>

            {imagePreview && (
              <div className="relative inline-block">
                <img
                  src={imagePreview}
                  alt="Uploaded item for repair diagnosis"
                  referrerPolicy="no-referrer"
                  className="max-h-48 rounded-xl border border-purple-900/15 object-cover"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label="Remove uploaded photo"
                  className="absolute -top-2 -right-2 min-h-[36px] min-w-[36px] rounded-full bg-[#1E1633] text-white flex items-center justify-center shadow hover:bg-[#E85A4F] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FFF1EF] border border-[#E85A4F]/30 text-sm text-[#B43025] flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#5B5273]">
              Powered by Gemini · Always distinguishes possible causes from confirmed faults
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analysing Problem...
                </>
              ) : (
                <>
                  <Wrench className="w-4 h-4" />
                  Analyse & Estimate Cost
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Structured AI Diagnosis Output */}
      {result && (
        <div className="space-y-5">
          {/* Safety & DIY Banner */}
          <div
            className={`rounded-3xl p-5 sm:p-6 border ${
              result.hazardLevel === 'high' || !result.diySuitable
                ? 'bg-[#FFF1EF] border-[#E85A4F]/30 text-[#6B211B]'
                : 'bg-[#EDE9FE]/70 border-purple-900/15 text-[#2E1065]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-base font-display">
                  {result.hazardLevel === 'high' || !result.diySuitable ? (
                    <>
                      <ShieldAlert className="w-5 h-5 text-[#C83B2E] shrink-0" />
                      <span>Professional Recommended — High Hazard or Complex Fault</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-[#4C1D95] shrink-0" />
                      <span>DIY Repair Suitable with Safety Precautions</span>
                    </>
                  )}
                </div>
                <p className="text-sm leading-relaxed">{result.whenToContactPro}</p>
              </div>
              <button
                type="button"
                onClick={() => onFindNearbyPros(result.recommendedProType)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E85A4F] text-white text-sm font-semibold hover:bg-[#D4463B] transition-colors shrink-0"
              >
                <MapPin className="w-4 h-4" />
                Find Nearby {result.recommendedProType}
              </button>
            </div>
          </div>

          {/* Summary Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-purple-900/10 p-5 space-y-1">
              <div className="text-xs font-medium text-[#5B5273]">Difficulty Level</div>
              <div className="text-xl font-bold font-display text-[#1E1633]">{result.difficulty}</div>
              <p className="text-xs text-[#5B5273]">{result.difficultyReason}</p>
            </div>

            <div className="bg-white rounded-2xl border border-purple-900/10 p-5 space-y-1">
              <div className="text-xs font-medium text-[#5B5273]">Estimated Completion Time</div>
              <div className="text-xl font-bold font-mono-num text-[#1E1633] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#6D28D9]" />
                {result.estimatedTime}
              </div>
              <p className="text-xs text-[#5B5273]">{result.timeCaveat}</p>
            </div>

            <div className="bg-white rounded-2xl border border-purple-900/10 p-5 space-y-1">
              <div className="text-xs font-medium text-[#5B5273]">Approx. Total Repair Cost (INR)</div>
              <div className="text-xl font-bold font-mono-num text-[#4C1D95]">
                ₹{result.costEstimate.totalMinInr.toLocaleString('en-IN')} – ₹
                {result.costEstimate.totalMaxInr.toLocaleString('en-IN')}
              </div>
              <p className="text-xs text-[#5B5273]">{result.costEstimate.uncertaintyNote}</p>
            </div>
          </div>

          {/* Photo Observations (if photo attached) */}
          {result.imageObservations && (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-3">
              <h3 className="text-base font-bold font-display text-[#1E1633]">Photo Visual Observations</h3>
              <ul className="list-disc pl-5 text-sm text-[#1E1633] space-y-1.5">
                {result.imageObservations.visibleObservations.map((obs, idx) => (
                  <li key={idx}>{obs}</li>
                ))}
              </ul>
              <p className="text-xs text-[#5B5273] pt-1">
                Note: {result.imageObservations.limitationsNote}
              </p>
            </div>
          )}

          {/* Possible Problems & Likely Causes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-3">
              <h3 className="text-base font-bold font-display text-[#1E1633]">
                Possible Problem Identification
              </h3>
              <p className="text-xs text-[#5B5273]">
                Preliminary possibilities based on your description, not a confirmed fault until inspected.
              </p>
              <ul className="list-disc pl-5 text-sm text-[#1E1633] space-y-2">
                {result.possibleProblems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-3">
              <h3 className="text-base font-bold font-display text-[#1E1633]">Likely Causes</h3>
              <p className="text-xs text-[#5B5273]">
                Common reasons this symptom occurs; confirm each step safely before replacing parts.
              </p>
              <ul className="list-disc pl-5 text-sm text-[#1E1633] space-y-2">
                {result.likelyCauses.map((cause, idx) => (
                  <li key={idx}>{cause}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Cost Breakdown & Repair vs Replace */}
          <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold font-display text-[#1E1633]">
                  Estimated Repair Cost Breakdown (Approximate)
                </h3>
                <p className="text-xs text-[#5B5273]">
                  Estimates are approximate Indian market ranges, not confirmed workshop quotations.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenRepairVsReplace({
                    itemName: result.itemName,
                    category: result.category,
                    repairCostInr: Math.round(
                      (result.costEstimate.totalMinInr + result.costEstimate.totalMaxInr) / 2
                    ),
                    replacementCostInr: Math.round(
                      (result.costEstimate.replacementMinInr + result.costEstimate.replacementMaxInr) / 2
                    ),
                    issueDescription: result.problemDescription,
                  })
                }
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-sm font-semibold hover:bg-[#DDD6FE] transition-colors"
              >
                <Scale className="w-4 h-4" />
                Open Repair vs Replace Assistant
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-900/10">
                <div className="text-xs text-[#5B5273]">Est. Parts Cost</div>
                <div className="text-base font-bold font-mono-num text-[#1E1633] mt-1">
                  ₹{result.costEstimate.partsMinInr.toLocaleString('en-IN')} – ₹
                  {result.costEstimate.partsMaxInr.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-900/10">
                <div className="text-xs text-[#5B5273]">Est. Labour Cost</div>
                <div className="text-base font-bold font-mono-num text-[#1E1633] mt-1">
                  ₹{result.costEstimate.labourMinInr.toLocaleString('en-IN')} – ₹
                  {result.costEstimate.labourMaxInr.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#EDE9FE]/50 border border-purple-900/15">
                <div className="text-xs text-[#4C1D95] font-medium">Est. Total Repair</div>
                <div className="text-base font-bold font-mono-num text-[#4C1D95] mt-1">
                  ₹{result.costEstimate.totalMinInr.toLocaleString('en-IN')} – ₹
                  {result.costEstimate.totalMaxInr.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-900/10">
                <div className="text-xs text-[#5B5273]">Typical Replacement</div>
                <div className="text-base font-bold font-mono-num text-[#1E1633] mt-1">
                  ₹{result.costEstimate.replacementMinInr.toLocaleString('en-IN')} – ₹
                  {result.costEstimate.replacementMaxInr.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="text-sm text-[#1E1633] pt-1">
              <strong>{result.costEstimate.repairVsReplaceRecommendation}:</strong>{' '}
              <span className="text-[#5B5273]">{result.costEstimate.repairVsReplaceReason}</span>
            </div>
          </div>

          {/* Step-by-Step Guidance */}
          <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-4">
            <h3 className="text-lg font-bold font-display text-[#1E1633]">Step-by-Step Repair Guidance</h3>
            <ol className="space-y-3">
              {result.steps.map((step) => (
                <li key={step.stepNumber} className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#4C1D95] text-white text-xs font-bold font-mono-num flex items-center justify-center shrink-0">
                        {step.stepNumber}
                      </span>
                      <span className="font-semibold text-sm text-[#1E1633]">{step.title}</span>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        step.isBeginnerFriendly ? 'text-emerald-800' : 'text-[#C83B2E]'
                      }`}
                    >
                      {step.isBeginnerFriendly ? 'Beginner-friendly' : 'Professional recommended'}
                    </span>
                  </div>
                  <p className="text-sm text-[#5B5273] pl-9">{step.instruction}</p>
                  {step.safetyNote && (
                    <p className="text-xs text-[#B43025] pl-9 font-medium">Safety: {step.safetyNote}</p>
                  )}
                </li>
              ))}
            </ol>
          </div>

          {/* Tools, Materials & Safety Precautions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold font-display text-[#1E1633]">Tools & Checklist</h3>
                <span className="text-xs font-mono-num text-[#5B5273]">
                  {Object.values(checkedTools).filter(Boolean).length}/{result.tools.length} checked
                </span>
              </div>

              <input
                type="search"
                value={toolSearchQuery}
                onChange={(e) => setToolSearchQuery(e.target.value)}
                placeholder="Filter tools or search online..."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              />

              <div className="divide-y divide-purple-900/10">
                {result.tools
                  .filter(
                    (t) =>
                      t.name.toLowerCase().includes(toolSearchQuery.toLowerCase()) ||
                      t.purpose.toLowerCase().includes(toolSearchQuery.toLowerCase())
                  )
                  .map((tool) => {
                    const checked = Boolean(checkedTools[tool.name]);
                    return (
                      <div key={tool.name} className="py-2.5 flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedTools((prev) => ({ ...prev, [tool.name]: !prev[tool.name] }))
                          }
                          className="flex items-start gap-2.5 text-left flex-1 min-h-[40px]"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#4C1D95] shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-[#5B5273] shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className={`text-sm font-medium ${checked ? 'line-through text-[#5B5273]' : 'text-[#1E1633]'}`}>
                              {tool.name} · <span className="font-mono-num text-xs">{tool.quantity}</span>
                            </div>
                            <div className="text-xs text-[#5B5273]">{tool.purpose}</div>
                          </div>
                        </button>
                        <a
                          href={`https://www.amazon.in/s?k=${encodeURIComponent(tool.name)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-[#4C1D95] hover:bg-[#EDE9FE] shrink-0"
                        >
                          Buy
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    );
                  })}
              </div>

              {result.materials.length > 0 && (
                <div className="pt-3 border-t border-purple-900/10 space-y-2">
                  <h4 className="text-sm font-bold text-[#1E1633]">Materials Needed</h4>
                  {result.materials.map((m) => (
                    <div key={m.name} className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="text-[#1E1633]">
                        {m.name} ({m.quantity})
                      </span>
                      <span className="font-mono-num text-[#4C1D95] font-semibold">
                        ~₹{m.approximateCostInr}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-4">
              <h3 className="text-base font-bold font-display text-[#1E1633]">
                Safety Precautions & Equipment
              </h3>
              <ul className="list-disc pl-5 text-sm text-[#1E1633] space-y-2">
                {result.safetyPrecautions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
              {result.safetyEquipment.length > 0 && (
                <div className="pt-2 border-t border-purple-900/10">
                  <div className="text-xs font-semibold text-[#5B5273] mb-1.5">Safety Equipment</div>
                  <div className="text-sm text-[#1E1633]">
                    {result.safetyEquipment.join(' · ')}
                  </div>
                </div>
              )}
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-900/10 text-xs sm:text-sm text-emerald-950">
                <strong>Sustainability Note:</strong> {result.sustainabilityNote}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="bg-white rounded-3xl border border-purple-900/10 p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || savedSuccess}
                className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  savedSuccess
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#4C1D95] text-white hover:bg-[#3B0764]'
                }`}
              >
                <BookmarkCheck className="w-4 h-4" />
                {savedSuccess ? 'Saved to My Repairs' : saving ? 'Saving...' : 'Save to My Repairs'}
              </button>

              <button
                type="button"
                onClick={() => onOpenChatWithContext(result)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-sm font-semibold hover:bg-[#DDD6FE] transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Ask Follow-up in AI Chat
              </button>
            </div>

            <button
              type="button"
              onClick={() => onFindNearbyPros(result.recommendedProType)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFF1EF] text-[#C83B2E] text-sm font-semibold hover:bg-[#FFE3DF] transition-colors"
            >
              <MapPin className="w-4 h-4" />
              Find Nearby {result.recommendedProType}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
