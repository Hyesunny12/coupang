import { useState, useRef, useCallback } from 'react';
import './ItemCard.css';

export default function ItemCard({
  item,
  isOwner,
  isAdmin,
  onDelete,
  onUpdate,
  onPromote,
  categories = [],
}) {
  const [qty, setQty] = useState(item.quantity || item.order_count || 1);
  const debounceRef = useRef(null);

  const debouncedUpdate = useCallback(
    (field, value) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        onUpdate?.(item.id, { [field]: value });
      }, 300);
    },
    [item.id, onUpdate]
  );

  const handleQtyChange = (delta) => {
    const next = Math.max(1, qty + delta);
    setQty(next);
    debouncedUpdate('quantity', next);
  };

  const handleCategoryChange = (e) => {
    onUpdate?.(item.id, { category_id: e.target.value || null });
  };

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString('ko-KR') + '원';

  const isExtra = item.type === 'extra';
  const isDefault = item.type === 'default';

  return (
    <div className="item-card">
      <div className="item-card__image-wrap">
        {item.image_url && (
          <img
            className="item-card__image"
            src={item.image_url}
            alt={item.name}
            loading="lazy"
          />
        )}
        {isDefault && (
          <span className="item-card__badge item-card__badge--default">
            고정
          </span>
        )}
        {isExtra && (
          <span className="item-card__badge item-card__badge--extra">추가</span>
        )}
      </div>

      <div className="item-card__body">
        <div className="item-card__name">{item.name}</div>
        <div className="item-card__price">{formatPrice(item.price)}</div>

        {item.registered_by && (
          <span className="item-card__registerer">{item.registered_by}</span>
        )}

        {categories.length > 0 && (
          <select
            className="item-card__category-select"
            value={item.category_id || ''}
            onChange={handleCategoryChange}
          >
            <option value="">카테고리 선택</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        <div className="item-card__quantity">
          <button
            className="item-card__qty-btn"
            onClick={() => handleQtyChange(-1)}
            disabled={qty <= 1}
          >
            -
          </button>
          <span className="item-card__qty-value">{qty}</span>
          <button
            className="item-card__qty-btn"
            onClick={() => handleQtyChange(1)}
          >
            +
          </button>
        </div>

        <div className="item-card__actions">
          {isOwner && (
            <>
              <button
                className="item-card__action-btn item-card__action-btn--delete"
                onClick={() => onDelete?.(item.id)}
              >
                삭제
              </button>
            </>
          )}
          {isAdmin && isExtra && onPromote && (
            <button
              className="item-card__action-btn item-card__action-btn--promote"
              onClick={() => onPromote?.(item.id)}
            >
              주문에 추가
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
