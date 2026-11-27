import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  deleteAllUserDataInFirestore,
  deleteBookmarkFromFirestore,
  deleteFavoriteFromFirestore,
  deleteRepairFromFirestore,
  ensureUserProfile,
  sanitizeId,
  saveBookmarkToFirestore,
  saveFavoriteToFirestore,
  saveRepairToFirestore,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeBookmarks,
  subscribeFavorites,
  subscribeRepairs,
  testFirestoreConnection,
  updateRepairStatusInFirestore,
  updateUserProfileInFirestore,
} from '../lib/firebase';
import {
  BookmarkedGuideRecord,
  CuratedGuide,
  DiagnosisResult,
  FavoriteProfessionalRecord,
  NearbyProfessional,
  RepairStatus,
  SavedRepairRecord,
  UserProfileRecord,
} from '../types/repair';

const GUEST_REPAIRS_KEY = 'fixitfirst_guest_repairs_v1';
const GUEST_FAVS_KEY = 'fixitfirst_guest_favorites_v1';
const GUEST_BOOKMARKS_KEY = 'fixitfirst_guest_bookmarks_v1';
const GUEST_PROFILE_KEY = 'fixitfirst_guest_profile_v1';
const RECENT_VIEWS_KEY = 'fixitfirst_recent_views_v1';

export interface RecentViewedItem {
  id: string;
  type: 'guide' | 'diagnosis';
  title: string;
  category: string;
  difficulty: string;
  viewedAtMs: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useFixItData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfileRecord>(() =>
    readJson<UserProfileRecord>(GUEST_PROFILE_KEY, {
      uid: 'guest',
      displayName: 'Guest Repairer',
      email: '',
      city: 'Bengaluru, India',
      preferredCategories: ['Electronics', 'Home Appliances'],
    })
  );

  const [repairs, setRepairs] = useState<SavedRepairRecord[]>(() =>
    readJson<SavedRepairRecord[]>(GUEST_REPAIRS_KEY, [])
  );
  const [favorites, setFavorites] = useState<FavoriteProfessionalRecord[]>(() =>
    readJson<FavoriteProfessionalRecord[]>(GUEST_FAVS_KEY, [])
  );
  const [bookmarks, setBookmarks] = useState<BookmarkedGuideRecord[]>(() =>
    readJson<BookmarkedGuideRecord[]>(GUEST_BOOKMARKS_KEY, [])
  );
  const [recentViews, setRecentViews] = useState<RecentViewedItem[]>(() =>
    readJson<RecentViewedItem[]>(RECENT_VIEWS_KEY, [])
  );

