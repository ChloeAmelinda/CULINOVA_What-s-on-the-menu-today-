import axios from 'axios';
import type { CurrencyCode, CuisineType, DishMode, ItemType } from '../types/culinova';
import axiosClient, {
  API_BASE_URL,
  AUTH_EXPIRED_EVENT,
  GOOGLE_CLIENT_ID_ENV,
  SESSION_REFRESHED_EVENT,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  getHomeRouteForRole,
  tokenStore,
} from './axiosClient';

export {
  API_BASE_URL,
  AUTH_EXPIRED_EVENT,
  GOOGLE_CLIENT_ID_ENV,
  SESSION_REFRESHED_EVENT,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  getHomeRouteForRole,
  tokenStore,
};

export interface UserDto {
  id: number;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  authProvider?: 'LOCAL' | 'GOOGLE' | 'BOTH';
  role: 'USER' | 'ADMIN';
  preferredCurrency: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: UserDto;
  linked?: boolean;
}

export interface OtpSentResponse {
  email: string;
  message: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  remainingToday: number;
  dailyLimit: number;
  devOtp?: string | null;
}

export interface ApiError {
  status: number;
  message: string;
  code?: string;
  retryAfterSeconds?: number;
  remainingToday?: number;
  dailyLimit?: number;
}

export interface RateItem {
  currencyCode: CurrencyCode;
  rateToVnd: number;
  updatedAt: string;
}

export interface RatesResponse {
  baseCurrency: string;
  pppDisclaimer: string;
  rates: RateItem[];
}

export interface HealthTagDto {
  id: number;
  name: string;
  type: 'ALLERGY' | 'CONDITION';
  warningMessage: string;
}

export interface HealthTagsCatalogResponse {
  medicalDisclaimer: string;
  allergies: HealthTagDto[];
  conditions: HealthTagDto[];
}

export interface UserHealthProfileResponse {
  allergyTagIds: number[];
  conditionTagIds: number[];
  medicalDisclaimer: string;
}

export interface HealthWarningDto {
  tagId: number;
  tagName: string;
  type: 'ALLERGY' | 'CONDITION';
  warningMessage: string;
  matchedIngredients: string[];
}

export interface DishCardDto {
  id: number;
  name: string;
  imageUrl?: string | null;
  itemType: ItemType;
  cuisineType: CuisineType;
  mode: DishMode;
  estimatedCookPriceVnd: number | null;
  eatOutMinPriceVnd: number | null;
  eatOutMaxPriceVnd: number | null;
  prepTimeMins: number | null;
  representative: boolean;
  authorId?: number | null;
  authorName: string;
  avgRating?: number;
  reviewCount?: number;
  healthStatus: 'SAFE' | 'WARN' | 'DANGER';
  allergenWarnings: HealthWarningDto[];
  conditionWarnings: HealthWarningDto[];
}

export interface DishReviewItemDto {
  id: number;
  dishId: number;
  userId: number;
  userName: string;
  userAvatarUrl?: string | null;
  isAuthor: boolean;
  parentId: number | null;
  rating: number | null;
  comment: string;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  replies: DishReviewItemDto[];
}

export interface DishReviewPageResponse {
  dishId: number;
  avgRating: number;
  reviewCount: number;
  ratingDistribution: Record<string, number>;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  reviews: DishReviewItemDto[];
}

