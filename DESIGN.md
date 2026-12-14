# CULINOVA — BẢNG MÀU & HỆ THỐNG THIẾT KẾ (OLIPOP STYLE)

Tài liệu bảng màu chính thức cho giao diện **Culinova (MVP — SRS v3.1)** theo phong cách **Retro-Modern Pop-Art** của `drinkolipop.com`, đã tối ưu độ tương phản cho hệ thống **Đèn sức khỏe & Cảnh báo dị ứng (BR-08)** trên cả **Món ăn (`FOOD`)** và **Đồ uống (`DRINK`)**.

---

## 1. Bảng màu cốt lõi (Core Palette)

| Vai trò | Tên màu | Mã HEX | Mã RGB | Ứng dụng trên giao diện |
| :--- | :--- | :--- | :--- | :--- |
| **Nền chính (Background)** | Warm Cream | `#FFF9F2` | `255, 249, 242` | Nền toàn trang, Header, khu vực Carousel & Modal/Drawer |
| **Chữ & Nhận diện chính** | Deep Forest Teal | `#14433D` | `20, 67, 61` | Logo vòm `CULINOVA`, tiêu đề lớn, chữ nội dung, sao đánh giá, pill đang chọn, nút trượt đáy thẻ |
| **Thanh thông báo & CTA** | Bright Lime | `#A6EC62` | `166, 236, 98` | Announcement Bar trên cùng, nút bấm CTA chính trên nền Hero đỏ |
| **Hero trái (Primary Accent)** | Berry Crimson | `#E50046` | `229, 0, 70` | Mảng nền khối Hero bên trái (đi kèm chữ trắng `#FFFFFF`) |
| **Hero phải (Deep Accent)** | Deep Burgundy | `#4E0720` | `78, 7, 32` | Mảng nền tối khối Hero bên phải làm nổi bật ảnh món & đồ họa |
| **Đồ họa Hero 1** | Candy Pink | `#FF6B9D` | `255, 107, 157` | Họa tiết sọc hộp quà, điểm nhấn trẻ trung trên Hero |
| **Đồ họa Hero 2** | Festive Green | `#22A538` | `34, 165, 56` | Dải ruy-băng, tem răng cưa nổi bật `"LỌC DỊ ỨNG 100%"` |
| **Tem nhãn thẻ (Badge)** | Emerald Teal | `#007B66` | `0, 123, 102` | Tem răng cưa góc phải trên mỗi thẻ món (*An toàn / Tiết kiệm / Hot*) |
| **Chữ phụ (Muted Text)** | Muted Sage | `#4A635E` | `74, 99, 94` | Chú thích nhỏ, giá gốc gạch ngang, tên tác giả |
| **Viền mảnh (Border)** | Sand Border | `#E8DFD5` | `232, 223, 213` | Đường kẻ phân cách tinh tế trong Drawer, Modal, Card |

---

## 2. Màu nền Pastel khi Hover thẻ (Carousel Cards)

Khi di chuột vào thẻ món (hoặc thẻ nổi bật như *Blackberry Vanilla*), khung ảnh sẽ bật nền pastel rực rỡ và thanh nút `#14433D` trượt lên từ đáy:

| Nhóm danh mục | Tên màu | Mã HEX | Gợi ý áp dụng |
| :--- | :--- | :--- | :--- |
| **Đồ uống (`DRINK`)** | Lavender Pop | `#E9D5FF` | Matcha Latte, Trà sữa, Sinh tố |
| **Đồ uống (`DRINK`)** | Peach Sorbet | `#FFD6A5` | Trà đào cam sả, Nước ép trái cây |
| **Đồ uống (`DRINK`)** | Honey Cream | `#FDE68A` | Bạc xỉu đá, Cà phê sữa |
| **Món ăn (`FOOD`)** | Apricot Glow | `#FFE0C2` | Phở bò, Bún bò, Món nước |
| **Món ăn (`FOOD`)** | Butter Lemon | `#FEF08A` | Cơm trứng cuộn, Món chiên xào |
| **Món ăn (`FOOD`)** | Fresh Mint | `#BBF7D0` | Bún chả, Salad, Món thanh đạm |
| **Món ăn (`FOOD`)** | Rose Blush | `#FECDD3` | Mì Ý sốt bò bằm, Món Âu |

