import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckSquare,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  ShieldAlert,
  Square,
  Wrench,
} from 'lucide-react';
import { CuratedGuide } from '../types/repair';

interface GuideDetailViewProps {
  guide: CuratedGuide;
  isBookmarked: boolean;
  onBack: () => void;
  onToggleBookmark: (guide: CuratedGuide) => void;
  onFindPros: (query: string) => void;
  onAskAiAboutGuide: (guide: CuratedGuide) => void;
}

export const GuideDetailView: React.FC<GuideDetailViewProps> = ({
  guide,
  isBookmarked,
  onBack,
  onToggleBookmark,
  onFindPros,
  onAskAiAboutGuide,
}) => {
  const [checkedTools, setCheckedTools] = useState<Record<string, boolean>>({});
  const [toolSearch, setToolSearch] = useState('');
  const [imgError, setImgError] = useState(false);

  const toggleTool = (name: string) => {
    setCheckedTools((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const filteredTools = guide.tools.filter((t) =>
    t.name.toLowerCase().includes(toolSearch.toLowerCase()) ||
    t.purpose.toLowerCase().includes(toolSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#4C1D95] hover:bg-[#EDE9FE] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <button
          type="button"
          onClick={() => onToggleBookmark(guide)}
          className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
            isBookmarked
              ? 'bg-[#4C1D95] text-white border-[#4C1D95]'
              : 'bg-white text-[#4C1D95] border-purple-900/15 hover:bg-[#EDE9FE]/60'
          }`}
        >
          {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          {isBookmarked ? 'Bookmarked' : 'Bookmark Guide'}
        </button>
      </div>

      {/* Hero Photo & Overview */}
      <div className="bg-white rounded-3xl border border-purple-900/10 overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[220px] bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE]">
            {!imgError ? (
              <img
                src={guide.imageUrl}
                alt={guide.title}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover min-h-[220px]"
              />
            ) : (
              <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-6 text-[#4C1D95]">
                <Wrench className="w-10 h-10 mb-2 opacity-70" />
                <span className="text-sm font-medium">{guide.itemName}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B5273] font-medium">
                <span>{guide.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span>Difficulty: {guide.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{guide.estimatedTime}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-[#4C1D95] font-semibold">Est. {guide.costRangeInr}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#1E1633] text-balance">
                {guide.title}
              </h1>

              <p className="text-sm sm:text-base text-[#5B5273] leading-relaxed">{guide.overview}</p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onAskAiAboutGuide(guide)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Ask AI About This Repair
              </button>
              <button
                type="button"
                onClick={() => onFindPros(guide.recommendedProType)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FFF1EF] text-[#C83B2E] text-sm font-semibold hover:bg-[#FFE3DF] transition-colors"
              >
                <MapPin className="w-4 h-4" />
                Find Nearby {guide.recommendedProType}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Safety Warnings */}
      <div className="bg-[#FFF1EF] border border-[#E85A4F]/25 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2.5 text-[#B43025]">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <h2 className="text-base font-bold font-display">
            Safety Precautions {!guide.diySuitable && '— Professional Recommended'}
          </h2>
        </div>
        <ul className="space-y-2 text-sm text-[#6B211B] list-disc pl-5">
          {guide.safetyWarnings.map((w, idx) => (
            <li key={idx}>{w}</li>
          ))}
        </ul>
        <p className="text-xs text-[#872B23] pt-1">
          <strong>Time note:</strong> {guide.timeCaveat}
        </p>
      </div>

      {/* Tools, Materials & Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold font-display text-[#1E1633]">Required Tools Checklist</h2>
            <span className="text-xs text-[#5B5273] font-mono-num">
              {Object.values(checkedTools).filter(Boolean).length}/{guide.tools.length} ready
            </span>
          </div>

          <input
            type="search"
            value={toolSearch}
            onChange={(e) => setToolSearch(e.target.value)}
            placeholder="Search tools or buy online..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF8FF] border border-purple-900/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
          />

          <div className="divide-y divide-purple-900/10">
            {filteredTools.map((tool) => {
              const checked = Boolean(checkedTools[tool.name]);
              return (
                <div key={tool.name} className="py-3 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleTool(tool.name)}
                    className="flex items-start gap-3 text-left flex-1 min-h-[44px]"
                  >
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-[#4C1D95] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-[#5B5273] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className={`text-sm font-medium ${checked ? 'line-through text-[#5B5273]' : 'text-[#1E1633]'}`}>
                        {tool.name} · <span className="font-mono-num text-xs">Qty {tool.quantity}</span>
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
                    Find
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-5">
          <div className="space-y-3">
            <h2 className="text-lg font-bold font-display text-[#1E1633]">Materials & Approximate Cost</h2>
            <div className="divide-y divide-purple-900/10">
              {guide.materials.map((mat) => (
                <div key={mat.name} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="font-medium text-[#1E1633]">{mat.name}</div>
                    <div className="text-xs text-[#5B5273]">{mat.quantity}</div>
                  </div>
                  <span className="font-mono-num font-semibold text-[#4C1D95] shrink-0">
                    ~₹{mat.approximateCostInr}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#5B5273]">
              Prices shown are approximate Indian market ranges, not fixed store quotes.
            </p>
          </div>

          <div className="pt-2 border-t border-purple-900/10 space-y-2">
            <h3 className="text-sm font-bold text-[#1E1633]">Safety Gear Recommended</h3>
            <ul className="text-sm text-[#5B5273] list-disc pl-5 space-y-1">
              {guide.safetyEquipment.map((eq, i) => (
                <li key={i}>{eq}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Numbered Step-by-Step Instructions */}
      <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold font-display text-[#1E1633]">Step-by-Step Instructions</h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#5B5273] font-mono-num">
            <Clock className="w-3.5 h-3.5" />
            {guide.estimatedTime}
          </span>
        </div>

        <ol className="space-y-4">
          {guide.steps.map((step) => (
            <li
              key={step.stepNumber}
              className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#4C1D95] text-white text-xs font-bold font-mono-num flex items-center justify-center shrink-0">
                    {step.stepNumber}
                  </span>
                  <h3 className="text-base font-semibold text-[#1E1633]">{step.title}</h3>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    step.isBeginnerFriendly ? 'text-emerald-800' : 'text-[#C83B2E]'
                  }`}
                >
                  {step.isBeginnerFriendly ? 'Beginner-friendly step' : 'Professional recommended'}
                </span>
              </div>
              <p className="text-sm text-[#5B5273] leading-relaxed pl-10">{step.instruction}</p>
              {step.safetyNote && (
                <p className="text-xs text-[#B43025] pl-10 font-medium">
                  Caution: {step.safetyNote}
                </p>
              )}
            </li>
          ))}
        </ol>

        <div className="p-4 rounded-2xl bg-[#EDE9FE]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#3B0764]">When to Call a Professional</h3>
            <p className="text-xs sm:text-sm text-[#4C1D95]">{guide.whenToContactPro}</p>
          </div>
          <button
            type="button"
            onClick={() => onFindPros(guide.recommendedProType)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors shrink-0"
          >
            Find Nearby {guide.recommendedProType}
          </button>
        </div>
      </div>
    </div>
  );
};
