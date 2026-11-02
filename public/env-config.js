// File này sẽ được ghi đè tự động khi container Docker khởi động
// Trong môi trường dev cục bộ, nó đóng vai trò là giá trị dự phòng
window.__ENV__ = {
  VITE_API_URL: "http://localhost:7894/",
};
