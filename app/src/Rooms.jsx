import {useEffect, useState} from 'react';

export default function Rooms({onBookRoom}) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [retiringId, setRetiringId] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/rooms')
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách phòng');
        return response.json();
      })
      .then((data) => {
        if (active) {
          setRooms(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const retireRoom = async (room) => {
    setRetiringId(room.id);
    setError('');
    try {
      const response = await fetch(`/api/rooms/${room.id}/retire`, {method: 'PATCH'});
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Không thể ngừng sử dụng phòng');
      setRooms((current) => current.filter((item) => item.id !== room.id));
      setConfirmingId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setRetiringId(null);
    }
  };

  if (loading) {
    return <p className="status-text">Đang tải danh sách phòng...</p>;
  }

  if (error) {
    return <p className="error-text">{error}</p>;
  }

  return (
    <section aria-label="Danh sách phòng họp">
      {error && <p className="error-text" role="alert">{error}</p>}
      <p className="rooms-subtitle">Chọn phòng họp phù hợp và đặt lịch nhanh chóng</p>
      {rooms.length === 0 ? <div className="empty-state"><p>Hiện không còn phòng họp nào có thể đặt.</p></div> : <div className="room-grid">
        {rooms.map((room) => (
          <article key={room.id} className="room-card">
            <div className="room-card-info">
              <h2 className="room-name">{room.name}</h2>
              <p className="room-capacity">Sức chứa: {room.capacity} người</p>
            </div>
            <div className="room-actions">
              <button type="button" className="btn-primary" onClick={() => onBookRoom(room.id)}>Đặt phòng này</button>
              <button type="button" className="btn-secondary" disabled={retiringId === room.id} onClick={() => setConfirmingId(room.id)}>Ngừng dùng phòng</button>
            </div>
            {confirmingId === room.id && (
              <div className="retire-confirm" role="group" aria-label={`Xác nhận ngừng dùng ${room.name}`}>
                <p>Ngừng dùng phòng này? Phòng sẽ không thể đặt mới, nhưng toàn bộ lịch sử đặt phòng vẫn được giữ lại.</p>
                <div className="room-actions">
                  <button type="button" className="btn-primary" disabled={retiringId === room.id} onClick={() => retireRoom(room)}>
                    {retiringId === room.id ? 'Đang cập nhật…' : 'Chắc chắn ngừng'}
                  </button>
                  <button type="button" className="btn-secondary" disabled={retiringId === room.id} onClick={() => setConfirmingId(null)}>Giữ lại</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>}
    </section>
  );
}
