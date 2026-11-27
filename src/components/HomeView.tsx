import React, { useState } from 'react';
import {
  Calculator,
  Camera,
  ChevronRight,
  Leaf,
  Lightbulb,
  MapPin,
  MessageSquare,
  Scale,
  Search,
  Wrench,
} from 'lucide-react';
import { CURATED_GUIDES, REPAIR_CATEGORIES, REPAIR_TIPS } from '../data/categoriesAndGuides';
import { RecentViewedItem } from '../hooks/useFixItData';
import { CuratedGuide } from '../types/repair';

interface HomeViewProps {
  userName: string;
  recentViews: RecentViewedItem[];
  onStartDiagnosis: (categoryName: string, itemName: string, problemHint?: string) => void;
  onOpenPhotoDiagnosis: () => void;
  onOpenChat: () => void;
  onSelectCategory: (categoryId: string) => void;
  onOpenExplore: () => void;
  onOpenNearby: (query?: string) => void;
  onOpenGuide: (guide: CuratedGuide) => void;
  onOpenCostEstimator: () => void;
  onOpenRepairVsReplace: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  userName,
  recentViews,
  onStartDiagnosis,
  onOpenPhotoDiagnosis,
  onOpenChat,
  onSelectCategory,
  onOpenExplore,
  onOpenNearby,
  onOpenGuide,
  onOpenCostEstimator,
  onOpenRepairVsReplace,
}) => {
  const [quickQuery, setQuickQuery] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [guideImgFailed, setGuideImgFailed] = useState<Record<string, boolean>>({});

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) {
      onStartDiagnosis('Electronics', '', '');
      return;
    }
    onStartDiagnosis('Electronics', q, '');
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Hero & Search Anchor */}
      <section className="bg-white rounded-3xl border border-purple-900/10 overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#6D28D9]">
                Welcome back, {userName} · Don't Throw It. Try to Fix It.
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-[#1E1633] tracking-tight text-balance">
                What do you need to fix today?
              </h1>
              <p className="text-sm sm:text-base text-[#5B5273] max-w-xl leading-relaxed">
                Get safe AI troubleshooting, approximate INR repair estimates, tool checklists, and verified nearby technicians in minutes.
              </p>
            </div>

            <div className="space-y-3">
              <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-[#FAF8FF] border border-purple-900/15"
              >
                <div className="flex items-center gap-2.5 flex-1 px-2">
                  <Search className="w-5 h-5 text-[#5B5273] shrink-0" />
                  <input
                    type="text"
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    placeholder="What do you need help fixing? (e.g., ceiling fan, leaky tap)"
                    className="w-full min-h-[44px] bg-transparent text-sm text-[#1E1633] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors whitespace-nowrap shrink-0"
                >
                  Diagnose Item
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenPhotoDiagnosis}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FFF1EF] text-[#C83B2E] text-sm font-semibold hover:bg-[#FFE3DF] transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  Upload a Photo
                </button>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-sm font-semibold hover:bg-[#DDD6FE] transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  Ask AI Assistant
                </button>
                <button
                  type="button"
                  onClick={() => onOpenNearby()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF8FF] border border-purple-900/10 text-[#1E1633] text-sm font-semibold hover:bg-[#EDE9FE]/50 transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#E85A4F]" />
                  Nearby Pros
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[210px] bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE]">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_repair_workbench_1795774865849.jpg"
                alt="Organized home repair workbench with laptop, precision screwdrivers, and multimeter"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover min-h-[210px]"
              />
            ) : (
              <div className="w-full h-full min-h-[210px] flex flex-col items-center justify-center p-6 text-[#4C1D95]">
                <Wrench className="w-10 h-10 mb-2" />
                <span className="text-sm font-semibold">FixItFirst Repair Workbench</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Decision & Cost Tools Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={onOpenCostEstimator}
          className="bg-white rounded-2xl border border-purple-900/10 p-5 text-left flex items-start gap-3.5 hover:border-purple-900/25 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold font-display text-[#1E1633]">Smart Cost Estimator</div>
            <p className="text-xs text-[#5B5273] mt-0.5">
              Parts & labour ranges in ₹ INR before calling a technician.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenRepairVsReplace}
          className="bg-white rounded-2xl border border-purple-900/10 p-5 text-left flex items-start gap-3.5 hover:border-purple-900/25 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FFF1EF] text-[#C83B2E] flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold font-display text-[#1E1633]">Repair vs Replace</div>
            <p className="text-xs text-[#5B5273] mt-0.5">
              Compare age, warranty, cost & e-waste impact clearly.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenNearby('repair shop technician')}
          className="bg-white rounded-2xl border border-purple-900/10 p-5 text-left flex items-start gap-3.5 hover:border-purple-900/25 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold font-display text-[#1E1633]">Nearby Professionals</div>
            <p className="text-xs text-[#5B5273] mt-0.5">
              Verified local electricians, plumbers & gadget technicians.
            </p>
          </div>
        </button>
      </section>

      {/* Explore Categories */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold font-display text-[#1E1633]">Explore Categories</h2>
          <button
            type="button"
            onClick={onOpenExplore}
            className="min-h-[40px] px-3 text-sm font-semibold text-[#4C1D95] hover:underline"
          >
            View all 7 categories →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {REPAIR_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="bg-white rounded-2xl border border-purple-900/10 p-4 text-left hover:border-purple-900/25 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-8 h-8 rounded-lg ${cat.accentBg} ${cat.accentText} font-display font-bold text-xs flex items-center justify-center`}
                >
                  {cat.code}
                </span>
                <ChevronRight className="w-4 h-4 text-[#5B5273]" />
              </div>
              <div className="text-sm font-bold font-display text-[#1E1633]">{cat.name}</div>
              <div className="text-xs text-[#5B5273] line-clamp-1">{cat.tagline}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Popular Repair Guides */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold font-display text-[#1E1633]">Popular Repair Guides</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CURATED_GUIDES.map((guide) => (
            <button
              key={guide.id}
              type="button"
              onClick={() => onOpenGuide(guide)}
              className="bg-white rounded-3xl border border-purple-900/10 overflow-hidden text-left flex flex-col hover:border-purple-900/25 transition-colors"
            >
              <div className="aspect-[4/3] w-full bg-[#EDE9FE] overflow-hidden">
                {!guideImgFailed[guide.id] ? (
                  <img
                    src={guide.imageUrl}
                    alt={guide.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setGuideImgFailed((prev) => ({ ...prev, [guide.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#4C1D95]">
                    <Wrench className="w-8 h-8 opacity-70" />
                  </div>
                )}
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="text-xs text-[#5B5273]">
                    {guide.categoryName} · {guide.difficulty}
                  </div>
                  <h3 className="text-sm font-bold font-display text-[#1E1633] leading-snug">
                    {guide.title}
                  </h3>
                </div>
                <div className="text-xs font-mono-num text-[#4C1D95] font-semibold pt-1">
                  {guide.estimatedTime} · {guide.costRangeInr}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recently Viewed + Tips + Sustainability */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-purple-900/10 p-6 space-y-4">
          <h2 className="text-lg font-bold font-display text-[#1E1633]">Recently Viewed Repairs</h2>
          {recentViews.length === 0 ? (
            <p className="text-sm text-[#5B5273]">
              Guides and AI diagnoses you open will appear here for quick access.
            </p>
          ) : (
            <div className="divide-y divide-purple-900/10">
              {recentViews.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  onClick={() => {
                    const matched = CURATED_GUIDES.find((g) => g.id === item.id);
                    if (matched) {
                      onOpenGuide(matched);
                    } else {
                      onStartDiagnosis(item.category, item.title, '');
                    }
                  }}
                  className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FAF8FF] rounded-lg px-2 -mx-2 transition-colors"
                >
                  <div>
                    <div className="text-xs text-[#5B5273]">
                      {item.category} · {item.difficulty}
                    </div>
                    <div className="text-sm font-semibold text-[#1E1633]">{item.title}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#4C1D95] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-3xl border border-purple-900/10 p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#4C1D95]">
              <Lightbulb className="w-5 h-5" />
              <h2 className="text-lg font-bold font-display text-[#1E1633]">Smart Repair Tips</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REPAIR_TIPS.map((tip) => (
                <div
                  key={tip.title}
                  className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-1"
                >
                  <div className="text-xs font-bold text-[#1E1633]">{tip.title}</div>
                  <p className="text-xs text-[#5B5273] leading-relaxed">{tip.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-emerald-50 border border-emerald-900/10 rounded-3xl p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold font-display text-emerald-950">
                Why Repair First?
              </h2>
              <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
                Extending the life of a smartphone, ceiling fan, or kitchen appliance by just 2 years cuts its lifecycle carbon footprint significantly and reduces toxic e-waste.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
