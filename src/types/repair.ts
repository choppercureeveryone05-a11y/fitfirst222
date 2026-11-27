export type DifficultyLevel = 'Easy' | 'Medium' | 'Difficult';

export type RepairStatus =
  | 'diagnosed'
  | 'in_progress'
  | 'waiting_parts'
  | 'completed'
  | 'replaced';

export type NavTab = 'home' | 'explore' | 'nearby' | 'repairs' | 'profile';

export interface CategoryItem {
  id: string;
  name: string;
  commonIssues: string[];
  typicalProQuery: string;
}

export interface RepairCategory {
  id: string;
  code: string;
  name: string;
  tagline: string;
  accentBg: string;
  accentText: string;
  items: CategoryItem[];
}

export interface RepairStep {
  stepNumber: number;
  title: string;
  instruction: string;
  isBeginnerFriendly: boolean;
  safetyNote?: string;
}

export interface ToolRequirement {
  name: string;
  purpose: string;
  quantity: string;
  optional?: boolean;
}

export interface MaterialRequirement {
  name: string;
  quantity: string;
  approximateCostInr: number;
}

export interface CostEstimate {
  partsMinInr: number;
  partsMaxInr: number;
  labourMinInr: number;
  labourMaxInr: number;
  totalMinInr: number;
  totalMaxInr: number;
  replacementMinInr: number;
  replacementMaxInr: number;
  currency: 'INR';
  uncertaintyNote: string;
  repairVsReplaceRecommendation: 'Repair Recommended' | 'Consider Replacing' | 'Inspect First';
  repairVsReplaceReason: string;
}

export interface ImageObservationResult {
  visibleObservations: string[];
  limitationsNote: string;
}

export interface DiagnosisResult {
  itemName: string;
  category: string;
  problemDescription: string;
  possibleProblems: string[];
  likelyCauses: string[];
  steps: RepairStep[];
  tools: ToolRequirement[];
  materials: MaterialRequirement[];
  safetyEquipment: string[];
  difficulty: DifficultyLevel;
  difficultyReason: string;
  estimatedTime: string;
  timeCaveat: string;
  costEstimate: CostEstimate;
  safetyPrecautions: string[];
  hazardLevel: 'low' | 'moderate' | 'high';
  diySuitable: boolean;
  whenToContactPro: string;
  recommendedProType: string;
  sustainabilityNote: string;
  imageObservations?: ImageObservationResult;
  createdAtIso: string;
}

export interface CuratedGuide {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  itemName: string;
  imageUrl: string;
  difficulty: DifficultyLevel;
  estimatedTime: string;
  timeCaveat: string;
  diySuitable: boolean;
  costRangeInr: string;
  overview: string;
  safetyWarnings: string[];
  tools: ToolRequirement[];
  materials: MaterialRequirement[];
  safetyEquipment: string[];
  steps: RepairStep[];
  whenToContactPro: string;
  recommendedProType: string;
  sustainabilityTip: string;
}

export interface RepairVsReplaceResult {
  verdict: 'Repair' | 'Replace' | 'Get Professional Inspection First';
  headline: string;
  financialSummary: string;
  lifespanAnalysis: string;
  warrantyAdvice: string;
  environmentalImpact: string;
  reasons: string[];
  caveat: string;
}

export interface NearbyProfessional {
  placeId: string;
  name: string;
  serviceCategory: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number | null;
  rating: number | null;
  userRatingCount: number | null;
  openNow: boolean | null;
  openingHoursText: string[];
  phone: string | null;
  googleMapsUri: string;
  directionsUri: string;
  websiteUri: string | null;
}

export interface SavedRepairRecord {
  id: string;
  userId: string;
  category: string;
  itemName: string;
  problemDescription: string;
  status: RepairStatus;
  difficulty: DifficultyLevel;
  estimatedTime: string;
  costMinInr: number;
  costMaxInr: number;
  diySuitable: boolean;
  diagnosisSummary: string;
  diagnosisData: {
    possibleProblems?: string[];
    likelyCauses?: string[];
    steps?: RepairStep[];
    tools?: ToolRequirement[];
    materials?: MaterialRequirement[];
    safetyWarnings?: string[];
    whenToContactPro?: string;
    replacementCostInr?: number;
    repairVsReplaceSummary?: string;
  };
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FavoriteProfessionalRecord {
  id: string;
  userId: string;
  placeId: string;
  name: string;
  category: string;
  address: string;
  phone: string;
  rating: number;
  googleMapsUri: string;
  websiteUri: string;
  lat: number;
  lng: number;
  createdAtMs: number;
}

export interface BookmarkedGuideRecord {
  id: string;
  userId: string;
  guideId: string;
  title: string;
  category: string;
  difficulty: DifficultyLevel;
  estimatedTime: string;
  createdAtMs: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  city: string;
  preferredCategories: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestampMs: number;
}
