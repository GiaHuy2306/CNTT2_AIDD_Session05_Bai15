import {useEffect, useState} from 'react';

const empty = {roomId: '', owner: 'Nam', title: '', date: '2026-12-16', startTime: '09:00', endTime: '10:00'};

export default function BookingForm({initialRoomId}) {
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState({...empty, roomId: initialRoomId ? String(initialRoomId) : empty.roomId});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/rooms')
      .then((response) => { if (!response.ok) throw new Error('Không tải được danh sách phòng'); return response.json(); })
      .then((data) => {
        if (!active) return;
        setRooms(data);
        setForm((current) => ({...current, roomId: data.some((room) => String(room.id) === String(initialRoomId)) ? String(initialRoomId) : (data[0] ? String(data[0].id) : '')}));
      })
      .catch((error) => { if (active) setMessage(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initialRoomId]);

  const field = (name) => ({value: form[name], onChange: (event) => setForm({...form, [name]: event.target.value})});

  const submit = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('/api/bookings', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(form)});
      const result = await response.json();
      setMessage(response.ok ? 'Đã đặt phòng' : result.error);
    } catch {
      setMessage('Không thể kết nối máy chủ. Vui lòng thử lại.');
    }
  };

  if (loading) return <p className="status-text">Đang tải danh sách phòng...</p>;
  if (!rooms.length) return <div className="empty-state"><p>Hiện không còn phòng họp nào có thể đặt.</p></div>;

  return (
    <form onSubmit={submit}>
      <label>Người đặt <input {...field('owner')} required /></label>
      <label>Phòng <select {...field('roomId')} required>{rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
      <label>Nội dung <input {...field('title')} required /></label>
      <label>Ngày <input type="date" {...field('date')} required /></label>
      <label>Từ <input type="time" {...field('startTime')} required /></label>
      <label>Đến <input type="time" {...field('endTime')} required /></label>
      <button type="submit">Đặt phòng</button>
      {message && <p className={message === 'Đã đặt phòng' ? 'success-text' : 'error-text'} role="status">{message}</p>}
    </form>
  );
}
