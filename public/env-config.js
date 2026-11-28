// File này sẽ được ghi đè tự động khi container Docker khởi động (qua dockerfile entrypoint.sh)
// Trong môi trường dev cục bộ, để trống để Vite ưu tiên nạp biến từ file .env
window.__ENV__ = window.__ENV__ || {};
