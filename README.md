# CULINOVA — Nền tảng Gợi ý Ẩm thực Thông minh theo Ngân sách, Đa tiền tệ & Hồ sơ Sức khỏe

**Culinova** là ứng dụng web Full-stack (Spring Boot + ReactJS + PostgreSQL 16) giúp giải quyết câu hỏi *"Hôm nay ăn gì, uống gì?"* bằng cách kết hợp đồng thời 3 yếu tố: **tối ưu ngân sách (Tự làm / Ra quán)**, **quy đổi đa tiền tệ minh bạch (VNĐ / USD / JPY / KRW)** và **an toàn thực phẩm theo dị ứng & bệnh lý nền** cho cả **Món ăn (`FOOD`)** và **Đồ uống (`DRINK`)**.

---

## 1. Tính năng cốt lõi đã triển khai (SRS v3.1 + Trợ lý AI)

- **Xác thực & Tài khoản (US-06, BR-06):**
  - Đăng ký thủ công bằng Email + mã **OTP 6 số** (hiệu lực 5 phút, chờ gửi lại 60 giây, giới hạn tối đa 5 lần/ngày/email — HTTP `429`).
  - Đăng nhập **JWT** (Access Token + Refresh Token) & mã hóa mật khẩu **BCrypt**.
  - **Google OAuth2 (Google Identity Services):** Tự động gộp tài khoản trùng email (`LOCAL` → `BOTH`, xóa mật khẩu tạm nếu chưa xác thực OTP).
- **Đa tiền tệ & Sức mua PPP (US-01, BR-01):**
  - Đồng bộ tỷ giá định kỳ từ **ExchangeRate-API** qua Cron job (`@Scheduled` mỗi 6 giờ) + cache in-memory (`exchangeRates`).
  - Quy đổi chuẩn BR-01 kèm thanh ghi chú PPP (*"Giá tham khảo quy đổi từ thị trường Việt Nam"*).
- **Hồ sơ Sức khỏe & Lọc an toàn (US-02, US-07, US-13, BR-04, BR-08):**
  - 8 nhóm **Dị ứng (`ALLERGY` — Lọc cứng 100% ở tầng SQL bằng `NOT EXISTS`)** và 4 nhóm **Bệnh lý (`CONDITION` — Đèn vàng cảnh báo mềm)** đồng bộ cho cả Món ăn & Đồ uống.
  - Khi xem chi tiết hoặc tìm trực tiếp món chứa chất dị ứng → kích hoạt **Banner cảnh báo đỏ BR-08 + 2–3 lựa chọn thay thế an toàn** cùng phân loại & mức giá tương đương.
- **Vòng quay Random 60fps & Gợi ý "Bẻ lái" (US-03, BR-03, BR-05):**
  - Mặt vòng quay SVG Retro-Modern Pop-Art (**Olipop Style**), quay vật lý 60fps với kim nảy từng múi & confetti, chỉ quay trên món đại diện `APPROVED` & sạch dị ứng.
  - Tự phát hiện **vượt ngân sách**, tính số tiền chênh lệch, gợi ý **"Bẻ lái" tự nấu/tự pha** rẻ hơn + **2–3 món thay thế vừa túi tiền**.
- **Chi tiết Tự làm (Shopping List BR-02) & Ăn/Uống ngoài (US-04, US-05):**
  - Tick nguyên liệu đã có sẵn trừ tiền real-time qua API `POST /api/v1/dishes/{id}/shopping-list`, nút **Copy Shopping List (gửi Zalo)** + công thức từng bước.
  - Chế độ Ra quán hiển thị khoảng giá Min–Max + nút mở nhanh **Google Maps** tìm quán gần nhất.
- **Đóng góp cộng đồng UGC & Quản trị Admin (US-08 → US-12, BR-07):**
  - Upload ảnh (`JPG/PNG/WebP ≤ 5MB` kiểm tra magic bytes), cảnh báo trùng tên (`check-duplicate`), checkbox xác nhận dị ứng bắt buộc, theo dõi trạng thái `PENDING / APPROVED / REJECTED`.
  - Bảng kiểm duyệt Admin 3 Tab: Duyệt/Từ chối bài (**bắt buộc lý do ≥ 10 ký tự — BR-07**), Xử lý báo cáo vi phạm (**ẩn món / khóa tài khoản spam**), và **CRUD Nguyên liệu chuẩn + gắn nhãn sức khỏe**.
- **Trợ lý AI Culinova (Phase 2):**
  - Gợi ý món theo câu mô tả tự nhiên (VD: *"Trời mưa, còn 45k, có trứng và hành"*), gợi ý **thay thế gia vị/nguyên liệu** theo bệnh lý/dị ứng, luôn đi qua lớp lọc dị ứng SQL `NOT EXISTS` (hỗ trợ cả **Gemini API** lẫn bộ Smart Rules nội bộ).

---

## 2. Kiến trúc & Cấu trúc thư mục

