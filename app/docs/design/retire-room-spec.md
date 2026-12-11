# Thiết kế chức năng: Ngừng dùng phòng mà không mất lịch sử

## 1. Quyết định nghiệp vụ cho các câu bỏ ngỏ
1. **Không xóa vật lý**: Dùng cơ chế đánh dấu ngừng sử dụng (`retired_at` trên bảng `rooms`), giữ nguyên 100% dữ liệu bảng `rooms` và `bookings` (bao gồm cả lịch đã hủy `cancelled_at IS NOT NULL`).
2. **Xử lý lịch sắp tới / lịch đang hiệu lực của phòng bị ngừng**:
   - Các lịch đã đặt trước thời điểm ngừng dùng **vẫn được giữ nguyên** trong DB để kế toán tra cứu và người đặt xem trong `Lịch của tôi` (họ vẫn có thể tự hủy hoặc đổi giờ nếu muốn).
   - Ngay trên bước xác nhận ngừng dùng phòng ở giao diện, hiển thị rõ cảnh báo: phòng sẽ bị ẩn khỏi danh sách đặt mới, nhưng mọi lịch sử cũ và lịch đã đặt trước đó vẫn được giữ nguyên.
   - Sau khi phòng đã ngừng dùng, **không ai có thể đặt lịch mới** vào phòng đó (chặn ở cả UI và API `POST /api/bookings`).

## 2. Thiết kế dữ liệu (SQLite — `server/db.js`)
- Bảng `rooms` bổ sung cột `retired_at TEXT` (mặc định `NULL`):
  ```sql
  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    retired_at TEXT
  );
  ```
- Migration an toàn cho DB đã tồn tại: kiểm tra `PRAGMA table_info(rooms)`, nếu chưa có cột `retired_at` thì chạy `ALTER TABLE rooms ADD COLUMN retired_at TEXT`.
- Bảng `bookings`: **giữ nguyên cấu trúc và dữ liệu**, không xóa bất kỳ dòng nào khi phòng ngừng dùng.

## 3. Thiết kế API (`server/index.js`)
1. **`GET /api/rooms`**
   - Mặc định trả về các phòng đang hoạt động: `SELECT * FROM rooms WHERE retired_at IS NULL ORDER BY id ASC`.
   - Nếu có query `?includeRetired=1`: trả về tất cả phòng (`ORDER BY id ASC`) kèm `retiredAt` (`retired_at AS retiredAt`) để phục vụ tra cứu/kiểm tra khi cần.
2. **`PATCH /api/rooms/:id/retire`**
   - Tìm phòng theo `id`.
   - Nếu không tồn tại: trả về **HTTP 404** `{ error: 'Không tìm thấy phòng' }`.
   - Nếu `retired_at IS NOT NULL` (đã ngừng trước đó): trả về **HTTP 409** `{ error: 'Phòng đã ngừng sử dụng trước đó' }`.
   - Cập nhật: `UPDATE rooms SET retired_at = ? WHERE id = ? AND retired_at IS NULL` với `new Date().toISOString()`.
   - Trả về **HTTP 200** `{ ok: true, id, retiredAt }`.
   - Tuyệt đối không xóa hay sửa bất kỳ dòng nào trong `bookings`.
3. **`POST /api/bookings`**
   - Sau khi validate các trường đầu vào, kiểm tra phòng trong DB:
     `SELECT id, retired_at FROM rooms WHERE id = ?`
   - Nếu không tìm thấy phòng: trả về **HTTP 404** `{ error: 'Không tìm thấy phòng' }`.
   - Nếu `room.retired_at !== null`: trả về **HTTP 409** `{ error: 'Phòng đã ngừng sử dụng, không thể đặt mới' }`.
   - Tiếp tục kiểm tra trùng giờ (`cancelled_at IS NULL`) và `INSERT` như cũ.

## 4. Thiết kế màn hình (`src/`)
1. **Màn `Phòng họp` (`src/Rooms.jsx`)**:
   - Tải danh sách từ `GET /api/rooms` (chỉ hiện phòng đang hoạt động).
   - Trên mỗi thẻ phòng, bên cạnh nút chính **"Đặt phòng này"** (`btn-primary`), có nút phụ **"Ngừng dùng phòng"** (`btn-secondary`).
   - Khi bấm **"Ngừng dùng phòng"**: mở hộp xác nhận ngay trên thẻ (không dùng `confirm()`) với nội dung cảnh báo *"Ngừng dùng phòng này? Phòng sẽ không thể đặt mới, nhưng toàn bộ lịch sử đặt phòng vẫn được giữ lại."* và 2 nút:
     - **"Chắc chắn ngừng"** (`btn-primary`): gọi `PATCH /api/rooms/:id/retire`; thành công thì loại phòng khỏi danh sách đang hoạt động trên UI (F5 tải lại trang vẫn không hiện lại vì DB đã lưu `retired_at`).
     - **"Giữ lại"** (`btn-secondary`): đóng xác nhận.
2. **Màn `Đặt phòng` (`src/BookingForm.jsx`)**:
   - Dropdown `Phòng` chỉ nạp từ `GET /api/rooms` (không có phòng đã ngừng).
   - Nếu `initialRoomId` không còn trong danh sách phòng đang hoạt động thì tự chọn phòng đầu tiên còn hoạt động (hoặc rỗng nếu hết phòng).
3. **Màn `Lịch của tôi` (`src/MyBookings.jsx`)**:
   - Giữ nguyên hoạt động; các lịch đã đặt của phòng bị ngừng vẫn hiển thị tên phòng đầy đủ vì `GET /api/bookings` vẫn `JOIN rooms`.

## 5. Luồng dữ liệu (Mermaid)

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant UI as Rooms.jsx
    participant API as server/index.js
    participant DB as SQLite (data.db)

    U->>UI: Bấm "Ngừng dùng phòng" trên thẻ
    UI-->>U: Hiện xác nhận trên thẻ ("Chắc chắn ngừng" / "Giữ lại")
    U->>UI: Bấm "Chắc chắn ngừng"
    UI->>API: PATCH /api/rooms/:id/retire
    API->>DB: SELECT id, retired_at FROM rooms WHERE id = :id
    alt Phòng đã ngừng hoặc không tồn tại
        API-->>UI: 404 / 409 { error }
    else Phòng đang hoạt động
        API->>DB: UPDATE rooms SET retired_at = ISO_NOW WHERE id = :id
        Note over DB: Bảng bookings giữ nguyên 100% (kể cả cancelled_at)
        API-->>UI: 200 { ok: true, id, retiredAt }
        UI-->>U: Cập nhật danh sách phòng đang hoạt động
    end
```

```mermaid
flowchart TD
    A[POST /api/bookings với roomId] --> B{Phòng tồn tại?}
    B -- Không --> C[404 Không tìm thấy phòng]
    B -- Có --> D{retired_at IS NULL?}
    D -- Không - Đã ngừng --> E[409 Phòng đã ngừng sử dụng, không thể đặt mới]
    D -- Có - Đang hoạt động --> F{Trùng giờ với lịch cancelled_at IS NULL?}
    F -- Có --> G[409 Phòng đã có người đặt trong giờ này]
    F -- Không --> H[201 INSERT vào bookings]
```
