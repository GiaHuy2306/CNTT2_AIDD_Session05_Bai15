import {db} from './db.js';

console.table(db.prepare(`
  SELECT b.id, b.room_id AS roomId, r.name AS roomName, b.owner, b.title,
         b.date, b.start_time AS startTime, b.end_time AS endTime, b.cancelled_at AS cancelledAt
  FROM bookings b JOIN rooms r ON r.id = b.room_id ORDER BY b.id
`).all());
