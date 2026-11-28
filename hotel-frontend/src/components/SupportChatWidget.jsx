import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { chatService } from '../services/chatService';
import { roomService } from '../services/roomService';
import './SupportChatWidget.css';

function getGuestSessionId() {
  let guestId = localStorage.getItem('gocheap_guest_chat_session');
  if (!guestId) {
    guestId = 'guest_' + Math.random().toString(36).substring(2, 9);
    localStorage.setItem('gocheap_guest_chat_session', guestId);
  }
  return guestId;
}

function getDefaultBotGreeting(name) {
  return [
    {
      id: 1,
      sender: 'BOT',
      text: `Xin chào ${name !== 'Khách vãng lai' ? name : 'bạn'}! 👋 Mình là Trợ lý ảo GoCheap. Bạn muốn tìm khách sạn ở thành phố nào hay cần hỗ trợ thông tin gì ạ?`,
      time: 'Vừa xong'
    }
  ];
}

function loadSavedMessages(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

export default function SupportChatWidget({ isAdmin = false }) {
  const navigate = useNavigate();
  const { user, userId } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState('bot');
  const [inputText, setInputText] = useState('');
  const [rooms, setRooms] = useState([]);
  const messagesEndRef = useRef(null);

  const userSession = useMemo(() => {
    const rawIdentifier = user?.email || userId || user?.name || user?.fullName;
    if (rawIdentifier) {
      const cleanId = String(rawIdentifier)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_');
      return {
        sessionId: 'user_' + cleanId,
        customerName: user?.name || user?.fullName || user?.email || 'Khách hàng'
      };
    }
    return {
      sessionId: getGuestSessionId(),
      customerName: 'Khách vãng lai'
    };
  }, [user, userId]);

  const { sessionId, customerName } = userSession;

  const [botMessages, setBotMessages] = useState(() =>
    loadSavedMessages(`gocheap_bot_msgs_${sessionId}`, getDefaultBotGreeting(customerName))
  );
  const [liveMessages, setLiveMessages] = useState(() =>
    loadSavedMessages(`gocheap_live_msgs_${sessionId}`, [])
  );

  const [conversations, setConversations] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  useEffect(() => {
    if (isAdmin) return;
    setBotMessages(
      loadSavedMessages(`gocheap_bot_msgs_${sessionId}`, getDefaultBotGreeting(customerName))
    );
    setLiveMessages(loadSavedMessages(`gocheap_live_msgs_${sessionId}`, []));
    setInputText('');
  }, [isAdmin, sessionId, customerName]);

  useEffect(() => {
    if (!isAdmin && sessionId && botMessages.length > 0) {
      try {
        localStorage.setItem(`gocheap_bot_msgs_${sessionId}`, JSON.stringify(botMessages));
      } catch {
        // ignore quota errors
      }
    }
  }, [botMessages, sessionId, isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      roomService
        .getAll()
        .then((data) => {
          if (Array.isArray(data)) setRooms(data);
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin || !sessionId || !isOpen) return;

    const fetchCustomerMessages = () => {
      chatService
        .getMessages(sessionId)
        .then((data) => {
          if (data && Array.isArray(data.messages)) {
            setLiveMessages(data.messages);
            try {
              localStorage.setItem(`gocheap_live_msgs_${sessionId}`, JSON.stringify(data.messages));
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {});
    };

    fetchCustomerMessages();
    const timer = setInterval(fetchCustomerMessages, 3000);
    return () => clearInterval(timer);
  }, [isAdmin, sessionId, isOpen, mode]);

  useEffect(() => {
    if (!isAdmin) return;

    const fetchAdminConversations = () => {
      chatService
        .getConversations()
        .then((data) => {
          if (Array.isArray(data)) {
            setConversations(data);
            setSelectedSessionId((prev) => (!prev && data.length > 0 ? data[0].sessionId : prev));
          }
        })
        .catch(() => {});
    };

    fetchAdminConversations();
    const timer = setInterval(fetchAdminConversations, 3000);
    return () => clearInterval(timer);
  }, [isAdmin]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [botMessages, liveMessages, conversations, isOpen, mode]);

  const handleBotReply = (userQuestion) => {
    const q = userQuestion.toLowerCase();

    if (q.includes('admin') || q.includes('nhân viên') || q.includes('tư vấn viên')) {
      setMode('live');
      return;
    }

    if (q.includes('thanh toán') || q.includes('vnpay') || q.includes('hủy')) {
      setBotMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'BOT',
          text: '💳 GoCheap hỗ trợ thanh toán qua mã QR VNPAY hoặc Thanh toán trực tiếp tại khách sạn. Bạn có thể quản lý hoặc hủy đơn dễ dàng tại mục "Đơn đặt của tôi".',
          time: 'Vừa xong'
        }
      ]);
      return;
    }

    const cities = ['Cần Thơ', 'Đà Nẵng', 'Đà Lạt', 'Vũng Tàu', 'Hà Nội', 'Hồ Chí Minh'];
    const matchedCity = cities.find((c) => q.includes(c.toLowerCase()));

    if (matchedCity) {
      const filtered = rooms
        .filter((r) => r.city && r.city.toLowerCase().includes(matchedCity.toLowerCase()))
        .slice(0, 3);

      setBotMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'BOT',
          text:
            filtered.length > 0
              ? `🏨 Dưới đây là các khách sạn nổi bật tại ${matchedCity} đang còn phòng:`
              : `Hiện tại mình chưa tìm thấy phòng trống tại ${matchedCity}. Bạn có thể nhắn trực tiếp cho Admin nhé!`,
          rooms: filtered,
          time: 'Vừa xong'
        }
      ]);
      return;
    }

    if (q.includes('giá rẻ') || q.includes('tốt nhất') || q.includes('rẻ')) {
      const cheapest = [...rooms]
        .sort((a, b) => Number(a.price || 0) - Number(b.price || 0))
        .slice(0, 3);

      setBotMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'BOT',
          text: '💰 Đây là Top 3 khách sạn có mức giá ưu đãi nhất trên hệ thống:',
          rooms: cheapest,
          time: 'Vừa xong'
        }
      ]);
      return;
    }

    setBotMessages((prev) => [
      ...prev,
      {
        id: Date.now() + 1,
        sender: 'BOT',
        text: 'Mình có thể gợi ý phòng theo thành phố (Cần Thơ, Đà Nẵng, Đà Lạt, Vũng Tàu...) hoặc bạn hãy bấm sang tab "👨‍💼 Chat trực tiếp Admin" ở phía trên để gặp nhân viên hỗ trợ nhé!',
        time: 'Vừa xong'
      }
    ]);
  };

  const handleCustomerSend = async (customText) => {
    const textToSend = (customText !== undefined ? customText : inputText).trim();
    if (!textToSend) return;
    if (customText === undefined) setInputText('');

    if (mode === 'bot') {
      setBotMessages((prev) => [
        ...prev,
        { id: Date.now(), sender: 'CUSTOMER', text: textToSend, time: 'Vừa xong' }
      ]);
      setTimeout(() => handleBotReply(textToSend), 350);
    } else {
      try {
        const data = await chatService.sendMessage({
          sessionId,
          customerName,
          sender: 'CUSTOMER',
          text: textToSend
        });
        if (data && Array.isArray(data.messages)) {
          setLiveMessages(data.messages);
          localStorage.setItem(`gocheap_live_msgs_${sessionId}`, JSON.stringify(data.messages));
        }
      } catch {
        // ignore transient send error
      }
    }
  };

  const handleAdminSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedSessionId) return;
    const text = inputText.trim();
    setInputText('');

    try {
      await chatService.sendMessage({
        sessionId: selectedSessionId,
        sender: 'ADMIN',
        text
      });
      const data = await chatService.getConversations();
      if (Array.isArray(data)) setConversations(data);
    } catch {
      // ignore transient error
    }
  };

  const handleSelectConversation = (sessId) => {
    setSelectedSessionId(sessId);
    chatService.markAsRead(sessId).catch(() => {});
  };

  if (isAdmin) {
    const totalUnread = conversations.reduce((sum, c) => sum + Number(c.unreadForAdmin || 0), 0);
    const activeConv = conversations.find((c) => c.sessionId === selectedSessionId);

    return (
      <>
        <button type="button" className="gocheap-chat-launcher" onClick={() => setIsOpen(!isOpen)}>
          💬 Hộp thư Hỗ trợ Khách hàng
          {totalUnread > 0 && <span className="chat-unread-badge">{totalUnread} mới</span>}
        </button>

        {isOpen && (
          <div className="admin-chat-window">
            <div className="chat-win-header">
              <div className="chat-win-title">
                <strong>👨‍💼 Trung tâm Hỗ trợ Trực tuyến (Admin)</strong>
                <span>Trả lời tin nhắn trực tiếp của từng tài khoản khách hàng</span>
              </div>
              <button type="button" className="chat-close-btn" onClick={() => setIsOpen(false)}>
                ✕
              </button>
            </div>

            <div className="admin-chat-layout">
              <div className="admin-chat-sidebar">
                {conversations.length === 0 ? (
                  <div style={{ padding: '20px 12px', fontSize: '12px', color: '#64748b', textAlign: 'center' }}>
                    Chưa có khách hàng nào nhắn tin.
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.sessionId}
                      className={`admin-conv-item ${conv.sessionId === selectedSessionId ? 'active' : ''}`}
                      onClick={() => handleSelectConversation(conv.sessionId)}
                    >
                      <div className="admin-conv-top">
                        <span>{conv.customerName}</span>
                        {conv.unreadForAdmin > 0 && (
                          <span className="chat-unread-badge">{conv.unreadForAdmin}</span>
                        )}
                      </div>
                      <div className="admin-conv-sub">{conv.lastMessage || 'Bắt đầu trò chuyện'}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="admin-chat-main">
                <div className="chat-win-body">
                  {!activeConv ? (
                    <div style={{ margin: 'auto', color: '#94a3b8', fontSize: '13px' }}>
                      Chọn một khách hàng bên trái để trả lời
                    </div>
                  ) : (
                    activeConv.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`chat-bubble-row ${m.sender === 'ADMIN' ? 'user' : 'bot'}`}
                      >
                        <div className="chat-bubble">{m.text}</div>
                        <span className="chat-time">
                          {m.sender === 'ADMIN' ? 'Admin' : activeConv.customerName} • {m.time}
                        </span>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {activeConv && (
                  <form className="chat-win-footer" onSubmit={handleAdminSend}>
                    <input
                      type="text"
                      placeholder={`Trả lời ${activeConv.customerName}...`}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                    />
                    <button type="submit">Gửi</button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const currentMessages = mode === 'bot' ? botMessages : liveMessages;

  return (
    <>
      <button type="button" className="gocheap-chat-launcher" onClick={() => setIsOpen(!isOpen)}>
        💬 Tư vấn & Hỗ trợ 24/7
      </button>

      {isOpen && (
        <div className="gocheap-chat-window">
          <div className="chat-win-header">
            <div className="chat-win-title">
              <strong>🏨 Hỗ trợ Đặt phòng GoCheap</strong>
              <span>
                {mode === 'bot' ? '🟢 Trợ lý ảo tự động trả lời ngay' : '🟢 Đang kết nối Admin'}
              </span>
            </div>
            <button type="button" className="chat-close-btn" onClick={() => setIsOpen(false)}>
              ✕
            </button>
          </div>

          <div className="chat-mode-switch">
            <button
              type="button"
              className={`chat-mode-btn ${mode === 'bot' ? 'active' : ''}`}
              onClick={() => setMode('bot')}
            >
              🤖 Trợ lý tự động
            </button>
            <button
              type="button"
              className={`chat-mode-btn ${mode === 'live' ? 'active' : ''}`}
              onClick={() => setMode('live')}
            >
              👨‍💼 Chat trực tiếp Admin
            </button>
          </div>

          <div className="chat-win-body">
            {mode === 'live' && liveMessages.length === 0 && (
              <div className="chat-bubble-row admin">
                <div className="chat-bubble">
                  👋 Chào <strong>{customerName}</strong>! Bạn hãy để lại lời nhắn bên dưới, Quản trị viên sẽ phản hồi trực tiếp cho tài khoản của bạn tại đây nhé.
                </div>
              </div>
            )}

            {currentMessages.map((m) => (
              <div
                key={m.id}
                className={`chat-bubble-row ${
                  m.sender === 'CUSTOMER' ? 'user' : m.sender === 'ADMIN' ? 'admin' : 'bot'
                }`}
              >
                <div className="chat-bubble">{m.text}</div>

                {m.rooms && m.rooms.length > 0 && (
                  <div className="bot-room-list">
                    {m.rooms.map((r) => (
                      <div className="bot-room-card" key={r.id}>
                        <img
                          src={r.imageUrl || 'https://via.placeholder.com/60x45?text=Hotel'}
                          alt={r.name}
                        />
                        <div className="bot-room-info">
                          <h5>{r.name}</h5>
                          <p>{Number(r.price || 0).toLocaleString('vi-VN')} đ/đêm</p>
                        </div>
                        <button
                          type="button"
                          className="bot-room-btn"
                          onClick={() => {
                            setIsOpen(false);
                            navigate(`/rooms/${r.id}`);
                          }}
                        >
                          Xem
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <span className="chat-time">
                  {m.sender === 'ADMIN' ? '👨‍💼 Admin • ' : ''}
                  {m.time}
                </span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {mode === 'bot' && (
            <div className="chat-quick-chips">
              <button type="button" className="chat-Quick-chip" onClick={() => handleCustomerSend('Phòng tại Cần Thơ')}>
                🏨 Cần Thơ
              </button>
              <button type="button" className="chat-Quick-chip" onClick={() => handleCustomerSend('Phòng tại Đà Nẵng')}>
                🌊 Đà Nẵng
              </button>
              <button type="button" className="chat-Quick-chip" onClick={() => handleCustomerSend('Phòng giá rẻ nhất')}>
                💰 Giá tốt nhất
              </button>
              <button type="button" className="chat-Quick-chip" onClick={() => handleCustomerSend('Hướng dẫn thanh toán')}>
                💳 Thanh toán
              </button>
              <button type="button" className="chat-Quick-chip" onClick={() => setMode('live')}>
                👨‍💼 Gặp Admin
              </button>
            </div>
          )}

          <form
            className="chat-win-footer"
            onSubmit={(e) => {
              e.preventDefault();
              handleCustomerSend();
            }}
          >
            <input
              type="text"
              placeholder={
                mode === 'bot'
                  ? 'Nhập tên thành phố (VD: Cần Thơ, Đà Lạt)...'
                  : 'Nhập tin nhắn gửi cho Admin...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button type="submit">Gửi</button>
          </form>
        </div>
      )}
    </>
  );
}
