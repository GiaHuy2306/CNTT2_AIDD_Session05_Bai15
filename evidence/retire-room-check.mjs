import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const dbPath = join(tmpdir(), `retire-room-${randomUUID()}.sqlite`);
const seed = new DatabaseSync(dbPath);
seed.exec(`CREATE TABLE rooms (id INTEGER PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL);
CREATE TABLE bookings (id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL, owner TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL, cancelled_at TEXT);
INSERT INTO rooms VALUES (1, 'Phòng Sen', 6);
INSERT INTO bookings VALUES (1, 1, 'Nam', 'Lịch hiện tại', '2026-12-14', '09:00', '10:00', NULL);
INSERT INTO bookings VALUES (2, 1, 'Hà', 'Lịch đã hủy', '2026-12-14', '10:00', '11:00', '2026-12-10T00:00:00.000Z');`);
seed.close();
const serverPath = fileURLToPath(new URL('../app/server/index.js', import.meta.url));
const child = spawn(process.execPath, [serverPath], {env: {...process.env, BOOKING_DB_PATH: dbPath, PORT: '5192'}, stdio: 'ignore'});
const results = [];
try {
  let ready = false;
  for (let i = 0; i < 60; i++) { try { await fetch('http://127.0.0.1:5192/api/rooms'); ready = true; break; } catch { await new Promise((r) => setTimeout(r, 150)); } }
  if (!ready) throw new Error('API did not start');
  const beforeRows = await (await fetch('http://127.0.0.1:5192/api/bookings')).json();
  if (beforeRows[0]?.roomName !== 'Phòng Sen') throw new Error('Booking response lost room name');
  const directPatch = await fetch('http://127.0.0.1:5192/api/rooms/1/retire', {method: 'PATCH'});
  const directBody = await directPatch.json();
  if (directPatch.status !== 200 || !directBody.retiredAt) throw new Error(`Direct PATCH failed: ${directPatch.status}`);
  results.push(`PATCH trực tiếp: HTTP ${directPatch.status}, retiredAt=${directBody.retiredAt}`);
  const afterReload = await fetch('http://127.0.0.1:5192/api/rooms');
  const activeRooms = await afterReload.json();
  if (activeRooms.some((room) => room.id === 1)) throw new Error('Retired room reappeared after refreshing room list');
  results.push(`Tải lại danh sách phòng: HTTP ${afterReload.status}, phòng đã ngừng không xuất hiện`);
  const attemptedBooking = await fetch('http://127.0.0.1:5192/api/bookings', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({roomId: 1, owner: 'Nam', title: 'Không được tạo', date: '2026-12-20', startTime: '09:00', endTime: '10:00'})});
  const bookingError = await attemptedBooking.json();
  if (attemptedBooking.status !== 409 || bookingError.error !== 'Phòng đã ngừng sử dụng, không thể đặt mới') throw new Error(`POST was not blocked correctly: ${attemptedBooking.status} ${JSON.stringify(bookingError)}`);
  results.push(`POST phòng đã ngừng: HTTP ${attemptedBooking.status}, ${bookingError.error}`);
  const verify = new DatabaseSync(dbPath);
  const counts = verify.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN cancelled_at IS NOT NULL THEN 1 ELSE 0 END) AS cancelled FROM bookings').get();
  if (counts.total !== 2 || counts.cancelled !== 1) throw new Error(`Booking data changed: ${JSON.stringify(counts)}`);
  const full = await (await fetch('http://127.0.0.1:5192/api/rooms?includeRetired=1')).json();
  if (!full[0]?.retiredAt) throw new Error('includeRetired response missing retiredAt');
  results.push(`Bảo toàn booking: ${counts.total} dòng, gồm ${counts.cancelled} dòng đã hủy; includeRetired trả retiredAt`);
  verify.close();
} finally {
  child.kill();
  await new Promise((resolve) => child.once('exit', resolve));
  rmSync(dbPath, {force: true});
}
console.log(results.join('\n'));






