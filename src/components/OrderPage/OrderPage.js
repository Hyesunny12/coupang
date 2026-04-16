import { useState, useEffect, useCallback, useRef } from 'react';
import { useUser } from '../../contexts/UserContext';
import {
  fetchCurrentRound,
  fetchItems,
  fetchSettings,
  promoteItem,
  updateRoundStatus,
} from '../../services/api';
import Header from '../common/Header';
import './OrderPage.css';

const STATUS_LABELS = {
  open: '모집중',
  closed: '마감',
  ordered: '주문완료',
};

export default function OrderPage() {
  const { isAdmin } = useUser();

  const [round, setRound] = useState(null);
  const [items, setItems] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const toastTimer = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(async () => {
    try {
      const [roundData, settingsData] = await Promise.all([
        fetchCurrentRound(),
        fetchSettings(),
      ]);
      setRound(roundData);
      setSettings(settingsData);

      if (roundData?.id) {
        const itemsData = await fetchItems(roundData.id);
        setItems(itemsData);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /* ---- Promote ---- */
  const handlePromote = async (id) => {
    try {
      await promoteItem(id);
      await loadData();
      showToast('주문에 추가되었어요!');
    } catch (e) {
      showToast('추가 실패: ' + e.message, 'error');
    }
  };

  /* ---- Complete order ---- */
  const handleComplete = async () => {
    if (!window.confirm('주문 완료 처리할까요?')) return;
    try {
      await updateRoundStatus(round.id, 'ordered');
      await loadData();
      showToast('주문 완료!');
    } catch (e) {
      showToast('상태 변경 실패: ' + e.message, 'error');
    }
  };

  /* ---- Computed ---- */
  const confirmedItems = items.filter((i) => i.type !== 'extra');
  const extraItems = items.filter((i) => i.type === 'extra');

  const memberCount = settings?.total_members || 1;
  const totalBudget = 25000 * memberCount;
  const confirmedCost = confirmedItems.reduce(
    (sum, i) => sum + (i.price || 0) * (i.quantity || i.order_count || 1),
    0
  );
  const remaining = totalBudget - confirmedCost;
  const isOver = remaining < 0;

  const formatWon = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';

  const status = round?.status || 'open';
  const statusLabel = STATUS_LABELS[status] || status;

  const statusClass =
    status === 'ordered'
      ? 'order-status-badge--ordered'
      : status === 'closed'
        ? 'order-status-badge--closed'
        : 'order-status-badge--open';

  if (loading) {
    return (
      <div className="order-page">
        <Header />
        <div className="order-page__inner">
          <h1 className="order-page__title">주문 관리</h1>
          <p style={{ textAlign: 'center', color: '#A08070' }}>불러오는 중...</p>
        </div>
      </div>
    );
  }

  const renderTable = (list, showPromote = false) => (
    <div style={{ overflowX: 'auto' }}>
      <table className="order-table">
        <thead>
          <tr>
            <th></th>
            <th>상품명</th>
            <th>가격</th>
            <th>수량</th>
            <th>등록자</th>
            <th>링크</th>
            {showPromote && isAdmin && <th></th>}
          </tr>
        </thead>
        <tbody>
          {list.map((item) => (
            <tr key={item.id}>
              <td>
                {item.image_url && (
                  <img
                    className="order-table__img"
                    src={item.image_url}
                    alt={item.name}
                  />
                )}
              </td>
              <td>
                <span className="order-table__name">{item.name}</span>
              </td>
              <td>
                <span className="order-table__price">
                  {formatWon(item.price)}
                </span>
              </td>
              <td>{item.quantity || item.order_count || 1}</td>
              <td>
                <span className="order-table__registerer">
                  {item.registered_by}
                </span>
              </td>
              <td>
                {(item.url || item.coupang_url) && (
                  <a
                    className="order-table__link"
                    href={item.url || item.coupang_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    쿠팡
                  </a>
                )}
              </td>
              {showPromote && isAdmin && (
                <td>
                  <button
                    className="order-promote-btn"
                    onClick={() => handlePromote(item.id)}
                  >
                    주문에 추가
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="order-page">
      <Header />
      <div className="order-page__inner">
        <h1 className="order-page__title">주문 관리</h1>

        {/* Status */}
        <div style={{ textAlign: 'center' }}>
          <span className={`order-status-badge ${statusClass}`}>
            {statusLabel}
          </span>
        </div>

        {/* Completed banner */}
        {status === 'ordered' && (
          <div className="order-completed-banner">
            <img
              className="order-completed-banner__img"
              src="/images/hamsters/hamster-strawberry.png"
              alt="complete hamster"
            />
            <span className="order-completed-banner__text">
              주문이 완료되었어요!
            </span>
          </div>
        )}

        {/* Budget summary */}
        <div className="order-budget">
          <div className="order-budget__card">
            <div className="order-budget__label">총 예산</div>
            <div className="order-budget__value">{formatWon(totalBudget)}</div>
          </div>
          <div className="order-budget__card">
            <div className="order-budget__label">확정 금액</div>
            <div className="order-budget__value">{formatWon(confirmedCost)}</div>
          </div>
          <div className="order-budget__card">
            <div className="order-budget__label">잔여 예산</div>
            <div
              className={`order-budget__value ${isOver ? 'order-budget__value--over' : 'order-budget__value--ok'}`}
            >
              {formatWon(remaining)}
            </div>
          </div>
        </div>

        {/* Confirmed items */}
        <div className="order-section">
          <h2 className="order-section__title">확정 간식</h2>
          {confirmedItems.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#A08070' }}>
              확정된 간식이 없어요
            </p>
          ) : (
            renderTable(confirmedItems)
          )}
        </div>

        {/* Extra items */}
        {extraItems.length > 0 && (
          <div className="order-section">
            <h2 className="order-section__title">추가 요청 간식</h2>
            {renderTable(extraItems, true)}
          </div>
        )}

        {/* Complete button (admin only) */}
        {isAdmin && status !== 'ordered' && (
          <button className="order-complete-btn" onClick={handleComplete}>
            주문 완료 처리
          </button>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className={`order-toast order-toast--${toast.type}`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
