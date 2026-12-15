# Quy Trình Git & Triển Khai — Culinova

- **Remote chính thức (`origin`):** `https://github.com/ChloeAmelinda/CULINOVA_What-s-on-the-menu-today-.git`
- **Cấu trúc Monorepo:**
  - `backend/` — Java 21 + Spring Boot + Spring Data JPA + Spring Security JWT (Deploy trên **Render / Railway** qua `render.yaml` & `backend/Dockerfile`)
  - `frontend/` — React 19 + TypeScript + Vite + Tailwind CSS (Deploy trên **Vercel** qua `frontend/vercel.json`)
  - `supabase_init.sql` & `seed_data.sql` — Schema & dữ liệu mẫu cho **Supabase PostgreSQL + Storage**

---

## 1. Quy ước nhánh (Branching Strategy)

| Nhánh | Mục đích | Triển khai tự động | Quy tắc |
| :--- | :--- | :--- | :--- |
| `main` | **Production 24/7** — luôn ở trạng thái build xanh, chạy ổn định | **Render** (`backend`) + **Vercel** (`frontend`) tự build & deploy khi push | Không force-push (`--force`), luôn kiểm tra build trước khi merge/push |
| `develop` | Nhánh tích hợp các tính năng đã hoàn thiện trước khi phát hành | Preview / kiểm thử cục bộ | Tạo từ `main`, merge vào `main` khi test đạt |
| `feat/<ten-tinh-nang>` | Phát triển tính năng mới (VD: `feat/dish-reviews`, `feat/supabase-storage`) | Không | Tách từ `develop` (hoặc `main`), hoàn tất thì merge lại và xóa nhánh |
| `fix/<mo-ta-loi>` | Sửa lỗi nhanh (VD: `fix/dark-mode-contrast`) | Không | Tách từ `main` hoặc `develop` |

### Kiểm tra kết nối Remote (giữ nguyên lịch sử Git cũ)
```bash
git remote -v
# Phải hiển thị:
# origin  https://github.com/ChloeAmelinda/CULINOVA_What-s-on-the-menu-today-.git (fetch)
# origin  https://github.com/ChloeAmelinda/CULINOVA_What-s-on-the-menu-today-.git (push)
```

---

## 2. Quy trình thao tác hàng ngày

### Bước 1: Đồng bộ code mới nhất trước khi làm việc
```bash
git checkout main
git pull --rebase origin main
```

### Bước 2: Tạo nhánh tính năng (khuyên dùng khi làm chức năng lớn)
```bash
# Tạo nhánh develop (chỉ cần 1 lần nếu chưa có)
git checkout -b develop
git push -u origin develop

# Tách nhánh tính năng từ develop
git checkout -b feat/ten-tinh-nang
```

### Bước 3: Kiểm tra an toàn trước khi commit (CHỐNG RÒ RỈ `.env` & SECRETS)
```bash
git status
```
**Checklist bắt buộc trước mọi lần `git add`:**
1. Tuyệt đối **KHÔNG** thấy các tệp: `.env`, `.env.local`, `.env.*.local`, `application-local.yml`, `application-prod.yml`, `*.log`, `target/`, `node_modules/`, `dist/`.
2. Chỉ các tệp template mẫu `.env.example` và `frontend/.env.example` (không chứa mật khẩu thật) mới được phép có mặt trên Git.
3. Kiểm tra lại danh sách tệp vừa stage trước khi commit:
```bash
git add <ten-file-hoac-thu-muc>
git diff --cached --name-only
```

### Bước 4: Commit theo chuẩn Conventional Commits
```bash
git commit -m "feat(reviews): bổ sung đánh giá món ăn và tối ưu dark mode"
```
Các tiền tố chuẩn: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `perf:`.

### Bước 5: Đẩy code lên GitHub (`origin`)
- Đẩy nhánh tính năng:
```bash
git push -u origin feat/ten-tinh-nang
```
- Khi đã kiểm thử xong (`npm --prefix frontend run build` và `.\mvnw.cmd test` đều xanh), gộp về `main` và đẩy lên Production:
```bash
git checkout main
git pull --rebase origin main
git merge --no-ff feat/ten-tinh-nang
git push origin main
```
Ngay sau khi `git push origin main` thành công, **Render** và **Vercel** sẽ tự động build & cập nhật bản Production 24/7.

---

## 3. Gỡ tệp nhạy cảm / tệp log đã lỡ bị track trước đó (KHÔNG xóa file trên máy)

Nếu một tệp đã bị commit từ trước khi thêm `.gitignore`, Git vẫn tiếp tục theo dõi tệp đó cho tới khi bạn gỡ khỏi Git index bằng `git rm --cached`:

```bash
# Gỡ file log runtime khỏi Git (giữ nguyên file trên máy)
git rm --cached backend/run.log

# (Tùy chọn) Nếu từng lỡ commit .env hoặc file chứa mật khẩu cứng:
git rm --cached .env
git rm --cached frontend/.env.local
git rm --cached backend/src/main/resources/application-local.yml
git rm --cached backend/src/main/resources/application-prod.yml

# Commit việc dọn dẹp index
git commit -m "chore(git): stop tracking local log and secret files"
```

> **Lưu ý quan trọng khi deploy Docker/Render:**
> - File `backend/.mvn/wrapper/maven-wrapper.properties` hiện đang được theo dõi để `backend/Dockerfile` chạy `./mvnw`. **Không chạy `git rm --cached` với `backend/.mvn/wrapper/maven-wrapper.properties`** trừ khi bạn đổi `Dockerfile` sang dùng image `maven:3.9-eclipse-temurin-21-alpine`.
> - Vì `.gitignore` đang chặn `application-prod.yml` theo yêu cầu bảo mật, trên Render hãy đảm bảo toàn bộ cấu hình đã được truyền qua Environment Variables (đã cấu hình sẵn trong `application.yml` & `render.yaml`), hoặc đặt `SPRING_PROFILES_ACTIVE=default` nếu không đẩy `application-prod.yml` lên GitHub.

---

## 4. Chạy đồng thời Backend (8080) & Frontend (5173) ở local

### Cách 1: Không cần cài thêm package ngoài
- **Windows:** chạy double-click hoặc gõ `.\start-dev.bat`
- **macOS / Linux:** `chmod +x start-dev.sh && ./start-dev.sh`

### Cách 2: Qua npm root (`concurrently`)
```bash
npm run install:all   # Chỉ chạy lần đầu để cài concurrently + frontend dependencies
npm run dev           # Khởi chạy song song [BACKEND] :8080 và [FRONTEND] :5173
```
Cả hai cách đều tự động nạp biến môi trường từ file `.env` ở thư mục gốc (`SUPABASE_DB_URL`, `SUPABASE_DB_USER`, `SUPABASE_DB_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `JWT_SECRET`, `VITE_API_BASE_URL`...).

