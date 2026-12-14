import type { CurrencyCode, DishMode, ItemType } from '../types/culinova';

/** Dữ liệu MẪU để dựng giao diện — sẽ thay bằng API GET /api/v1/dishes khi backend có module Dish. */
export type HealthLight = 'SAFE' | 'WARN' | 'DANGER';

export interface SampleDish {
  id: number;
  name: string;
  emoji: string;
  itemType: ItemType;
  mode: DishMode;
  priceVnd: number;
  prepMins: number;
  author: string;
  tag: 'An toàn' | 'Tiết kiệm' | 'Hot';
  health: HealthLight;
  healthNote: string;
  hover: string; // lớp Tailwind nền pastel khi hover
}

export const SAMPLE_DISHES: SampleDish[] = [
  { id: 1, name: 'Phở bò tái', emoji: '🍜', itemType: 'FOOD', mode: 'BOTH', priceVnd: 45000, prepMins: 40, author: 'Culinova', tag: 'Hot', health: 'SAFE', healthNote: 'An toàn với hồ sơ của bạn', hover: 'group-hover:bg-pop-apricot' },
  { id: 2, name: 'Bún chả Hà Nội', emoji: '🥗', itemType: 'FOOD', mode: 'BOTH', priceVnd: 40000, prepMins: 35, author: 'Culinova', tag: 'Tiết kiệm', health: 'WARN', healthNote: 'Lưu ý Gout: thịt nướng', hover: 'group-hover:bg-pop-mint' },
  { id: 3, name: 'Cơm trứng cuộn', emoji: '🍳', itemType: 'FOOD', mode: 'COOK', priceVnd: 25000, prepMins: 20, author: 'Minh Anh', tag: 'Tiết kiệm', health: 'DANGER', healthNote: 'Chứa trứng — dị ứng', hover: 'group-hover:bg-pop-butter' },
  { id: 4, name: 'Mì Ý sốt bò bằm', emoji: '🍝', itemType: 'FOOD', mode: 'COOK', priceVnd: 65000, prepMins: 30, author: 'Hoàng Nam', tag: 'An toàn', health: 'SAFE', healthNote: 'An toàn với hồ sơ của bạn', hover: 'group-hover:bg-pop-rose' },
  { id: 5, name: 'Trà đào cam sả', emoji: '🍑', itemType: 'DRINK', mode: 'BOTH', priceVnd: 35000, prepMins: 10, author: 'Culinova', tag: 'Hot', health: 'WARN', healthNote: 'Lưu ý Dạ dày: vị chua', hover: 'group-hover:bg-pop-peach' },
  { id: 6, name: 'Matcha latte', emoji: '🍵', itemType: 'DRINK', mode: 'BOTH', priceVnd: 45000, prepMins: 8, author: 'Thu Hà', tag: 'An toàn', health: 'SAFE', healthNote: 'An toàn với hồ sơ của bạn', hover: 'group-hover:bg-pop-purple' },
  { id: 7, name: 'Bạc xỉu đá', emoji: '🥛', itemType: 'DRINK', mode: 'BOTH', priceVnd: 30000, prepMins: 5, author: 'Culinova', tag: 'Tiết kiệm', health: 'DANGER', healthNote: 'Chứa sữa — dị ứng Lactose', hover: 'group-hover:bg-pop-honey' },
  { id: 8, name: 'Salad ức gà', emoji: '🥬', itemType: 'FOOD', mode: 'COOK', priceVnd: 55000, prepMins: 15, author: 'Hoàng Nam', tag: 'An toàn', health: 'SAFE', healthNote: 'An toàn với hồ sơ của bạn', hover: 'group-hover:bg-pop-mint' },
];

const RATE_TO_VND: Record<CurrencyCode, number> = { VND: 1, USD: 25400, JPY: 165, KRW: 18.5 };
const LOCALE: Record<CurrencyCode, string> = { VND: 'vi-VN', USD: 'en-US', JPY: 'ja-JP', KRW: 'ko-KR' };

export function formatPrice(vnd: number, currency: CurrencyCode): string {
  const v = vnd / RATE_TO_VND[currency];
  return new Intl.NumberFormat(LOCALE[currency], {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'USD' ? 2 : 0,
  }).format(v);
}

