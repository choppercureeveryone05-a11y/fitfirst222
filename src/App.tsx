import React, { useEffect, useState } from 'react';
import {
  Compass,
  Home,
  MapPin,
  MessageSquare,
  UserCircle2,
  Wrench,
} from 'lucide-react';
import { AiChatDrawer } from './components/AiChatDrawer';
import { DiagnosisWorkspace } from './components/DiagnosisWorkspace';
import { ExploreView } from './components/ExploreView';
import { GuideDetailView } from './components/GuideDetailView';
import { HomeView } from './components/HomeView';
import { LogoMark } from './components/LogoMark';
import { MyRepairsView } from './components/MyRepairsView';
import { NearbyView } from './components/NearbyView';
import { ProfileView } from './components/ProfileView';
import { ToolsHubView } from './components/ToolsHubView';
import { useFixItData } from './hooks/useFixItData';
import { CuratedGuide, DiagnosisResult, NavTab } from './types/repair';

type ActiveOverlay =
  | { type: 'none' }
  | { type: 'diagnose'; category: string; itemName: string; problemHint: string }
  | { type: 'guide'; guide: CuratedGuide }
  | {
      type: 'tools';
      mode: 'cost' | 'decision';
      prefill?: {
        itemName: string;
        category: string;
        repairCostInr: number;
        replacementCostInr: number;
        issueDescription: string;
      };
    };

