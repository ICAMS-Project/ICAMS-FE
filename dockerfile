# ==========================================
# STAGE 1: Build source code (Vite + React)
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package.json và package-lock.json
COPY package*.json ./

# Cài đặt dependencies
RUN npm ci

# Copy toàn bộ mã nguồn frontend
COPY . .

# Build frontend React sang thư mục dist
RUN npx vite build

# ==========================================
# STAGE 2: Production Server (Node.js + serve)
# Tự động nạp biến môi trường từ Portainer / Docker run -e
# ==========================================
FROM node:22-alpine AS runner

WORKDIR /app

# Cài đặt công cụ 'serve'
RUN npm install -g serve

# Chỉ copy thư mục dist đã build từ stage 1
COPY --from=builder /app/dist ./dist

# Tạo entrypoint: Mỗi khi container khởi chạy, script sẽ tự động tạo file dist/env-config.js
# từ biến môi trường runtime của container (VITE_API_URL từ Portainer / docker run -e)
RUN printf '%s\n' \
  '#!/bin/sh' \
  'cat <<EOF > /app/dist/env-config.js' \
  'window.__ENV__ = {' \
  '  VITE_API_URL: "${VITE_API_URL:-http://localhost:7894/}"' \
  '};' \
  'EOF' \
  'exec "$@"' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

# Port ứng dụng (mặc định 5173)
ENV PORT=5173
EXPOSE 5173

ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["serve", "-s", "dist", "-l", "5173"]