---

## 3. Hệ thống Đèn Sức Khỏe & Cảnh Báo (SRS — BR-08)

Tách bạch rõ ràng với bảng màu trang trí để người dùng nhận diện an toàn thực phẩm trong < 1 giây:

| Trạng thái | Màu chữ (Text) | Màu nền (Background) | Viền (Border) | Ý nghĩa nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **Đèn Xanh (An toàn)** | `#15803D` | `#DCFCE7` | `#86EFAC` | An toàn với Hồ sơ sức khỏe & khớp ngân sách |
| **Đèn Vàng (Bệnh lý)** | `#B45309` | `#FEF3C7` | `#FCD34D` | Cảnh báo mềm bệnh lý nền (*Tiểu đường, Dạ dày, Gout...*) |
| **Đèn Đỏ (Dị ứng BR-08)** | `#B91C1C` | `#FEE2E2` | `#FCA5A5` | Cảnh báo đỏ khi trùng chất dị ứng + gợi ý 2–3 món thay thế |

---

## 4. Typography & Bo góc (Shape System)

* **Font Tiêu đề (Display / Logo):** `Fraunces` — Weight `800` / `900` (`font-variation-settings: "SOFT" 100, "WONK" 1`).
* **Font Nội dung & UI (Body):** `Plus Jakarta Sans` — Weight `500`, `600`, `700`, `800` (hỗ trợ dấu tiếng Việt sắc nét).
* **Bo góc (Border Radius):**
  * Nút bấm (CTA, Filter Pill, Action Bar): `9999px` (`rounded-full`)
  * Khung thẻ món (Card Stage): `16px` (`rounded-2xl`)
  * Modal / Popup: `28px`

---

## 5. Mã nguồn sẵn dùng (Copy & Paste)

### A. CSS Variables (`variables.css`)

```css
:root {
  /* Core Palette */
  --bg-cream: #FFF9F2;
  --text-forest: #14433D;
  --text-muted: #4A635E;
  --border-sand: #E8DFD5;

  /* Olipop Brand Accents */
  --accent-lime: #A6EC62;
  --hero-crimson: #E50046;
  --hero-burgundy: #4E0720;
  --promo-pink: #FF6B9D;
  --promo-green: #22A538;
  --badge-emerald: #007B66;

  /* Card Hover Pastels */
  --pop-purple: #E9D5FF;
  --pop-peach: #FFD6A5;
  --pop-honey: #FDE68A;
  --pop-apricot: #FFE0C2;
  --pop-butter: #FEF08A;
  --pop-mint: #BBF7D0;
  --pop-rose: #FECDD3;

  /* Health Traffic Light (BR-08) */
  --health-safe-text: #15803D;
  --health-safe-bg: #DCFCE7;
  --health-warn-text: #B45309;
  --health-warn-bg: #FEF3C7;
  --health-danger-text: #B91C1C;
  --health-danger-bg: #FEE2E2;
}
```

### B. Tailwind CSS Config (`tailwind.config.js`)

```js
module.exports = {
  theme: {
    extend: {
      colors: {
        cream: '#FFF9F2',
        forest: '#14433D',
        limePop: '#A6EC62',
        crimson: '#E50046',
        burgundy: '#4E0720',
        badgeTeal: '#007B66',
        boxPink: '#FF6B9D',
        boxGreen: '#22A538',
        mutedSage: '#4A635E',
        sandBorder: '#E8DFD5',
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
    },
  },
};
```

### C. Quy ước đặt tên Figma Local Variables

Tạo 1 Collection tên `Culinova-Olipop` với 4 nhóm:
* `surface/`: `cream (#FFF9F2)`, `crimson (#E50046)`, `burgundy (#4E0720)`, `lime (#A6EC62)`
* `text/`: `forest (#14433D)`, `muted (#4A635E)`, `on-dark (#FFFFFF)`
* `badge/`: `emerald (#007B66)`, `promo-green (#22A538)`, `promo-pink (#FF6B9D)`
* `health/`: `safe-bg (#DCFCE7)`, `safe-text (#15803D)`, `warn-bg (#FEF3C7)`, `warn-text (#B45309)`, `danger-bg (#FEE2E2)`, `danger-text (#B91C1C)`
