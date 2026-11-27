import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { CURATED_GUIDES, REPAIR_CATEGORIES } from '../data/categoriesAndGuides';
import { CuratedGuide, RepairCategory } from '../types/repair';

interface ExploreViewProps {
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onStartDiagnosis: (categoryName: string, itemName: string, problemHint?: string) => void;
  onOpenGuide: (guide: CuratedGuide) => void;
  onFindNearbyPros: (query: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  selectedCategoryId,
  onSelectCategory,
  onStartDiagnosis,
  onOpenGuide,
  onFindNearbyPros,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const activeCategory: RepairCategory | null = useMemo(
    () => REPAIR_CATEGORIES.find((c) => c.id === selectedCategoryId) || null,
    [selectedCategoryId]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{ category: RepairCategory; item: RepairCategory['items'][number] }> = [];
    for (const cat of REPAIR_CATEGORIES) {
      for (const item of cat.items) {
        if (
          item.name.toLowerCase().includes(q) ||
          cat.name.toLowerCase().includes(q) ||
          item.commonIssues.some((iss) => iss.toLowerCase().includes(q))
        ) {
          matches.push({ category: cat, item });
        }
      }
    }
    return matches;
  }, [searchQuery]);

  if (activeCategory) {
    const categoryGuides = CURATED_GUIDES.filter((g) => g.categoryId === activeCategory.id);

    return (
      <div className="space-y-6 pb-8">
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#4C1D95] hover:bg-[#EDE9FE] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          All Repair Categories
        </button>

        {/* Category Assistance Header */}
        <div className="bg-white rounded-3xl border border-purple-900/10 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#6D28D9]">
              Category {activeCategory.code} · {activeCategory.items.length} item types
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#1E1633]">
              {activeCategory.name}
            </h1>
            <p className="text-sm text-[#5B5273]">{activeCategory.tagline}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onStartDiagnosis(activeCategory.name, '', '')}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors"
            >
              <Wrench className="w-4 h-4" />
              Diagnose {activeCategory.name} Item
            </button>
            <button
              type="button"
              onClick={() =>
                onFindNearbyPros(activeCategory.items[0]?.typicalProQuery || `${activeCategory.name} repair`)
              }
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFF1EF] text-[#C83B2E] text-sm font-semibold hover:bg-[#FFE3DF] transition-colors"
            >
              <MapPin className="w-4 h-4" />
              Nearby Specialists
            </button>
          </div>
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeCategory.items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-purple-900/10 p-5 flex flex-col justify-between gap-4 hover:border-purple-900/25 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold font-display text-[#1E1633]">{item.name}</h2>
                  <span className="text-xs text-[#5B5273]">{activeCategory.name}</span>
                </div>
                <p className="text-xs text-[#5B5273]">
                  Common issues: {item.commonIssues.join(' · ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onStartDiagnosis(activeCategory.name, item.name, '')}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold hover:bg-[#DDD6FE] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Diagnose Issue
                </button>
                <button
                  type="button"
                  onClick={() => onFindNearbyPros(item.typicalProQuery)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF8FF] border border-purple-900/10 text-[#1E1633] text-xs font-medium hover:bg-[#EDE9FE]/50 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#E85A4F]" />
                  Find Technician
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Related Guides in Category */}
        {categoryGuides.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold font-display text-[#1E1633]">
              Step-by-Step Guides for {activeCategory.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryGuides.map((guide) => (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => onOpenGuide(guide)}
                  className="bg-white rounded-2xl border border-purple-900/10 p-4 text-left flex items-center justify-between gap-4 hover:border-purple-900/25 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-[#5B5273]">
                      {guide.difficulty} · <span className="font-mono-num">{guide.estimatedTime}</span>
                    </div>
                    <div className="text-base font-bold font-display text-[#1E1633]">{guide.title}</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#4C1D95] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#1E1633]">
          Explore All Repair Categories
        </h1>
        <p className="text-sm text-[#5B5273]">
          Browse everyday household items from electronics to clothing, or search any unlisted item for instant AI help.
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-purple-900/15 p-2 flex items-center gap-2 shadow-sm">
        <Search className="w-5 h-5 text-[#5B5273] ml-2.5 shrink-0" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search items (e.g., mixer, zipper, bicycle, watch, toaster)..."
          className="w-full min-h-[44px] bg-transparent text-sm text-[#1E1633] focus:outline-none"
        />
        {searchQuery.trim() && (
          <button
            type="button"
            onClick={() => onStartDiagnosis('Home & Daily-Use Items', searchQuery.trim(), '')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4C1D95] text-white text-xs sm:text-sm font-semibold hover:bg-[#3B0764] transition-colors whitespace-nowrap shrink-0"
          >
            Ask AI
          </button>
        )}
      </div>

      {/* Live Search Results */}
      {searchQuery.trim() ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold font-display text-[#1E1633]">
              Matching Items ({searchResults.length})
            </h2>
            <button
              type="button"
              onClick={() => onStartDiagnosis('Other everyday objects', searchQuery.trim(), '')}
              className="text-xs font-semibold text-[#4C1D95] hover:underline"
            >
              Diagnose "{searchQuery.trim()}" directly with AI →
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-6 text-center space-y-3">
              <p className="text-sm text-[#5B5273]">
                "{searchQuery.trim()}" isn't in our quick index, but FixItFirst AI can diagnose any everyday object.
              </p>
              <button
                type="button"
                onClick={() => onStartDiagnosis('Home & Daily-Use Items', searchQuery.trim(), '')}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Diagnose "{searchQuery.trim()}" with Gemini AI
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {searchResults.map(({ category, item }) => (
                <button
                  key={`${category.id}-${item.id}`}
                  type="button"
                  onClick={() => onStartDiagnosis(category.name, item.name, '')}
                  className="bg-white rounded-2xl border border-purple-900/10 p-4 text-left flex items-center justify-between gap-3 hover:border-purple-900/25 transition-colors"
                >
                  <div>
                    <div className="text-xs text-[#5B5273]">{category.name}</div>
                    <div className="text-base font-bold text-[#1E1633]">{item.name}</div>
                    <div className="text-xs text-[#5B5273] mt-0.5">{item.commonIssues.join(' · ')}</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#4C1D95] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Category Cards A–G */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {REPAIR_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="bg-white rounded-3xl border border-purple-900/10 p-5 text-left flex flex-col justify-between gap-4 hover:border-purple-900/25 hover:shadow-sm transition-all"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`w-9 h-9 rounded-xl ${cat.accentBg} ${cat.accentText} font-display font-bold text-sm flex items-center justify-center`}
                  >
                    {cat.code}
                  </span>
                  <span className="text-xs text-[#5B5273] font-mono-num">{cat.items.length} items</span>
                </div>
                <h2 className="text-lg font-bold font-display text-[#1E1633]">{cat.name}</h2>
                <p className="text-xs sm:text-sm text-[#5B5273]">{cat.tagline}</p>
              </div>

              <div className="pt-2 border-t border-purple-900/10 flex items-center justify-between text-xs font-semibold text-[#4C1D95]">
                <span className="truncate pr-2">
                  {cat.items
                    .slice(0, 3)
                    .map((i) => i.name)
                    .join(', ')}
                  ...
                </span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
