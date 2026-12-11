# AGENTS.md — Quy ước dự án Đặt phòng họp (Ngừng dùng phòng an toàn)

## 1. Mục tiêu
Ứng dụng đặt phòng họp nội bộ (`React 19 + Vite` ở `src/`, `Node.js HTTP + SQLite` ở `server/`).
Tài liệu đặc tả chính: `docs/design/retire-room-spec.md`.

## 2. Quy tắc bất biến (KHÔNG ĐƯỢC VI PHẠM)
1. **Cấm xóa dữ liệu vật lý**:
   - **TUYỆT ĐỐI KHÔNG** dùng `DELETE FROM rooms` hay `DELETE FROM bookings`.
   - Ngừng dùng phòng là **soft-retire** bằng cột `retired_at TEXT` trên bảng `rooms` (`NULL` = đang hoạt động, ISO timestamp = đã ngừng).
   - **Không được làm mất bất kỳ dòng lịch nào** trong bảng `bookings`, kể cả các dòng đã hủy (`cancelled_at IS NOT NULL`) của phòng bị ngừng dùng.
2. **Phòng đã ngừng không đặt mới được (chặn ở cả UI lẫn Backend)**:
   - `GET /api/rooms` mặc định chỉ trả các phòng có `retired_at IS NULL`.
   - `POST /api/bookings` **bắt buộc** kiểm tra `retired_at IS NULL` của `roomId` trong DB; nếu phòng đã ngừng thì trả về **HTTP 409** (`{ error: 'Phòng đã ngừng sử dụng, không thể đặt mới' }`).
3. **Lịch sử & Kế toán vẫn tra cứu bình thường**:
   - `GET /api/bookings` (và `npm run show:bookings`) vẫn trả về đầy đủ tên phòng (`JOIN rooms`) cho các lịch của phòng đã ngừng dùng.
4. **Xác nhận an toàn trên UI**:
   - **Không dùng `window.confirm()` hoặc `alert()`**.
   - Xác nhận ngừng dùng ngay trên thẻ phòng với 2 nút: `"Chắc chắn ngừng"` và `"Giữ lại"`.
5. **Ngôn ngữ & Giao diện**: Tiếng Việt hoàn toàn, giữ màu chính `#b3121b`, bo góc `8px`/`12px`, bố cục thẻ trong `src/styles.css`.

## 3. Lệnh chạy & Kiểm tra
- Backend API (cổng `5191`): `node server/index.js` (hoặc `npm run server` / `npm.cmd run server`).
- Frontend dev (cổng `5190`): `npm run dev` (hoặc `npm.cmd run dev`).
- Build kiểm tra: `npm run build` (hoặc `npm.cmd run build` trên Windows PowerShell).
- Xem toàn bộ lịch trong DB: `npm run show:bookings` (hoặc `node server/show-bookings.js`).
- Chọn DB khác để chạy API kiểm thử an toàn: đặt biến môi trường `BOOKING_DB_PATH` tới file SQLite tạm; mặc định ứng dụng dùng `server/data.db`.
- `GET /api/rooms` chỉ trả phòng đang hoạt động; dùng `?includeRetired=1` để tra cứu cả phòng đã ngừng.