  useEffect(() => {
    testFirestoreConnection();
    const unsub = subscribeAuth((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      setProfile(
        readJson<UserProfileRecord>(GUEST_PROFILE_KEY, {
          uid: 'guest',
          displayName: 'Guest Repairer',
          email: '',
          city: 'Bengaluru, India',
          preferredCategories: ['Electronics', 'Home Appliances'],
        })
      );
      setRepairs(readJson<SavedRepairRecord[]>(GUEST_REPAIRS_KEY, []));
      setFavorites(readJson<FavoriteProfessionalRecord[]>(GUEST_FAVS_KEY, []));
      setBookmarks(readJson<BookmarkedGuideRecord[]>(GUEST_BOOKMARKS_KEY, []));
      return;
    }

    let unsubRepairs = () => {};
    let unsubFavs = () => {};
    let unsubBookmarks = () => {};

    ensureUserProfile(user)
      .then((prof) => {
        setProfile(prof);
      })
      .catch((err) => {
        setSyncError(err instanceof Error ? err.message : 'Could not load profile.');
      });

    unsubRepairs = subscribeRepairs(
      user.uid,
      (rows) => setRepairs(rows),
      (err) => setSyncError(err.message)
    );
    unsubFavs = subscribeFavorites(
      user.uid,
      (rows) => setFavorites(rows),
      (err) => setSyncError(err.message)
    );
    unsubBookmarks = subscribeBookmarks(
      user.uid,
      (rows) => setBookmarks(rows),
      (err) => setSyncError(err.message)
    );

    return () => {
      unsubRepairs();
      unsubFavs();
      unsubBookmarks();
    };
  }, [user, authReady]);

  const handleSignIn = useCallback(async () => {
    setAuthLoading(true);
    setSyncError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signOutUser();
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const recordRecentView = useCallback((item: Omit<RecentViewedItem, 'viewedAtMs'>) => {
    setRecentViews((prev) => {
      const next = [
        { ...item, viewedAtMs: Date.now() },
        ...prev.filter((r) => !(r.id === item.id && r.type === item.type)),
      ].slice(0, 6);
      localStorage.setItem(RECENT_VIEWS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const saveDiagnosis = useCallback(
    async (diag: DiagnosisResult, notes = ''): Promise<string> => {
      const id = sanitizeId(`rep_${Date.now()}_${diag.itemName.slice(0, 20)}`);
      const summary =
        diag.possibleProblems[0] ||
        diag.likelyCauses[0] ||
        `Diagnosis for ${diag.itemName}`;

      const record: SavedRepairRecord = {
        id,
        userId: user?.uid || 'guest',
        category: diag.category,
        itemName: diag.itemName,
        problemDescription: diag.problemDescription,
        status: 'diagnosed',
        difficulty: diag.difficulty,
        estimatedTime: diag.estimatedTime,
        costMinInr: Number(diag.costEstimate?.totalMinInr || 0),
        costMaxInr: Number(diag.costEstimate?.totalMaxInr || 0),
        diySuitable: diag.diySuitable,
        diagnosisSummary: summary,
        diagnosisData: {
          possibleProblems: diag.possibleProblems,
          likelyCauses: diag.likelyCauses,
          steps: diag.steps,
          tools: diag.tools,
          materials: diag.materials,
          safetyWarnings: diag.safetyPrecautions,
          whenToContactPro: diag.whenToContactPro,
          replacementCostInr: Number(diag.costEstimate?.replacementMinInr || 0),
          repairVsReplaceSummary: diag.costEstimate?.repairVsReplaceReason || '',
        },
        notes,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };

      if (user) {
        await saveRepairToFirestore(user.uid, record);
      } else {
        setRepairs((prev) => {
          const next = [record, ...prev];
          localStorage.setItem(GUEST_REPAIRS_KEY, JSON.stringify(next));
          return next;
        });
      }
      return id;
    },
    [user]
  );

  const updateRepairStatus = useCallback(
    async (repairId: string, status: RepairStatus, notes?: string) => {
      if (user) {
        await updateRepairStatusInFirestore(user.uid, repairId, status, notes);
      } else {
        setRepairs((prev) => {
          const next = prev.map((r) =>
            r.id === repairId
              ? { ...r, status, notes: notes !== undefined ? notes : r.notes, updatedAtMs: Date.now() }
              : r
          );
          localStorage.setItem(GUEST_REPAIRS_KEY, JSON.stringify(next));
          return next;
        });
      }
    },
    [user]
  );

  const deleteRepair = useCallback(
    async (repairId: string) => {
      if (user) {
        await deleteRepairFromFirestore(user.uid, repairId);
      } else {
        setRepairs((prev) => {
          const next = prev.filter((r) => r.id !== repairId);
          localStorage.setItem(GUEST_REPAIRS_KEY, JSON.stringify(next));
          return next;
        });
      }
    },
    [user]
  );

  const toggleFavoriteProfessional = useCallback(
    async (shop: NearbyProfessional) => {
      const safeId = sanitizeId(shop.placeId);
      const existing = favorites.find((f) => f.id === safeId || f.placeId === shop.placeId);
      if (existing) {
        if (user) {
          await deleteFavoriteFromFirestore(user.uid, existing.id);
        } else {
          setFavorites((prev) => {
            const next = prev.filter((f) => f.id !== existing.id);
            localStorage.setItem(GUEST_FAVS_KEY, JSON.stringify(next));
            return next;
          });
        }
        return false;
      }

      const favRecord: FavoriteProfessionalRecord = {
        id: safeId,
        userId: user?.uid || 'guest',
        placeId: shop.placeId,
        name: shop.name,
        category: shop.serviceCategory,
        address: shop.address,
        phone: shop.phone || '',
        rating: shop.rating ?? 0,
        googleMapsUri: shop.googleMapsUri,
        websiteUri: shop.websiteUri || '',
        lat: shop.lat,
        lng: shop.lng,
        createdAtMs: Date.now(),
      };

      if (user) {
        await saveFavoriteToFirestore(user.uid, favRecord);
      } else {
        setFavorites((prev) => {
          const next = [favRecord, ...prev];
          localStorage.setItem(GUEST_FAVS_KEY, JSON.stringify(next));
          return next;
        });
      }
      return true;
    },
    [favorites, user]
  );

  const removeFavoriteById = useCallback(
    async (favoriteId: string) => {
      if (user) {
        await deleteFavoriteFromFirestore(user.uid, favoriteId);
      } else {
        setFavorites((prev) => {
          const next = prev.filter((f) => f.id !== favoriteId);
          localStorage.setItem(GUEST_FAVS_KEY, JSON.stringify(next));
          return next;
        });
      }
    },
    [user]
  );

  const toggleBookmarkGuide = useCallback(
    async (guide: CuratedGuide) => {
      const safeId = sanitizeId(guide.id);
      const exists = bookmarks.some((b) => b.guideId === safeId || b.id === safeId);
      if (exists) {
        if (user) {
          await deleteBookmarkFromFirestore(user.uid, safeId);
        } else {
          setBookmarks((prev) => {
            const next = prev.filter((b) => b.guideId !== safeId && b.id !== safeId);
            localStorage.setItem(GUEST_BOOKMARKS_KEY, JSON.stringify(next));
            return next;
          });
        }
        return false;
      }

      const bm: BookmarkedGuideRecord = {
        id: safeId,
        userId: user?.uid || 'guest',
        guideId: safeId,
        title: guide.title,
        category: guide.categoryName,
        difficulty: guide.difficulty,
        estimatedTime: guide.estimatedTime,
        createdAtMs: Date.now(),
      };

      if (user) {
        await saveBookmarkToFirestore(user.uid, bm);
      } else {
        setBookmarks((prev) => {
          const next = [bm, ...prev];
          localStorage.setItem(GUEST_BOOKMARKS_KEY, JSON.stringify(next));
          return next;
        });
      }
      return true;
    },
    [bookmarks, user]
  );

  const updateProfile = useCallback(
    async (updates: { displayName: string; city: string; preferredCategories: string[] }) => {
      if (user) {
        await updateUserProfileInFirestore(user.uid, updates);
        setProfile((prev) => ({ ...prev, ...updates }));
      } else {
        setProfile((prev) => {
          const next = { ...prev, ...updates };
          localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(next));
          return next;
        });
      }
    },
    [user]
  );

  const deleteAllSavedData = useCallback(async () => {
    if (user) {
      await deleteAllUserDataInFirestore(user.uid);
      const fresh = await ensureUserProfile(user, 'Bengaluru, India');
      setProfile(fresh);
    }
    localStorage.removeItem(GUEST_REPAIRS_KEY);
    localStorage.removeItem(GUEST_FAVS_KEY);
    localStorage.removeItem(GUEST_BOOKMARKS_KEY);
    localStorage.removeItem(GUEST_PROFILE_KEY);
    localStorage.removeItem(RECENT_VIEWS_KEY);
    setRepairs([]);
    setFavorites([]);
    setBookmarks([]);
    setRecentViews([]);
  }, [user]);

  return {
    user,
    authReady,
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
  };
}
