import { useState, useEffect, useCallback, useRef } from 'react';
import { useUser } from '../../contexts/UserContext';
import {
  fetchCurrentRound,
  fetchItems,
  fetchCategories,
  fetchSettings,
  searchProducts,
  addItem,
  updateItem,
  deleteItem,
  createRound,
} from '../../services/api';
import Header from '../common/Header';
import ItemCard from '../common/ItemCard';
import './MainPage.css';

const POLL_INTERVAL = 30000;

export default function MainPage() {
  const { userName } = useUser();

  const [round, setRound] = useState(null);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  // 검색 관련
  const [searchValue, setSearchValue] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [addingId, setAddingId] = useState(null);

  const errorTimer = useRef(null);

  const showError = (msg) => {
    setError(msg);
    if (errorTimer.current) clearTimeout(errorTimer.current);
    errorTimer.current = setTimeout(() => setError(''), 4000);
  };

  /* ---- Data fetching ---- */
  const loadData = useCallback(async () => {
    try {
      const [roundData, cats, settingsData] = await Promise.all([
        fetchCurrentRound(),
        fetchCategories(),
        fetchSettings(),
      ]);

      // 라운드 없으면 자동 생성
      let currentRound = roundData;
      if (!currentRound) {
        try {
          currentRound = await createRound({});
        } catch {
          // 이미 있거나 생성 실패 — 다시 조회
          currentRound = await fetchCurrentRound();
        }
      }

      setRound(currentRound);
      setCategories(cats);
      setSettings(settingsData);

      if (currentRound?.id) {
        const itemsData = await fetchItems(currentRound.id);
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
    const interval = setInterval(loadData, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [loadData]);

  /* ---- Search ---- */
  const handleSearch = async () => {
    const keyword = searchValue.trim();
    if (!keyword) return;
    setSearching(true);
    setShowResults(true);
    try {
      const results = await searchProducts(keyword);
      setSearchResults(results);
      if (results.length === 0) {
        showError('검색 결과가 없어요. 다른 키워드로 시도해보세요!');
      }
    } catch (e) {
      showError('검색 실패: ' + e.message);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  /* ---- 검색 결과에서 선택 → 등록 ---- */
  const handleSelectProduct = async (product) => {
    if (!round?.id) {
      showError('라운드가 없어요! 설정에서 라운드를 시작해주세요.');
      return;
    }
    setAddingId(product.product_id);
    try {
      await addItem(round.id, {
        coupang_url: product.link || '',
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        category_id: null,
        order_count: 1,
      });
      await loadData();
      // 선택 후 검색 결과 닫기 + 검색어 초기화
      setShowResults(false);
      setSearchResults([]);
      setSearchValue('');
    } catch (e) {
      showError('추가 실패: ' + e.message);
    } finally {
      setAddingId(null);
    }
  };

  /* ---- Item actions ---- */
  const handleUpdate = async (id, data) => {
    try {
      await updateItem(id, data);
      await loadData();
    } catch (e) {
      showError('수정 실패: ' + e.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('정말 삭제할까요?')) return;
    try {
      await deleteItem(id);
      await loadData();
    } catch (e) {
      showError('삭제 실패: ' + e.message);
    }
  };

  /* ---- Budget calc ---- */
  const memberCount = settings?.total_members || 1;
  const perPerson = 25000;
  const totalBudget = perPerson * memberCount;
  const defaultCost = items
    .filter((i) => i.type === 'default')
    .reduce((sum, i) => sum + (i.price || 0) * (i.order_count || 1), 0);
  const usedBudget = items
    .filter((i) => i.type !== 'extra')
    .reduce((sum, i) => sum + (i.price || 0) * (i.order_count || 1), 0);
  const remaining = totalBudget - usedBudget;
  const isOver = remaining < 0;
  const progressPct = Math.min((usedBudget / totalBudget) * 100, 100);

  // 내 예산 계산
  const distributable = totalBudget - defaultCost;
  const participantCount = memberCount; // TODO: 참여 인원으로 교체
  const myBudget = participantCount > 0 ? Math.floor(distributable / participantCount) : 0;
  const myUsed = items
    .filter((i) => i.registered_by === userName && i.type === 'confirmed')
    .reduce((sum, i) => sum + (i.price || 0) * (i.order_count || 1), 0);
  const myRemaining = myBudget - myUsed;
  const myOver = myRemaining < 0;

  /* ---- Filter items ---- */
  const defaultItems = items.filter((i) => i.type !== 'extra');
  const extraItems = items.filter((i) => i.type === 'extra');

  const filteredDefault =
    activeCategory === 'all'
      ? defaultItems
      : defaultItems.filter(
          (i) => String(i.category_id) === String(activeCategory)
        );

  const formatWon = (n) => Number(n).toLocaleString('ko-KR') + '원';

  /* ---- Loading ---- */
  if (loading) {
    return (
      <div className="main-page">
        <Header />
        <div className="loading-state">
          <img className="loading-state__img" src="/images/hamsters/hamster-chips.png" alt="loading" />
          <span className="loading-state__text">냠냠 가져오는 중...</span>
        </div>
      </div>
    );
  }

  if (!round) {
    return (
      <div className="main-page">
        <Header />
        <div className="loading-state">
          <img className="loading-state__img" src="/images/hamsters/hamster-chips.png" alt="loading" />
          <span className="loading-state__text">라운드 준비 중...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="main-page">
      <Header />

      {/* Budget Bars — sticky wrapper */}
      <div className="budget-sticky-wrap">
        <div className="budget-bar">
          <div className="budget-bar__stat">
            <span className="budget-bar__label">총 예산</span>
            <span className="budget-bar__value">{formatWon(totalBudget)}</span>
          </div>
          <div className="budget-bar__stat">
            <span className="budget-bar__label">사용</span>
            <span className={`budget-bar__value ${isOver ? 'budget-bar__value--over' : ''}`}>{formatWon(usedBudget)}</span>
          </div>
          <div className="budget-bar__stat">
            <span className="budget-bar__label">잔여</span>
            <span className={`budget-bar__value ${isOver ? 'budget-bar__value--over' : ''}`}>{formatWon(remaining)}</span>
          </div>
          <div className="budget-bar__progress-wrap">
            <div className="budget-bar__progress">
              <div
                className={`budget-bar__progress-fill ${isOver ? 'budget-bar__progress-fill--over' : ''}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="my-budget-bar">
        <span className="my-budget-bar__label">{userName}님의 몫</span>
        <div className="my-budget-bar__stats">
          <span className="my-budget-bar__stat">한도 <strong>{formatWon(myBudget)}</strong></span>
          <span className="my-budget-bar__stat">담은 금액 <strong>{formatWon(myUsed)}</strong></span>
          <span className={`my-budget-bar__stat ${myOver ? 'my-budget-bar__stat--over' : ''}`}>
            남은 금액 <strong>{formatWon(myRemaining)}</strong>
          </span>
        </div>
        {myOver && <span className="my-budget-bar__warn">몫을 초과했어요! 초과분은 추가 항목으로 들어가요.</span>}
        </div>
      </div>

      {/* Search Input */}
      <div className="link-input-area">
        <div className="link-input-wrap">
          <input
            className="link-input"
            type="text"
            placeholder="먹고 싶은 간식을 검색해보세요 (예: 초코파이, 새우깡)"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            disabled={searching}
          />
          <button
            className="link-submit-btn"
            onClick={handleSearch}
            disabled={searching || !searchValue.trim()}
          >
            {searching ? '검색 중...' : '검색'}
          </button>
        </div>

        {/* Search Results */}
        {showResults && (
          <div className="search-results">
            {searching ? (
              <div className="search-results__loading">
                <img src="/images/hamsters/hamster-chips.png" alt="searching" className="search-results__loading-img" />
                <span>냠냠 찾는 중...</span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="search-results__empty">검색 결과가 없어요 😢</div>
            ) : (
              <>
                <div className="search-results__header">
                  <span>검색 결과 ({searchResults.length}개) — 원하는 상품을 클릭하면 등록돼요!</span>
                  <button className="manual-cancel-btn" onClick={() => { setShowResults(false); setSearchResults([]); }}>닫기</button>
                </div>
                <div className="search-results__list">
                  {searchResults.map((product) => (
                    <div
                      key={product.product_id}
                      className={`search-result-card ${addingId === product.product_id ? 'search-result-card--adding' : ''}`}
                      onClick={() => addingId ? null : handleSelectProduct(product)}
                    >
                      <img
                        className="search-result-card__img"
                        src={product.image_url}
                        alt={product.name}
                        onError={(e) => { e.target.src = '/images/hamsters/hamster-chips.png'; }}
                      />
                      <div className="search-result-card__info">
                        <span className="search-result-card__name">{product.name}</span>
                        <span className="search-result-card__price">{formatWon(product.price)}</span>
                        <span className="search-result-card__mall">{product.mall_name}</span>
                      </div>
                      <div className="search-result-card__action">
                        {addingId === product.product_id ? '등록 중...' : '+ 담기'}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Empty state */}
      {items.length === 0 ? (
        <div className="empty-state">
          <img className="empty-state__img" src="/images/hamsters/hamster-ramen.png" alt="empty" />
          <span className="empty-state__text">아직 간식이 없어요! 위에서 검색해보세요</span>
        </div>
      ) : (
        <>
          {/* Category Tabs */}
          <div className="category-tabs">
            <button
              className={`category-tab ${activeCategory === 'all' ? 'category-tab--active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              전체
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={`category-tab ${String(activeCategory) === String(cat.id) ? 'category-tab--active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Items */}
          <div className="items-section">
            <h2 className="items-section__title">간식 목록</h2>
            <div className="items-grid">
              {filteredDefault.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  isOwner={item.registered_by === userName}
                  isAdmin={false}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                  categories={categories}
                />
              ))}
            </div>
          </div>

          {/* Extra Items */}
          {extraItems.length > 0 && (
            <>
              <hr className="extras-divider" />
              <div className="items-section">
                <h2 className="items-section__title">추가 항목 (몫 초과분)</h2>
                <div className="items-grid">
                  {extraItems.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      isOwner={item.registered_by === userName}
                      isAdmin={false}
                      onUpdate={handleUpdate}
                      onDelete={handleDelete}
                      categories={categories}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {error && <div className="error-toast">{error}</div>}
    </div>
  );
}