export interface SiteReviewItemDto {
  id: number;
  userId: number;
  userName: string;
  userAvatarUrl?: string | null;
  rating: number;
  tags: string[];
  comment: string | null;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SiteReviewsResponse {
  avgRating: number;
  totalReviews: number;
  featuredReviews: SiteReviewItemDto[];
}

export interface BlockedMatchDto {
  dish: DishCardDto;
  alternatives: DishCardDto[];
}

export interface DishListResponse {
  dishes: DishCardDto[];
  blockedMatches: BlockedMatchDto[];
  appliedAllergyTagIds: number[];
  appliedConditionTagIds: number[];
  total: number;
}

export interface DishIngredientDto {
  id: number;
  ingredientId: number;
  name: string;
  category: string | null;
  quantity: number;
  unit: string;
  estimatedPriceVnd: number;
}

export interface DishDetailResponse {
  dish: DishCardDto;
  allergyBlocked: boolean;
  instructions: string[];
  ingredients: DishIngredientDto[];
  alternatives: DishCardDto[];
  medicalDisclaimer: string;
}

export interface PivotToCookDto {
  available: boolean;
  cookPriceVnd: number;
  savingsVnd: number;
  fitsBudget: boolean;
  message: string;
}

export interface WheelCandidatesResponse {
  itemType: ItemType;
  wheelItems: DishCardDto[];
  totalAvailableRepresentatives: number;
}

export interface RandomSpinResponse {
  itemType: ItemType;
  mode: 'COOK' | 'EAT_OUT';
  wheelItems: DishCardDto[];
  winnerIndex: number;
  winner: DishCardDto;
  budgetVnd: number | null;
  actualPriceVnd: number;
  overBudget: boolean;
  overAmountVnd: number;
  pivotToCook: PivotToCookDto | null;
  alternatives: DishCardDto[];
}

export interface ShoppingListResponse {
  dishId: number;
  dishName: string;
  itemType: ItemType;
  totalItemsToBuy: number;
  totalCostVnd: number;
  savedCostVnd: number;
  toBuyItems: DishIngredientDto[];
  ownedItems: DishIngredientDto[];
  instructions: string[];
  copyText: string;
}

export interface IngredientCatalogItem {
  id: number;
  name: string;
  category: string | null;
  defaultUnit: string | null;
  referencePriceVnd: number;
  allergyTags: string[];
  conditionTags: string[];
}

export interface DuplicateMatchDto {
  id: number;
  name: string;
  itemType: ItemType;
  status: string;
  authorName: string;
}

export interface DuplicateCheckResponse {
  query: string;
  hasDuplicate: boolean;
  matches: DuplicateMatchDto[];
}

export interface CreateDishPayload {
  name: string;
  itemType: ItemType;
  cuisineType: CuisineType;
  mode: DishMode;
  imageUrl?: string | null;
  eatOutMinPriceVnd?: number | null;
  eatOutMaxPriceVnd?: number | null;
  prepTimeMins: number;
  instructions: string[];
  ingredients: {
    ingredientId: number;
    quantity: number;
    unit: string;
    estimatedPriceVnd: number;
  }[];
  allergenConfirmed: boolean;
}

export interface MyDishDto {
  id: number;
  name: string;
  imageUrl?: string | null;
  itemType: ItemType;
  cuisineType: CuisineType;
  mode: DishMode;
  estimatedCookPriceVnd: number | null;
  eatOutMinPriceVnd: number | null;
  eatOutMaxPriceVnd: number | null;
  prepTimeMins: number | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectReason: string | null;
  createdAt: string;
  detectedAllergens: string[];
}

export interface AdminDishDto {
  id: number;
  name: string;
  imageUrl?: string | null;
  itemType: ItemType;
  cuisineType: CuisineType;
  mode: DishMode;
  estimatedCookPriceVnd: number | null;
  eatOutMinPriceVnd: number | null;
  eatOutMaxPriceVnd: number | null;
  prepTimeMins: number | null;
  representative: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectReason: string | null;
  authorId: number;
  authorName: string;
  authorEmail: string;
  authorActive: boolean;
  createdAt: string;
  detectedAllergens: string[];
  detectedConditions: string[];
}

export interface AdminDishPageDto {
  items: AdminDishDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface AdminDishIngredientDetailDto {
  ingredientId: number;
  name: string;
  quantity: number;
  unit: string;
  estimatedPriceVnd: number;
  healthTagIds: number[];
}

export interface AdminDishDetailDto {
  summary: AdminDishDto;
  instructions: string[];
  ingredients: AdminDishIngredientDetailDto[];
}

export interface AdminDishUpsertPayload {
  name: string;
  imageUrl?: string | null;
  itemType: ItemType;
  cuisineType: CuisineType;
  mode: DishMode;
  estimatedCookPriceVnd?: number | null;
  eatOutMinPriceVnd?: number | null;
  eatOutMaxPriceVnd?: number | null;
  prepTimeMins?: number | null;
  instructions?: string[];
  isRepresentative?: boolean;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  ingredients?: {
    ingredientId: number;
    quantity: number;
    unit: string;
    estimatedPriceVnd?: number | null;
    healthTagIds?: number[];
  }[];
}

export interface DailyVisitPointDto {
  visitDate: string;
  totalViews: number;
  uniqueVisitors: number;
}

export interface AdminDashboardStatsDto {
  todayViews: number;
  todayUniqueVisitors: number;
  last7DaysViews: number;
  last7DaysUniqueVisitors: number;
  totalViews: number;
  totalUniqueVisitors: number;
  dailySeries: DailyVisitPointDto[];
  totalUsers: number;
  totalApprovedFoods: number;
  totalApprovedDrinks: number;
  totalApprovedDishes: number;
  pendingDishesCount: number;
  openReportsCount: number;
}

export interface AdminUserDto {
  id: number;
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  authProvider: string;
  preferredCurrency: string;
  active: boolean;
  createdAt: string;
  dishesCount: number;
}

export interface AdminIngredientDto {
  id: number;
  name: string;
  category: string | null;
  defaultUnit: string;
  referencePriceVnd: number;
  healthTagIds: number[];
  allergyTags: string[];
  conditionTags: string[];
}

export type ReportReason = 'WRONG_PRICE' | 'BAD_IMAGE' | 'WRONG_ALLERGEN' | 'SPAM';

export interface ReportDto {
  id: number;
  dishId: number;
  dishName: string;
  dishStatus: string;
  dishAuthorId: number;
  dishAuthorName: string;
  dishAuthorActive: boolean;
  reporterName: string;
  reporterEmail: string;
  reason: ReportReason;
  description: string | null;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  handledByName: string | null;
  createdAt: string;
}

export interface SubstitutionTip {
  original: string;
  substitute: string;
  reason: string;
}

export interface AiChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiAssistResponse {
  provider: string;
  intent?: string;
  reply: string;
  detectedBudgetVnd: number | null;
  detectedItemType: string;
  detectedIngredients: string[];
  recommendedDishes: DishCardDto[];
  substitutions: SubstitutionTip[];
}

export const apiClient = axiosClient;

export function toApiError(e: unknown): ApiError {
  if (axios.isAxiosError(e)) {
    const d = e.response?.data as Partial<ApiError> | undefined;
    return {
      status: e.response?.status ?? 0,
      message: d?.message ?? (e.response ? 'Đã có lỗi xảy ra.' : 'Không kết nối được máy chủ.'),
      code: d?.code,
      retryAfterSeconds: d?.retryAfterSeconds,
      remainingToday: d?.remainingToday,
      dailyLimit: d?.dailyLimit,
    };
  }
  return { status: 0, message: 'Đã có lỗi xảy ra.' };
}

export const authApi = {
  register: (b: { fullName: string; email: string; password: string }) =>
    apiClient.post<OtpSentResponse>('/auth/register', b).then((r) => r.data),
  verifyOtp: (b: { email: string; otp: string }) =>
    apiClient.post<AuthResponse>('/auth/verify-otp', b).then((r) => r.data),
  resendOtp: (b: { email: string }) =>
    apiClient.post<OtpSentResponse>('/auth/resend-otp', b).then((r) => r.data),
  login: (b: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', b).then((r) => r.data),
  refresh: (refreshToken: string) =>
    apiClient.post<AuthResponse>('/auth/refresh', { refreshToken }).then((r) => r.data),
  me: () => apiClient.get<UserDto>('/auth/me').then((r) => r.data),
  googleConfig: () =>
    apiClient.get<{ enabled: boolean; clientId: string }>('/auth/google/config').then((r) => r.data),
  google: (idToken: string) =>
    apiClient.post<AuthResponse>('/auth/google', { idToken }).then((r) => r.data),
};

export const currencyApi = {
  getRates: () => apiClient.get<RatesResponse>('/currencies/rates').then((r) => r.data),
};

export const healthApi = {
  getCatalog: () => apiClient.get<HealthTagsCatalogResponse>('/health-tags').then((r) => r.data),
  getMyProfile: () => apiClient.get<UserHealthProfileResponse>('/users/me/health-profile').then((r) => r.data),
  updateMyProfile: (b: { allergyTagIds: number[]; conditionTagIds: number[] }) =>
    apiClient.put<UserHealthProfileResponse>('/users/me/health-profile', b).then((r) => r.data),
};

function buildHealthParams(allergyTagIds?: number[], conditionTagIds?: number[]) {
  const params = new URLSearchParams();
  if (allergyTagIds) {
    allergyTagIds.forEach((id) => params.append('allergyTagIds', String(id)));
  }
  if (conditionTagIds) {
    conditionTagIds.forEach((id) => params.append('conditionTagIds', String(id)));
  }
  return params;
}

export const dishApi = {
  list: (q: {
    itemType?: string;
    cuisineType?: string;
    mode?: string;
    maxBudgetVnd?: number;
    search?: string;
    allergyTagIds?: number[];
    conditionTagIds?: number[];
  }) => {
    const params = buildHealthParams(q.allergyTagIds, q.conditionTagIds);
    if (q.itemType) params.set('itemType', q.itemType);
    if (q.cuisineType) params.set('cuisineType', q.cuisineType);
    if (q.mode) params.set('mode', q.mode);
    if (q.maxBudgetVnd !== undefined && q.maxBudgetVnd > 0) params.set('maxBudgetVnd', String(q.maxBudgetVnd));
    if (q.search?.trim()) params.set('search', q.search.trim());
    return apiClient.get<DishListResponse>(`/dishes?${params.toString()}`).then((r) => r.data);
  },
  detail: (id: number | string, allergyTagIds?: number[], conditionTagIds?: number[]) => {
    const params = buildHealthParams(allergyTagIds, conditionTagIds);
    const qs = params.toString();
    return apiClient.get<DishDetailResponse>(`/dishes/${id}${qs ? `?${qs}` : ''}`).then((r) => r.data);
  },
  randomCandidates: (itemType: ItemType, allergyTagIds?: number[], conditionTagIds?: number[]) => {
    const params = buildHealthParams(allergyTagIds, conditionTagIds);
    params.set('itemType', itemType);
    return apiClient.get<WheelCandidatesResponse>(`/dishes/random/candidates?${params.toString()}`).then((r) => r.data);
  },
  spinRandom: (body: {
    itemType: ItemType;
    mode: 'COOK' | 'EAT_OUT';
    budgetVnd?: number | null;
    allergyTagIds?: number[];
    conditionTagIds?: number[];
    wheelDishIds?: number[];
  }) => apiClient.post<RandomSpinResponse>('/dishes/random', body).then((r) => r.data),
  shoppingList: (dishId: number | string, ownedIngredientIds: number[]) =>
    apiClient.post<ShoppingListResponse>(`/dishes/${dishId}/shopping-list`, { ownedIngredientIds }).then((r) => r.data),
  checkDuplicate: (name: string) =>
    apiClient.get<DuplicateCheckResponse>(`/dishes/check-duplicate?name=${encodeURIComponent(name)}`).then((r) => r.data),
  createDish: (payload: CreateDishPayload) =>
    apiClient.post<MyDishDto>('/dishes', payload).then((r) => r.data),
  myDishes: () => apiClient.get<MyDishDto[]>('/dishes/mine').then((r) => r.data),
};

export const ingredientApi = {
  listAll: () => apiClient.get<IngredientCatalogItem[]>('/ingredients').then((r) => r.data),
  create: (body: { name: string; category?: string; defaultUnit?: string; referencePriceVnd?: number }) =>
    apiClient.post<IngredientCatalogItem>('/ingredients', body).then((r) => r.data),
};

export const uploadApi = {
  dishImage: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient
      .post<{ imageUrl: string; filename: string; sizeBytes: number }>('/uploads/dish-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  avatar: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient
      .post<{ imageUrl: string; filename: string; sizeBytes: number }>('/uploads/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};

export const reportApi = {
  submit: (b: { dishId: number; reason: ReportReason; description?: string }) =>
    apiClient.post<ReportDto>('/reports', b).then((r) => r.data),
};

export const reviewApi = {
  getDishReviews: (dishId: number | string, page = 0, size = 10) =>
    apiClient
      .get<DishReviewPageResponse>(`/dishes/${dishId}/reviews`, { params: { page, size } })
      .then((r) => r.data),
  createDishReview: (
    dishId: number | string,
    body: { parentId?: number | null; rating?: number | null; comment: string },
  ) => apiClient.post<DishReviewItemDto>(`/dishes/${dishId}/reviews`, body).then((r) => r.data),
  updateDishReview: (
    dishId: number | string,
    reviewId: number,
    body: { rating?: number | null; comment: string },
  ) => apiClient.put<DishReviewItemDto>(`/dishes/${dishId}/reviews/${reviewId}`, body).then((r) => r.data),
  deleteDishReview: (dishId: number | string, reviewId: number) =>
    apiClient.delete<{ deleted: boolean; id: number; dishId: number }>(`/dishes/${dishId}/reviews/${reviewId}`).then((r) => r.data),
  getSiteReviews: () => apiClient.get<SiteReviewsResponse>('/site-reviews').then((r) => r.data),
  upsertSiteReview: (body: { rating: number; tags?: string[]; comment?: string }) =>
    apiClient.post<SiteReviewItemDto>('/site-reviews', body).then((r) => r.data),
};

export const adminApi = {
  getDashboardStats: () => apiClient.get<AdminDashboardStatsDto>('/admin/dashboard/stats').then((r) => r.data),
  listHealthTags: () =>
    apiClient.get<{ allergies: HealthTagDto[]; conditions: HealthTagDto[] }>('/admin/health-tags').then((r) => r.data),
  listDishes: (params: { page?: number; size?: number; status?: string; itemType?: string; search?: string }) =>
    apiClient.get<AdminDishPageDto>('/admin/dishes', { params }).then((r) => r.data),
  getDishDetail: (id: number) => apiClient.get<AdminDishDetailDto>(`/admin/dishes/${id}`).then((r) => r.data),
  createDish: (b: AdminDishUpsertPayload) => apiClient.post<AdminDishDto>('/admin/dishes', b).then((r) => r.data),
  updateDish: (id: number, b: AdminDishUpsertPayload) =>
    apiClient.put<AdminDishDto>(`/admin/dishes/${id}`, b).then((r) => r.data),
  deleteDish: (id: number) => apiClient.delete(`/admin/dishes/${id}`).then((r) => r.data),
  moderateDish: (id: number, b: { status: 'APPROVED' | 'REJECTED'; rejectReason?: string; isRepresentative?: boolean }) =>
    apiClient.patch<AdminDishDto>(`/admin/dishes/${id}/moderate`, b).then((r) => r.data),
  listIngredients: () => apiClient.get<AdminIngredientDto[]>('/admin/ingredients').then((r) => r.data),
  createIngredient: (b: {
    name: string;
    category?: string;
    defaultUnit: string;
    referencePriceVnd: number;
    healthTagIds?: number[];
  }) => apiClient.post<AdminIngredientDto>('/admin/ingredients', b).then((r) => r.data),
  updateIngredient: (
    id: number,
    b: {
      name: string;
      category?: string;
      defaultUnit: string;
      referencePriceVnd: number;
      healthTagIds?: number[];
    },
  ) => apiClient.put<AdminIngredientDto>(`/admin/ingredients/${id}`, b).then((r) => r.data),
  deleteIngredient: (id: number) => apiClient.delete(`/admin/ingredients/${id}`).then((r) => r.data),
  uploadDishImage: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient
      .post<{ imageUrl: string; filename: string; sizeBytes: number }>('/admin/uploads/dish-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  listReports: (status: string) =>
    apiClient.get<ReportDto[]>(`/admin/reports?status=${encodeURIComponent(status)}`).then((r) => r.data),
  handleReport: (
    id: number,
    b: { status: 'RESOLVED' | 'DISMISSED'; hideDish: boolean; lockAuthor: boolean; hideReason?: string },
  ) => apiClient.patch<ReportDto>(`/admin/reports/${id}`, b).then((r) => r.data),
  listUsers: (params?: { search?: string; active?: boolean }) =>
    apiClient.get<AdminUserDto[]>('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id: number, active: boolean) =>
    apiClient.patch<AdminUserDto>(`/admin/users/${id}/status`, { active }).then((r) => r.data),
};

export const aiApi = {
  assist: (b: {
    prompt: string;
    itemType?: string;
    allergyTagIds?: number[];
    conditionTagIds?: number[];
    history?: AiChatHistoryItem[];
  }) => apiClient.post<AiAssistResponse>('/ai/assist', b).then((r) => r.data),
};

export const userApi = {
  updateProfile: (b: {
    fullName: string;
    avatarUrl?: string | null;
    removeAvatar?: boolean;
    preferredCurrency?: string;
  }) => apiClient.put<UserDto>('/users/me/profile', b).then((r) => r.data),
};

export const checkBackendHealth = async () => {
  const { data } = await apiClient.get<{ status: string; service: string; timestamp: string }>('/health');
  return data;
};
