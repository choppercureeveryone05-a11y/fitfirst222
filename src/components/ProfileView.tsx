import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Leaf,
  LogIn,
  LogOut,
  Save,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { REPAIR_CATEGORIES } from '../data/categoriesAndGuides';
import { UserProfileRecord } from '../types/repair';

interface ProfileViewProps {
  user: User | null;
  authLoading: boolean;
  profile: UserProfileRecord;
  repairsCount: number;
  completedCount: number;
  favoritesCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateProfile: (updates: {
    displayName: string;
    city: string;
    preferredCategories: string[];
  }) => Promise<void>;
  onDeleteAllData: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  authLoading,
  profile,
  repairsCount,
  completedCount,
  favoritesCount,
  onSignIn,
  onSignOut,
  onUpdateProfile,
  onDeleteAllData,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [city, setCity] = useState(profile.city);
  const [preferred, setPreferred] = useState<string[]>(profile.preferredCategories);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setCity(profile.city);
    setPreferred(profile.preferredCategories);
  }, [profile]);

  const toggleCategory = (catName: string) => {
    setPreferred((prev) =>
      prev.includes(catName) ? prev.filter((c) => c !== catName) : [...prev, catName].slice(0, 10)
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onUpdateProfile({
        displayName: displayName.trim() || 'FixItFirst User',
        city: city.trim() || 'India',
        preferredCategories: preferred,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteAll = async () => {
    setDeleting(true);
    try {
      await onDeleteAllData();
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#1E1633]">Profile & Account</h1>
        <p className="text-sm text-[#5B5273]">
          Manage your location defaults, preferred repair categories, and saved data.
        </p>
      </div>

      {/* Account Card */}
      <div className="bg-white rounded-3xl border border-purple-900/10 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover border border-purple-900/15"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center">
              <UserCircle2 className="w-8 h-8" />
            </div>
          )}
          <div>
            <div className="text-lg font-bold font-display text-[#1E1633]">{profile.displayName}</div>
            <div className="text-xs sm:text-sm text-[#5B5273]">
              {user ? user.email : 'Guest Mode · Local device storage'}
            </div>
          </div>
        </div>

        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            disabled={authLoading}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm font-semibold text-[#1E1633] hover:bg-[#EDE9FE]"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authLoading}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors"
          >
            <LogIn className="w-4 h-4" />
            {authLoading ? 'Signing in...' : 'Sign in with Google'}
          </button>
        )}
      </div>

      {/* Repair & Sustainability Impact */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-purple-900/10 p-4">
          <div className="text-xs text-[#5B5273]">Diagnoses Saved</div>
          <div className="text-2xl font-bold font-mono-num text-[#4C1D95] mt-1">{repairsCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-purple-900/10 p-4">
          <div className="text-xs text-[#5B5273]">Items Fixed</div>
          <div className="text-2xl font-bold font-mono-num text-emerald-800 mt-1">{completedCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-purple-900/10 p-4">
          <div className="text-xs text-[#5B5273]">Saved Shops</div>
          <div className="text-2xl font-bold font-mono-num text-[#1E1633] mt-1">{favoritesCount}</div>
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-900/10 rounded-2xl p-4 flex items-start gap-3">
        <Leaf className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed">
          Every repaired device or household item keeps plastics, metals, and lithium batteries out of Indian landfills while saving money compared to buying new.
        </p>
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-3xl border border-purple-900/10 p-6 shadow-sm space-y-5"
      >
        <h2 className="text-lg font-bold font-display text-[#1E1633]">Preferences</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#5B5273]">Display Name</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#5B5273]">Default City / Locality</span>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={120}
              placeholder="e.g., Bengaluru, India"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            />
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#5B5273]">Preferred Repair Categories</span>
          <div className="flex flex-wrap gap-2">
            {REPAIR_CATEGORIES.map((cat) => {
              const active = preferred.includes(cat.name);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.name)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#4C1D95] text-white border-[#4C1D95]'
                      : 'bg-[#FAF8FF] text-[#5B5273] border-purple-900/10 hover:bg-[#EDE9FE]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4" />
              Preferences saved
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Delete All Saved Data */}
      <div className="bg-white rounded-3xl border border-[#E85A4F]/25 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold font-display text-[#1E1633]">Clear Saved Data</h2>
          <p className="text-xs sm:text-sm text-[#5B5273]">
            Permanently remove your saved diagnoses, favourite shops, and bookmarked guides.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FFF1EF] text-[#C83B2E] text-sm font-semibold hover:bg-[#FFE3DF] transition-colors shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          Delete Saved Data
        </button>
      </div>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <h3 className="text-lg font-bold font-display text-[#1E1633]">Delete all saved data?</h3>
            <p className="text-sm text-[#5B5273]">
              This will permanently erase all saved repair requests, bookmarked guides, and favourite professionals.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-[#FAF8FF] text-sm font-semibold text-[#5B5273]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAll}
                disabled={deleting}
                className="min-h-[44px] px-4 rounded-xl bg-[#C83B2E] text-white text-sm font-semibold hover:bg-[#B43025]"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
