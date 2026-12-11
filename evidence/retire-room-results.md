# Bằng chứng kiểm tra — Ngừng dùng phòng

Ngày chạy: 2026-12-11 (Asia/Saigon)

## Build

- Lệnh: `npm.cmd run build` trong `app/`
- Kết quả: PASS — Vite 7.1.5 tạo `dist/` thành công (31 modules transformed).

## Ba ca phá API (SQLite tạm, lược đồ legacy không có `retired_at`)

Chạy bằng `node evidence/retire-room-check.mjs`; backend thử nghiệm dùng cổng 5192 và DB riêng trong thư mục temp. Kiểm tra cũng xác nhận migration tự thêm `retired_at`.

- PATCH trực tiếp `PATCH /api/rooms/1/retire`: HTTP 200; response có `retiredAt` ISO.
- Tải lại danh sách (`GET /api/rooms` sau PATCH): HTTP 200; phòng 1 đã nghỉ không xuất hiện.
- POST đặt phòng 1 đã nghỉ: HTTP 409, `Phòng đã ngừng sử dụng, không thể đặt mới`.
- Đối chiếu dữ liệu: 2 booking trước/sau, gồm 1 booking đã hủy; không mất dòng nào. `GET /api/bookings` vẫn có tên phòng `Phòng Sen`; `GET /api/rooms?includeRetired=1` trả `retiredAt`.

Toàn bộ ca chạy trên DB thử nghiệm tạm, đã được dọn sau khi kiểm tra; không gửi PATCH/POST thử lên DB mặc định.

## Luồng giao diện và tải lại thật

- DB fixture riêng: hai phòng và hai booking cho phòng thử (một booking đang hoạt động, một booking đã hủy), dùng lược đồ cũ để kiểm tra migration.
- Bấm “Ngừng dùng phòng” mở xác nhận có cảnh báo lịch sử và hai nút “Chắc chắn ngừng” / “Giữ lại”.
- Bấm “Chắc chắn ngừng”: phòng thử biến mất khỏi danh sách.
- Tải lại trang bằng `tab.reload()`: phòng thử vẫn không xuất hiện.
- Mở “Đặt phòng”: dropdown chỉ còn “Phòng Còn Dùng”.
- POST trực tiếp sau khi ngừng: HTTP 409 với thông báo đúng.
- Đối chiếu fixture sau kiểm tra: phòng thử có `retired_at`, hai booking vẫn còn nguyên gồm một booking đã hủy.
- Ảnh chụp trình duyệt được xem trong phiên; công cụ không xuất ảnh đó thành tệp trong workspace. `confirmation-ui.svg` là minh họa vector, không giả làm screenshot.

## Minh họa giao diện

- `confirmation-ui.svg` minh họa thẻ phòng và trạng thái xác nhận với hai lựa chọn rõ ràng.
- Đây là ảnh minh họa vector, không phải ảnh chụp màn hình chạy thật.
- Giao diện chạy thật đã được mở và kiểm tra trực quan trong trình duyệt: cảnh báo nêu rõ lịch sử được giữ, hai nút là “Chắc chắn ngừng” và “Giữ lại”. Ảnh chụp chỉ hiển thị được trong phiên làm việc và không có đường dẫn xuất tệp từ công cụ trình duyệt vào `evidence/`.
