#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Màu ANSI phân biệt log [BACKEND] và [FRONTEND]
CYAN='\033[1;36m'
MAGENTA='\033[1;35m'
YELLOW='\033[1;33m'
RESET='\033[0m'

echo "============================================================================"
echo "  CULINOVA DEV LAUNCHER (macOS / Linux — Không cần cài concurrently)"
echo "  Backend : http://localhost:${PORT:-8080}  [BACKEND]"
echo "  Frontend: http://localhost:5173         [FRONTEND]"
echo "  Nhấn Ctrl+C để dừng đồng thời cả Backend và Frontend."
echo "============================================================================"

# Tự động đọc biến môi trường từ file .env ở thư mục gốc nếu tồn tại
if [[ -f "${ROOT_DIR}/.env" ]]; then
  echo -e "${YELLOW}[ENV]${RESET} Đang nạp biến môi trường từ ${ROOT_DIR}/.env ..."
  set -a
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/.env"
  set +a
else
  echo -e "${YELLOW}[ENV]${RESET} Không tìm thấy ${ROOT_DIR}/.env — đang dùng cấu hình mặc định local."
fi

export PORT="${PORT:-8080}"
export SERVER_PORT="${SERVER_PORT:-$PORT}"
export VITE_API_TARGET="${VITE_API_TARGET:-http://localhost:${PORT}}"
export VITE_API_BASE_URL="${VITE_API_BASE_URL:-http://localhost:${PORT}/api/v1}"

cleanup() {
  echo ""
  echo -e "${YELLOW}[STOP]${RESET} Đang dừng Backend và Frontend..."
  kill 0 2>/dev/null || true
}
trap cleanup INT TERM EXIT

# Khởi chạy Spring Boot Backend (cổng 8080) với tiền tố [BACKEND]
(
  cd "${ROOT_DIR}/backend"
  chmod +x ./mvnw
  ./mvnw spring-boot:run "-Dspring-boot.run.arguments=--server.port=${PORT}" 2>&1 \
    | sed -u "s/^/$(printf "${CYAN}[BACKEND]${RESET}  ")/"
) &

# Khởi chạy Vite React Frontend (cổng 5173) với tiền tố [FRONTEND]
(
  cd "${ROOT_DIR}/frontend"
  npm run dev -- --port 5173 2>&1 \
    | sed -u "s/^/$(printf "${MAGENTA}[FRONTEND]${RESET} ")/"
) &

wait