```text
culinova-db/
├── docker-compose.yml            # PostgreSQL 16 cho môi trường Dev
├── docker-compose.prod.yml       # Full-stack Production (PostgreSQL + Spring Boot + Nginx React)
├── init.sql                      # 9 ENUM, 10 bảng, BR-07, 7 Index, seed exchange_rates & health_tags
├── seed_data.sql                 # 56 nguyên liệu, 45 nhãn sức khỏe, 40 món Việt-Á-Âu & Đồ uống
├── DESIGN.md                     # Hệ thống thiết kế & bảng màu Olipop Style
├── .env.example                  # Mẫu biến môi trường Production
├── postman/
│   └── Culinova_MVP_Postman_Collection.json
├── backend/                      # Spring Boot 4.2 (Java 21+, Maven Wrapper) + Dockerfile
└── frontend/                     # React + Vite + TypeScript + Tailwind CSS v4 + Dockerfile & nginx.conf
```

---

## 3. Hướng dẫn chạy môi trường phát triển (Local Dev)

### Bước 1: Khởi tạo PostgreSQL 16 bằng Docker
```powershell
docker compose up -d
# Nạp dữ liệu mẫu 40 món ăn & đồ uống (idempotent)
Get-Content -Raw -Encoding UTF8 .\seed_data.sql | docker exec -i culinova_postgres psql -v ON_ERROR_STOP=1 -U culinova_user -d culinova_db
```

### Bước 2: Chạy Backend Spring Boot (mặc định cổng `8090`)
```powershell
cd backend
# (Tùy chọn) Bật Gmail SMTP thật & Google OAuth2 & Gemini AI:
# $env:MAIL_HOST="smtp.gmail.com"; $env:MAIL_PORT="587"
# $env:MAIL_USERNAME="email@gmail.com"; $env:MAIL_PASSWORD="app-password-16-ky-tu"
# $env:GOOGLE_CLIENT_ID="xxxx.apps.googleusercontent.com"
# $env:GEMINI_API_KEY="AIza..."

.\mvnw.cmd spring-boot:run
```

### Bước 3: Chạy Frontend ReactJS (cổng `5173`)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Truy cập ứng dụng tại: **http://localhost:5173/**

### Tài khoản Admin test mặc định (chỉ dùng Dev — nhớ đổi khi lên Production!)
- **Email:** `admin@culinova.vn`
- **Mật khẩu:** `Admin@123456`
- Sau khi đăng nhập Admin, mục **Kiểm duyệt** (`/admin/moderation`) sẽ tự hiển thị trên Header.

---

## 4. Triển khai bản Production bằng Docker Compose

1. Tạo file `.env` từ mẫu:
   ```powershell
   Copy-Item .env.example .env
   ```
   Điền các giá trị bảo mật thật (`POSTGRES_PASSWORD`, `JWT_SECRET` ≥ 64 ký tự, `MAIL_*`, `GOOGLE_CLIENT_ID`, `ADMIN_PASSWORD`, tùy chọn `GEMINI_API_KEY`).
2. Dựng trọn bộ **PostgreSQL + Backend + Frontend Nginx**:
   ```powershell
   docker compose -f docker-compose.prod.yml up -d --build
   ```
3. Mở ứng dụng Production tại: **http://localhost:8088/** (Nginx tự động phục vụ React SPA và proxy `/api/**` sang container Backend).

---

## 5. Danh sách API & Kiểm thử trên Postman

Import file [postman/Culinova_MVP_Postman_Collection.json](postman/Culinova_MVP_Postman_Collection.json) vào **Postman**, chỉnh biến `baseUrl` (`http://localhost:8090/api/v1` hoặc `http://localhost:8088/api/v1`) và chạy lần lượt các nhóm request:

| Nhóm | Endpoint tiêu biểu | Quyền |
| :--- | :--- | :--- |
| **Auth** | `POST /api/v1/auth/register`, `verify-otp`, `resend-otp`, `login`, `google`, `refresh`, `GET /me` | Guest / User |
| **Currency** | `GET /api/v1/currencies/rates` | Public (Cached) |
| **Health** | `GET /api/v1/health-tags`, `GET/PUT /api/v1/users/me/health-profile` | Public / User |
| **Dishes & BR-08** | `GET /api/v1/dishes`, `GET /api/v1/dishes/{id}`, `POST /api/v1/dishes/random`, `POST /api/v1/dishes/{id}/shopping-list` | Public |
| **UGC & Reports** | `GET /api/v1/ingredients`, `POST /api/v1/uploads/dish-image`, `GET /api/v1/dishes/check-duplicate`, `POST /api/v1/dishes`, `GET /api/v1/dishes/mine`, `POST /api/v1/reports` | User |
| **Admin** | `GET /api/v1/admin/dishes`, `PATCH /api/v1/admin/dishes/{id}/moderate`, `GET/POST/PUT/DELETE /api/v1/admin/ingredients`, `GET/PATCH /api/v1/admin/reports` | Admin (`ROLE_ADMIN`) |
| **AI Assistant** | `POST /api/v1/ai/assist` | Public / User |

---

## 6. Tuyên bố miễn trừ (SRS)
- **Miễn trừ y tế:** Mọi thông tin lọc dị ứng, cảnh báo bệnh lý và gợi ý thay thế nguyên liệu trên Culinova chỉ mang tính tham khảo, không thay thế chẩn đoán hoặc chỉ định của bác sĩ.
- **Quy đổi tiền tệ (PPP):** Giá gốc lưu bằng VNĐ theo mặt bằng Việt Nam; giá ngoại tệ là giá tham khảo quy đổi theo tỷ giá thị trường.

