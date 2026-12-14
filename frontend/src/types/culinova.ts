export type ItemType = 'FOOD' | 'DRINK';
export type CuisineType = 'VIET' | 'ASIA' | 'EUROPE' | 'OTHER';
export type DishMode = 'COOK' | 'EAT_OUT' | 'BOTH';
export type DishStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type CurrencyCode = 'VND' | 'USD' | 'JPY' | 'KRW';
export type TagType = 'ALLERGY' | 'CONDITION';
export type SeverityLevel = 'FORBIDDEN' | 'WARNING';

export interface HealthTag {
  id: number;
  name: string;
  type: TagType;
  warningMessage?: string;
}

export interface DishSummary {
  id: number;
  name: string;
  itemType: ItemType;
  cuisineType: CuisineType;
  mode: DishMode;
  estimatedCookPriceVnd?: number;
  eatOutMinPriceVnd?: number;
  eatOutMaxPriceVnd?: number;
  prepTimeMins?: number;
  imageUrl?: string;
  authorName: string;
  status: DishStatus;
}

