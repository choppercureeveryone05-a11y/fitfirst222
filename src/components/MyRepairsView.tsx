import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Trash2,
  Wrench,
} from 'lucide-react';
import { CURATED_GUIDES } from '../data/categoriesAndGuides';
import {
  BookmarkedGuideRecord,
  CuratedGuide,
  FavoriteProfessionalRecord,
  RepairStatus,
  SavedRepairRecord,
} from '../types/repair';

interface MyRepairsViewProps {
  isSignedIn: boolean;
  repairs: SavedRepairRecord[];
  favorites: FavoriteProfessionalRecord[];
  bookmarks: BookmarkedGuideRecord[];
  onSignIn: () => void;
  onUpdateStatus: (repairId: string, status: RepairStatus) => Promise<void>;
  onDeleteRepair: (repairId: string) => Promise<void>;
  onRemoveFavorite: (favoriteId: string) => Promise<void>;
  onOpenGuide: (guide: CuratedGuide) => void;
  onStartNewDiagnosis: () => void;
  onFindNearbyPros: (query: string) => void;
}

const STATUS_LABELS: Record<RepairStatus, string> = {
  diagnosed: 'Diagnosed',
  in_progress: 'In Progress',
  waiting_parts: 'Waiting for Parts',
  completed: 'Completed',
  replaced: 'Replaced',
};

