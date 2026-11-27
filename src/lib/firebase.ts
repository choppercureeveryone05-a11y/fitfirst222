import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BookmarkedGuideRecord,
  FavoriteProfessionalRecord,
  RepairStatus,
  SavedRepairRecord,
  UserProfileRecord,
} from '../types/repair';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function subscribeAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `item_${Date.now()}`;
}

export async function ensureUserProfile(user: User, defaultCity = 'Bengaluru, India'): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || user.uid),
        displayName: String(data.displayName || user.displayName || 'FixItFirst User'),
        email: String(data.email || user.email || ''),
        city: String(data.city || defaultCity),
        preferredCategories: Array.isArray(data.preferredCategories) ? data.preferredCategories.map(String) : [],
      };
    }
    const profilePayload = {
      uid: user.uid,
      displayName: (user.displayName || 'FixItFirst User').slice(0, 100),
      email: (user.email || '').slice(0, 200),
      city: defaultCity.slice(0, 120),
      preferredCategories: ['Electronics', 'Home Appliances'],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return {
      uid: profilePayload.uid,
      displayName: profilePayload.displayName,
      email: profilePayload.email,
      city: profilePayload.city,
      preferredCategories: profilePayload.preferredCategories,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileInFirestore(
  uid: string,
  updates: { displayName: string; city: string; preferredCategories: string[] }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim().slice(0, 100) || 'FixItFirst User',
      city: updates.city.trim().slice(0, 120),
      preferredCategories: updates.preferredCategories.slice(0, 10).map((c) => c.slice(0, 60)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveRepairToFirestore(
  uid: string,
  repair: Omit<SavedRepairRecord, 'userId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> {
  const safeId = sanitizeId(repair.id);
  const path = `users/${uid}/repairs/${safeId}`;
  try {
    await ensureUserProfile(auth.currentUser!);
    await setDoc(doc(db, 'users', uid, 'repairs', safeId), {
      id: safeId,
      userId: uid,
      category: repair.category.slice(0, 80),
      itemName: repair.itemName.slice(0, 140),
      problemDescription: repair.problemDescription.slice(0, 2000),
      status: repair.status,
      difficulty: repair.difficulty,
      estimatedTime: repair.estimatedTime.slice(0, 80),
      costMinInr: Math.max(0, Number(repair.costMinInr) || 0),
      costMaxInr: Math.max(Number(repair.costMinInr) || 0, Number(repair.costMaxInr) || 0),
      diySuitable: Boolean(repair.diySuitable),
      diagnosisSummary: repair.diagnosisSummary.slice(0, 2000),
      diagnosisData: {
        possibleProblems: (repair.diagnosisData.possibleProblems || []).slice(0, 10),
        likelyCauses: (repair.diagnosisData.likelyCauses || []).slice(0, 10),
        steps: (repair.diagnosisData.steps || []).slice(0, 25),
        tools: (repair.diagnosisData.tools || []).slice(0, 20),
        materials: (repair.diagnosisData.materials || []).slice(0, 20),
        safetyWarnings: (repair.diagnosisData.safetyWarnings || []).slice(0, 15),
        whenToContactPro: (repair.diagnosisData.whenToContactPro || '').slice(0, 1000),
        replacementCostInr: Math.max(0, Number(repair.diagnosisData.replacementCostInr) || 0),
        repairVsReplaceSummary: (repair.diagnosisData.repairVsReplaceSummary || '').slice(0, 1000),
      },
      notes: (repair.notes || '').slice(0, 1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRepairStatusInFirestore(
  uid: string,
  repairId: string,
  status: RepairStatus,
  notes?: string
): Promise<void> {
  const safeId = sanitizeId(repairId);
  const path = `users/${uid}/repairs/${safeId}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (notes !== undefined) {
      payload.notes = notes.slice(0, 1500);
    }
    await updateDoc(doc(db, 'users', uid, 'repairs', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRepairFromFirestore(uid: string, repairId: string): Promise<void> {
  const safeId = sanitizeId(repairId);
  const path = `users/${uid}/repairs/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'repairs', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeRepairs(
  uid: string,
  onData: (items: SavedRepairRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `users/${uid}/repairs`;
  const q = query(
    collection(db, 'users', uid, 'repairs'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: SavedRepairRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const createdAtMs = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
        const updatedAtMs = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now();
        return {
          id: String(data.id || d.id),
          userId: String(data.userId || uid),
          category: String(data.category || ''),
          itemName: String(data.itemName || ''),
          problemDescription: String(data.problemDescription || ''),
          status: (data.status || 'diagnosed') as RepairStatus,
          difficulty: data.difficulty || 'Medium',
          estimatedTime: String(data.estimatedTime || ''),
          costMinInr: Number(data.costMinInr || 0),
          costMaxInr: Number(data.costMaxInr || 0),
          diySuitable: Boolean(data.diySuitable),
          diagnosisSummary: String(data.diagnosisSummary || ''),
          diagnosisData: data.diagnosisData || {},
          notes: String(data.notes || ''),
          createdAtMs,
          updatedAtMs,
        };
      });
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveFavoriteToFirestore(
  uid: string,
  fav: Omit<FavoriteProfessionalRecord, 'id' | 'userId' | 'createdAtMs'>
): Promise<void> {
  const safeId = sanitizeId(fav.placeId);
  const path = `users/${uid}/favorites/${safeId}`;
  try {
    await ensureUserProfile(auth.currentUser!);
    await setDoc(doc(db, 'users', uid, 'favorites', safeId), {
      id: safeId,
      userId: uid,
      placeId: fav.placeId.slice(0, 200),
      name: fav.name.slice(0, 200),
      category: fav.category.slice(0, 100),
      address: fav.address.slice(0, 400),
      phone: fav.phone.slice(0, 60),
      rating: Math.min(5, Math.max(0, Number(fav.rating) || 0)),
      googleMapsUri: fav.googleMapsUri.slice(0, 500),
      websiteUri: fav.websiteUri.slice(0, 500),
      lat: Number(fav.lat) || 0,
      lng: Number(fav.lng) || 0,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFavoriteFromFirestore(uid: string, favoriteId: string): Promise<void> {
  const safeId = sanitizeId(favoriteId);
  const path = `users/${uid}/favorites/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeFavorites(
  uid: string,
  onData: (items: FavoriteProfessionalRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `users/${uid}/favorites`;
  const q = query(
    collection(db, 'users', uid, 'favorites'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: FavoriteProfessionalRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          userId: String(data.userId || uid),
          placeId: String(data.placeId || ''),
          name: String(data.name || ''),
          category: String(data.category || ''),
          address: String(data.address || ''),
          phone: String(data.phone || ''),
          rating: Number(data.rating || 0),
          googleMapsUri: String(data.googleMapsUri || ''),
          websiteUri: String(data.websiteUri || ''),
          lat: Number(data.lat || 0),
          lng: Number(data.lng || 0),
          createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
        };
      });
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveBookmarkToFirestore(
  uid: string,
  guide: Omit<BookmarkedGuideRecord, 'id' | 'userId' | 'createdAtMs'>
): Promise<void> {
  const safeId = sanitizeId(guide.guideId);
  const path = `users/${uid}/bookmarks/${safeId}`;
  try {
    await ensureUserProfile(auth.currentUser!);
    await setDoc(doc(db, 'users', uid, 'bookmarks', safeId), {
      id: safeId,
      userId: uid,
      guideId: safeId,
      title: guide.title.slice(0, 200),
      category: guide.category.slice(0, 80),
      difficulty: guide.difficulty,
      estimatedTime: guide.estimatedTime.slice(0, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBookmarkFromFirestore(uid: string, guideId: string): Promise<void> {
  const safeId = sanitizeId(guideId);
  const path = `users/${uid}/bookmarks/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeBookmarks(
  uid: string,
  onData: (items: BookmarkedGuideRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = `users/${uid}/bookmarks`;
  const q = query(
    collection(db, 'users', uid, 'bookmarks'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: BookmarkedGuideRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          userId: String(data.userId || uid),
          guideId: String(data.guideId || d.id),
          title: String(data.title || ''),
          category: String(data.category || ''),
          difficulty: data.difficulty || 'Easy',
          estimatedTime: String(data.estimatedTime || ''),
          createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
        };
      });
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteAllUserDataInFirestore(uid: string): Promise<void> {
  const subcollections = ['repairs', 'favorites', 'bookmarks'] as const;
  try {
    const batch = writeBatch(db);
    for (const sub of subcollections) {
      const snap = await getDocs(
        query(collection(db, 'users', uid, sub), where('userId', '==', uid))
      );
      snap.docs.forEach((d) => batch.delete(d.ref));
    }
    batch.delete(doc(db, 'users', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
