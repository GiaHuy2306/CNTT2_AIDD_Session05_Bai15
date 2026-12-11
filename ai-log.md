# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | Hãy triển khai sản phẩm trong thư mục app của dự án này theo docs/design/retire-room-spec.md và AGENTS.md. Cần thêm soft-retire qua retired_at, giữ nguyên mọi booking gồm lịch hủy, chặn đặt mới ở API, UI xác nhận nguy hiểm với hai lựa chọn rõ, cập nhật AGENTS.md nếu cần. Hoàn thiện giao diện tiếng Việt, xử lý tải lại trang, giữ booking history đủ room name. Làm sản phẩm có thể chạy, cập nhật tài liệu Mermaid nếu cần. Không được xóa dữ liệu booking. Tự kiểm build và ba ca phá (PATCH gọi trực tiếp, tải lại, POST đặt phòng đã ngừng) trong môi trường cục bộ, ghi kết quả vào evidence/ và ai-log.md theo mẫu nếu tìm thấy; không commit/push hay xuất bản. Trước tiên kiểm tra hướng dẫn trong app/AGENTS.md. Báo lại các file thay đổi và kiểm tra đã chạy. | Đã thêm migration `retired_at`, API retire và chặn đặt, UI xác nhận hai nút, chọn phòng hoạt động khi tải form, hỗ trợ cấu hình proxy/`PORT` và DB thử nghiệm, cập nhật truy vấn tra cứu booking; build và các ca API/UI đã đạt. | `npm.cmd run build`; chạy `evidence/retire-room-check.mjs` trên SQLite tạm; kiểm thử giao diện trên fixture riêng: bấm xác nhận ngừng, gọi F5 và kiểm dropdown; POST trực tiếp trả 409; đối chiếu fixture còn hai booking gồm một booking hủy. Kết quả chi tiết ở `evidence/retire-room-results.md`. |

## 2. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Cổng mặc định 5191 đã có tiến trình khác chiếm nên harness ban đầu không thể kiểm API tại đó.
- Phát hiện bằng cách nào: API không sẵn sàng trong harness trước khi ca thử gửi request.
- Đã xử lý và kiểm lại ra sao: Thêm biến môi trường `PORT` (mặc định vẫn 5191) và cấu hình proxy `API_PROXY_TARGET`; chạy API harness ở cổng 5192 và UI fixture ở cổng 5193/5194. PATCH, F5, dropdown chỉ hiện phòng hoạt động, POST 409 và đối chiếu booking đều đạt. DB dùng riêng và không chạm dữ liệu booking mặc định.
- Kiểm tra thêm: Đã đọc Mermaid trong `app/docs/design/retire-room-spec.md`; sơ đồ sequence và flowchart đã phù hợp nên không cần sửa.
- Minh chứng ảnh: `evidence/confirmation-ui.svg` là ảnh minh họa vector, không phải screenshot. Screenshot giao diện chạy thật đã được xem trong phiên và xác nhận; công cụ trình duyệt không xuất ảnh thành tệp trong workspace. Kết quả kiểm tra chi tiết ở `evidence/retire-room-results.md`.
- Dữ liệu cục bộ: Lần khởi động backend đầu tiên tạo `app/server/data.db` với seed mặc định vì DB chưa tồn tại; các booking seed được giữ nguyên. Harness API dùng DB tạm rồi dọn sau kiểm tra; fixture UI còn ở `evidence/ui-retire-fixture.sqlite` để lưu trạng thái đã ngừng và lịch sử test.