export const MyRepairsView: React.FC<MyRepairsViewProps> = ({
  isSignedIn,
  repairs,
  favorites,
  bookmarks,
  onSignIn,
  onUpdateStatus,
  onDeleteRepair,
  onRemoveFavorite,
  onOpenGuide,
  onStartNewDiagnosis,
  onFindNearbyPros,
}) => {
  const [activeTab, setActiveTab] = useState<'repairs' | 'favorites' | 'bookmarks'>('repairs');

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#1E1633]">My Repairs</h1>
          <p className="text-sm text-[#5B5273]">
            {isSignedIn
              ? 'Synced securely to your FixItFirst cloud account.'
              : 'Guest mode active — saved locally on this device.'}
          </p>
        </div>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-xs sm:text-sm font-semibold hover:bg-[#DDD6FE] transition-colors self-start"
          >
            Sign in with Google to Sync
          </button>
        )}
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#EDE9FE] rounded-xl w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('repairs')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'repairs' ? 'bg-white text-[#4C1D95] shadow-sm' : 'text-[#5B5273]'
          }`}
        >
          Saved Repairs ({repairs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('favorites')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'favorites' ? 'bg-white text-[#4C1D95] shadow-sm' : 'text-[#5B5273]'
          }`}
        >
          Saved Pros ({favorites.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookmarks')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'bookmarks' ? 'bg-white text-[#4C1D95] shadow-sm' : 'text-[#5B5273]'
          }`}
        >
          Bookmarked Guides ({bookmarks.length})
        </button>
      </div>

      {activeTab === 'repairs' && (
        <div className="space-y-4">
          {repairs.length === 0 ? (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-8 text-center space-y-3">
              <Wrench className="w-8 h-8 text-[#6D28D9] mx-auto" />
              <h2 className="text-lg font-bold font-display text-[#1E1633]">No saved repairs yet</h2>
              <p className="text-sm text-[#5B5273] max-w-md mx-auto">
                Run an AI diagnosis on any everyday item and tap "Save to My Repairs" to track steps, costs, and progress here.
              </p>
              <button
                type="button"
                onClick={onStartNewDiagnosis}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors"
              >
                Start First Diagnosis
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {repairs.map((item) => {
                const isTerminal = item.status === 'completed' || item.status === 'replaced';
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl border border-purple-900/10 p-5 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5B5273]">
                        <span>
                          {item.category} · {item.difficulty}
                        </span>
                        <span className="font-mono-num">
                          ₹{item.costMinInr.toLocaleString('en-IN')}–₹{item.costMaxInr.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold font-display text-[#1E1633]">{item.itemName}</h3>
                      <p className="text-xs sm:text-sm text-[#5B5273] line-clamp-2">{item.diagnosisSummary}</p>
                    </div>

                    <div className="pt-3 border-t border-purple-900/10 flex flex-wrap items-center justify-between gap-2">
                      {isTerminal ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="w-4 h-4" />
                          {STATUS_LABELS[item.status]}
                        </span>
                      ) : (
                        <select
                          aria-label={`Repair status for ${item.itemName}`}
                          value={item.status}
                          onChange={(e) => onUpdateStatus(item.id, e.target.value as RepairStatus)}
                          className="min-h-[40px] px-3 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-xs font-semibold text-[#4C1D95] focus:outline-none"
                        >
                          <option value="diagnosed">Diagnosed</option>
                          <option value="in_progress">In Progress</option>
                          <option value="waiting_parts">Waiting for Parts</option>
                          <option value="completed">Completed</option>
                          <option value="replaced">Replaced</option>
                        </select>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onFindNearbyPros(`${item.itemName} repair`)}
                          className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl bg-[#FAF8FF] border border-purple-900/10 text-xs font-semibold text-[#1E1633] hover:bg-[#EDE9FE]"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#E85A4F]" />
                          Pros
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRepair(item.id)}
                          aria-label={`Delete ${item.itemName}`}
                          className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#C83B2E] hover:bg-[#FFF1EF]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'favorites' && (
        <div className="space-y-4">
          {favorites.length === 0 ? (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-8 text-center space-y-3">
              <MapPin className="w-8 h-8 text-[#E85A4F] mx-auto" />
              <h2 className="text-lg font-bold font-display text-[#1E1633]">No favourite repair shops saved</h2>
              <p className="text-sm text-[#5B5273]">
                Bookmark trusted workshops from the Nearby tab so you can call or navigate anytime.
              </p>
              <button
                type="button"
                onClick={() => onFindNearbyPros('repair shop')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold"
              >
                Explore Nearby Pros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {favorites.map((fav) => (
                <div
                  key={fav.id}
                  className="bg-white rounded-3xl border border-purple-900/10 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-[#5B5273]">{fav.category}</div>
                      <h3 className="text-base font-bold font-display text-[#1E1633]">{fav.name}</h3>
                      <p className="text-xs text-[#5B5273] mt-0.5">{fav.address}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(fav.id)}
                      aria-label={`Remove ${fav.name}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#C83B2E] hover:bg-[#FFF1EF]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {fav.phone && (
                      <a
                        href={`tel:${fav.phone}`}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#4C1D95] text-white text-xs font-semibold"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Call
                      </a>
                    )}
                    {fav.googleMapsUri && (
                      <a
                        href={fav.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Maps
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'bookmarks' && (
        <div className="space-y-4">
          {bookmarks.length === 0 ? (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-8 text-center space-y-3">
              <Bookmark className="w-8 h-8 text-[#6D28D9] mx-auto" />
              <h2 className="text-lg font-bold font-display text-[#1E1633]">No bookmarked guides yet</h2>
              <p className="text-sm text-[#5B5273]">
                Open any step-by-step repair guide and tap Bookmark Guide for quick offline reference.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bookmarks.map((bm) => {
                const matchedGuide = CURATED_GUIDES.find((g) => g.id === bm.guideId);
                return (
                  <div
                    key={bm.id}
                    className="bg-white rounded-3xl border border-purple-900/10 p-5 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-[#5B5273]">
                        {bm.category} · {bm.difficulty} · <span className="font-mono-num">{bm.estimatedTime}</span>
                      </div>
                      <h3 className="text-base font-bold font-display text-[#1E1633]">{bm.title}</h3>
                    </div>
                    {matchedGuide && (
                      <button
                        type="button"
                        onClick={() => onOpenGuide(matchedGuide)}
                        className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold shrink-0"
                      >
                        Open
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
