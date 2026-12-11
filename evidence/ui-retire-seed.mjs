import {DatabaseSync} from 'node:sqlite';

const path = process.env.BOOKING_DB_PATH;
if (!path) throw new Error('Set BOOKING_DB_PATH to a disposable test database');

const db = new DatabaseSync(path);
db.exec(`
  CREATE TABLE rooms (id INTEGER PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL);
  CREATE TABLE bookings (
    id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL, owner TEXT NOT NULL, title TEXT NOT NULL,
    date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL, cancelled_at TEXT
  );
  INSERT INTO rooms VALUES (1, 'Phòng Thử', 6);
  INSERT INTO rooms VALUES (2, 'Phòng Còn Dùng', 8);
  INSERT INTO bookings VALUES (1, 1, 'Người thử', 'Lịch đang có', '2026-12-18', '09:00', '10:00', NULL);
  INSERT INTO bookings VALUES (2, 1, 'Người thử', 'Lịch đã hủy', '2026-12-18', '10:00', '11:00', '2026-12-10T00:00:00.000Z');
`);
db.close();
console.log(`SQLite fixture created: ${path}`);