export default function App() {
  const {
    user,
    authLoading,
    syncError,
    setSyncError,
    profile,
    repairs,
    favorites,
    bookmarks,
    recentViews,
    handleSignIn,
    handleSignOut,
    recordRecentView,
    saveDiagnosis,
    updateRepairStatus,
    deleteRepair,
    toggleFavoriteProfessional,
    removeFavoriteById,
    toggleBookmarkGuide,
    updateProfile,
    deleteAllSavedData,
  } = useFixItData();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [overlay, setOverlay] = useState<ActiveOverlay>({ type: 'none' });
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [nearbyQuery, setNearbyQuery] = useState<string>('');

  const [chatOpen, setChatOpen] = useState(false);
  const [chatContext, setChatContext] = useState<{
    itemName: string;
    category: string;
    diagnosisSummary: string;
  } | null>(null);

  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    if (!mapsApiKey) {
      fetch('/api/maps-config')
        .then((r) => r.json())
        .then((d) => {
          if (d?.apiKey) setMapsApiKey(d.apiKey);
        })
        .catch(() => {});
    }
  }, [mapsApiKey]);

  const navigateTab = (tab: NavTab) => {
    setActiveTab(tab);
    setOverlay({ type: 'none' });
    if (tab !== 'explore') {
      setSelectedCategoryId(null);
    }
  };

  const openDiagnosis = (categoryName: string, itemName: string, problemHint = '') => {
    setOverlay({
      type: 'diagnose',
      category: categoryName,
      itemName,
      problemHint,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openGuide = (guide: CuratedGuide) => {
    recordRecentView({
      id: guide.id,
      type: 'guide',
      title: guide.title,
      category: guide.categoryName,
      difficulty: guide.difficulty,
    });
    setOverlay({ type: 'guide', guide });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNearbyWithQuery = (query = '') => {
    if (query) setNearbyQuery(query);
    setOverlay({ type: 'none' });
    setActiveTab('nearby');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const completedCount = repairs.filter((r) => r.status === 'completed').length;

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-[#1E1633] flex flex-col">
      {/* Tier 1/2 Google Maps Demo Key Quota Banner */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top App Bar (Desktop 3-zone contract; compact 52px bar on mobile) */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-purple-900/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[52px] md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="flex items-center gap-2.5 text-lg font-extrabold font-display tracking-tight text-[#4C1D95] whitespace-nowrap shrink-0"
          >
            <LogoMark className="w-8 h-8" />
            <span>FixItFirst</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#5B5273]">
            {(
              [
                ['home', 'Home'],
                ['explore', 'Explore'],
                ['nearby', 'Nearby'],
                ['repairs', 'My Repairs'],
                ['profile', 'Profile'],
              ] as Array<[NavTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => navigateTab(id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === id && overlay.type === 'none'
                    ? 'border-[#4C1D95] text-[#4C1D95]'
                    : 'border-transparent hover:text-[#1E1633]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openDiagnosis('Electronics', '', '')}
              className="min-h-[38px] md:min-h-[42px] px-3.5 md:px-4 py-1.5 rounded-xl bg-[#4C1D95] text-white text-xs md:text-sm font-semibold hover:bg-[#3B0764] transition-colors whitespace-nowrap shrink-0"
            >
              Ask AI
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {syncError && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FFF1EF] border border-[#E85A4F]/30 text-xs sm:text-sm text-[#B43025] flex items-center justify-between gap-3">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {overlay.type === 'diagnose' && (
          <DiagnosisWorkspace
            initialCategory={overlay.category}
            initialItemName={overlay.itemName}
            initialProblem={overlay.problemHint}
            userCity={profile.city}
            onClose={() => setOverlay({ type: 'none' })}
            onSaveDiagnosis={async (diag: DiagnosisResult) => {
              await saveDiagnosis(diag);
            }}
            onDiagnosisComplete={(diag: DiagnosisResult) => {
              recordRecentView({
                id: diag.itemName,
                type: 'diagnosis',
                title: diag.itemName,
                category: diag.category,
                difficulty: diag.difficulty,
              });
            }}
            onFindNearbyPros={(proQuery) => openNearbyWithQuery(proQuery)}
            onOpenRepairVsReplace={(prefill) =>
              setOverlay({ type: 'tools', mode: 'decision', prefill })
            }
            onOpenChatWithContext={(diag) => {
              setChatContext({
                itemName: diag.itemName,
                category: diag.category,
                diagnosisSummary: diag.possibleProblems[0] || diag.problemDescription,
              });
              setChatOpen(true);
            }}
          />
        )}

        {overlay.type === 'guide' && (
          <GuideDetailView
            guide={overlay.guide}
            isBookmarked={bookmarks.some((b) => b.guideId === overlay.guide.id)}
            onBack={() => setOverlay({ type: 'none' })}
            onToggleBookmark={toggleBookmarkGuide}
            onFindPros={(q) => openNearbyWithQuery(q)}
            onAskAiAboutGuide={(guide) => {
              setChatContext({
                itemName: guide.itemName,
                category: guide.categoryName,
                diagnosisSummary: guide.overview,
              });
              setChatOpen(true);
            }}
          />
        )}

        {overlay.type === 'tools' && (
          <ToolsHubView
            initialMode={overlay.mode}
            userCity={profile.city}
            prefillDecision={overlay.prefill}
            onBack={() => setOverlay({ type: 'none' })}
            onFindNearbyPros={(q) => openNearbyWithQuery(q)}
          />
        )}

        {overlay.type === 'none' && activeTab === 'home' && (
          <HomeView
            userName={profile.displayName}
            recentViews={recentViews}
            onStartDiagnosis={openDiagnosis}
            onOpenPhotoDiagnosis={() => openDiagnosis('Electronics', '', '')}
            onOpenChat={() => setChatOpen(true)}
            onSelectCategory={(catId) => {
              setSelectedCategoryId(catId);
              setActiveTab('explore');
            }}
            onOpenExplore={() => navigateTab('explore')}
            onOpenNearby={openNearbyWithQuery}
            onOpenGuide={openGuide}
            onOpenCostEstimator={() => setOverlay({ type: 'tools', mode: 'cost' })}
            onOpenRepairVsReplace={() => setOverlay({ type: 'tools', mode: 'decision' })}
          />
        )}

        {overlay.type === 'none' && activeTab === 'explore' && (
          <ExploreView
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            onStartDiagnosis={openDiagnosis}
            onOpenGuide={openGuide}
            onFindNearbyPros={openNearbyWithQuery}
          />
        )}

        {overlay.type === 'none' && activeTab === 'nearby' && (
          <NearbyView
            initialQuery={nearbyQuery}
            defaultCity={profile.city}
            mapsApiKey={mapsApiKey}
            favorites={favorites}
            onToggleFavorite={toggleFavoriteProfessional}
          />
        )}

        {overlay.type === 'none' && activeTab === 'repairs' && (
          <MyRepairsView
            isSignedIn={Boolean(user)}
            repairs={repairs}
            favorites={favorites}
            bookmarks={bookmarks}
            onSignIn={handleSignIn}
            onUpdateStatus={updateRepairStatus}
            onDeleteRepair={deleteRepair}
            onRemoveFavorite={removeFavoriteById}
            onOpenGuide={openGuide}
            onStartNewDiagnosis={() => openDiagnosis('Electronics', '', '')}
            onFindNearbyPros={openNearbyWithQuery}
          />
        )}

        {overlay.type === 'none' && activeTab === 'profile' && (
          <ProfileView
            user={user}
            authLoading={authLoading}
            profile={profile}
            repairsCount={repairs.length}
            completedCount={completedCount}
            favoritesCount={favorites.length}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onUpdateProfile={updateProfile}
            onDeleteAllData={deleteAllSavedData}
          />
        )}
      </main>

      {/* Floating AI Chat Launcher (Desktop & Mobile above bottom bar) */}
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        aria-label="Open FixItFirst AI Chat"
        className="fixed right-4 bottom-20 md:bottom-6 z-40 min-h-[48px] px-4 rounded-full bg-[#E85A4F] text-white shadow-lg shadow-rose-900/20 flex items-center gap-2 text-sm font-semibold hover:bg-[#D4463B] active:scale-[0.98] transition-all"
      >
        <MessageSquare className="w-4 h-4" />
        <span className="hidden sm:inline">FixItFirst Chat</span>
      </button>

      {/* Fixed 5-Tab Bottom Navigation Bar (Android-first mobile viewport) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-purple-900/10 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-14">
          {(
            [
              { id: 'home', label: 'Home', Icon: Home },
              { id: 'explore', label: 'Explore', Icon: Compass },
              { id: 'nearby', label: 'Nearby', Icon: MapPin },
              { id: 'repairs', label: 'My Repairs', Icon: Wrench },
              { id: 'profile', label: 'Profile', Icon: UserCircle2 },
            ] as Array<{ id: NavTab; label: string; Icon: React.ComponentType<{ className?: string }> }>
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id && overlay.type === 'none';
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTab(id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#4C1D95]' : 'text-[#5B5273]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* AI Chat Assistant Drawer */}
      <AiChatDrawer
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        repairContext={chatContext}
        onFindNearby={openNearbyWithQuery}
      />
    </div>
  );
}
