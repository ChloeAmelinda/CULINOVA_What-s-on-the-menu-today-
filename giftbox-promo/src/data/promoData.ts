export interface PromoProduct {
  id: string;
  name: string;
  category: 'FOOD' | 'DRINK';
  shortDesc: string;
  priceLabel: string;
  badge: string;
  image: string;
  accentBg: string;
  aspect?: 'tall' | 'wide' | 'square';
}

export const HERO_TRIO: PromoProduct[] = [
  {
    id: 'pho-bo',
    name: 'Phở bò tái',
    category: 'FOOD',
    shortDesc: 'Nước dùng trong ngọt thanh, thịt bò tái mềm cùng rau thơm tươi ngon.',
    priceLabel: '42.000 ₫',
    badge: 'Món quốc dân',
    image: '/assets/02-vietnamese-pho.jpg',
    accentBg: '#F8B8D0',
    aspect: 'wide',
  },
  {
    id: 'matcha-latte',
    name: 'Matcha Latte sữa tươi',
    category: 'DRINK',
    shortDesc: 'Matcha Nhật xanh mướt hòa quyện sữa tươi béo dịu cùng đá viên mát lạnh.',
    priceLabel: '26.000 ₫',
    badge: 'Best Seller',
    image: '/assets/03-matcha-latte.jpg',
    accentBg: '#D9F99D',
    aspect: 'tall',
  },
  {
    id: 'orange-tea',
    name: 'Trà cam đào thanh mát',
    category: 'DRINK',
    shortDesc: 'Trà hổ phách ủ lạnh cùng lát cam tươi mọng nước và lá bạc hà sảng khoái.',
    priceLabel: '22.000 ₫',
    badge: 'Giải nhiệt',
    image: '/assets/04-orange-iced-tea.jpg',
    accentBg: '#FED7AA',
    aspect: 'tall',
  },
];

export const FEATURED_PRODUCTS: PromoProduct[] = [
  ...HERO_TRIO,
  {
    id: 'bun-cha',
    name: 'Bún chả Hà Nội',
    category: 'FOOD',
    shortDesc: 'Thịt nướng than hoa thơm lừng, bún tươi và nước chấm chua ngọt hài hòa.',
    priceLabel: '38.000 ₫',
    badge: 'Đậm vị Việt',
    image: '/assets/dishes/bun-cha.jpg',
    accentBg: '#F8B8D0',
    aspect: 'square',
  },
  {
    id: 'com-tam',
    name: 'Cơm tấm sườn trứng',
    category: 'FOOD',
    shortDesc: 'Sườn cốt lết nướng mật ong, trứng ốp la béo ngậy kèm đồ chua giòn.',
    priceLabel: '36.000 ₫',
    badge: 'No trọn bữa',
    image: '/assets/dishes/com-tam.jpg',
    accentBg: '#FDE68A',
    aspect: 'wide',
  },
  {
    id: 'banh-mi',
    name: 'Bánh mì ốp la pate',
    category: 'FOOD',
    shortDesc: 'Vỏ giòn rụm, pate béo thơm, trứng lòng đào và rau ngò tươi chuẩn vị.',
    priceLabel: '18.000 ₫',
    badge: 'Chỉ từ 18k',
    image: '/assets/dishes/banh-mi.jpg',
    accentBg: '#FFE0C2',
    aspect: 'square',
  },
  {
    id: 'ramen',
    name: 'Mì Ramen thịt xá xíu',
    category: 'FOOD',
    shortDesc: 'Sợi mì dai mềm, thịt xá xíu áp chảo và trứng lòng đào chuẩn vị Nhật.',
    priceLabel: '48.000 ₫',
    badge: 'Hương vị Á',
    image: '/assets/dishes/ramen.jpg',
    accentBg: '#FBCFE8',
    aspect: 'square',
  },
  {
    id: 'ca-phe-sua-da',
    name: 'Cà phê sữa đá Sài Gòn',
    category: 'DRINK',
    shortDesc: 'Cà phê phin đậm đà hòa cùng sữa đặc sánh mịn, tỉnh táo cả ngày dài.',
    priceLabel: '18.000 ₫',
    badge: 'Tỉnh táo',
    image: '/assets/dishes/ca-phe-sua-da.jpg',
    accentBg: '#FDE68A',
    aspect: 'tall',
  },
  {
    id: 'tra-sua',
    name: 'Trà sữa trân châu đường đen',
    category: 'DRINK',
    shortDesc: 'Hồng trà sữa thơm béo cùng trân châu đường đen dẻo mềm nấu mới.',
    priceLabel: '24.000 ₫',
    badge: 'Được yêu thích',
    image: '/assets/dishes/tra-sua-tran-chau.jpg',
    accentBg: '#E9D5FF',
    aspect: 'square',
  },
];

export const PROMO_OFFERS = [
  {
    id: 'offer-budget',
    badge: 'Giá dễ yêu',
    title: 'Món ngon chỉ từ 18.000 ₫',
    priceHighlight: '18.000 ₫ – 48.000 ₫',
    description: 'Thực đơn tự nấu & ăn ngoài minh bạch chi phí từng nguyên liệu, vừa vặn mọi ngân sách sinh viên và dân văn phòng.',
    tone: 'pink' as const,
  },
  {
    id: 'offer-trio',
    badge: 'Bộ ba chủ lực',
    title: 'Phở bò • Matcha • Trà cam',
    priceHighlight: 'Từ 22.000 ₫',
    description: 'Ba lựa chọn nổi bật nhất trong Hộp Quà Culinova — kết hợp tinh hoa ẩm thực Việt cùng thức uống mát lành hiện đại.',
    tone: 'green' as const,
  },
  {
    id: 'offer-safe',
    badge: 'An toàn 100%',
    title: 'Minh bạch nguyên liệu & dị ứng',
    priceHighlight: '40+ Món Việt–Á–Âu',
    description: 'Mỗi món ăn và đồ uống đều đi kèm danh sách nguyên liệu rõ ràng và cảnh báo sức khỏe trực quan để bạn yên tâm thưởng thức.',
    tone: 'cream' as const,
  },
];

