import { useState, useEffect, useRef, useCallback } from 'react';
import {
  fetchSettings,
  updateSettings,
  fetchDefaults,
  addDefault,
  updateDefault,
  deleteDefault,
  fetchCategories,
  addCategory,
  updateCategory,
  deleteCategory,
  searchProducts,
  fetchCurrentRound,
  fetchMembers,
  addMember,
  updateMember,
  deleteMember,
} from '../../services/api';
import Header from '../common/Header';
import './SettingsPage.css';

export default function SettingsPage() {
  const [defaults, setDefaults] = useState([]);
  const [categories, setCategories] = useState([]);
  const [memberCount, setMemberCount] = useState(1);
  const [newCategory, setNewCategory] = useState('');
  const [editingCat, setEditingCat] = useState(null);
  const [editCatName, setEditCatName] = useState('');
  const [members, setMembers] = useState([]);
  const [newMemberName, setNewMemberName] = useState('');
  const [editingMember, setEditingMember] = useState(null);
  const [editMemberName, setEditMemberName] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // 검색 관련
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [addingId, setAddingId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');

  const toastTimer = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(async () => {
    try {
      const [s, d, c, m] = await Promise.all([
        fetchSettings(),
        fetchDefaults(),
        fetchCategories(),
        fetchMembers(),
      ]);
      setDefaults(d);
      setCategories(c);
      setMembers(m);
      setMemberCount(s?.total_members || 1);
    } catch {
      showToast('데이터를 불러오지 못했어요', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /* ---- 인원 설정 저장 ---- */
  const handleSaveMemberCount = async () => {
    try {
      await updateSettings({ total_members: memberCount });
      showToast('인원 설정이 저장되었어요!');
    } catch (e) {
      showToast('저장 실패: ' + e.message, 'error');
    }
  };

  /* ---- 고정 간식: 검색 ---- */
  const handleSearchDefault = async () => {
    const keyword = searchKeyword.trim();
    if (!keyword) return;
    setSearching(true);
    setShowResults(true);
    try {
      const results = await searchProducts(keyword);
      setSearchResults(results);
      if (results.length === 0) {
        showToast('검색 결과가 없어요. 다른 키워드로 시도해보세요!', 'error');
      }
    } catch (e) {
      showToast('검색 실패: ' + e.message, 'error');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectDefault = async (product) => {
    setAddingId(product.product_id);
    try {
      await addDefault({
        coupang_url: product.link || '',
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        category_id: selectedCategory || null,
      });
      // 현재 라운드에도 동기화
      await syncDefaultsToRound();
      await loadData();
      showToast(`"${product.name}" 고정 간식에 추가!`);
      setShowResults(false);
      setSearchResults([]);
      setSearchKeyword('');
    } catch (e) {
      showToast('추가 실패: ' + e.message, 'error');
    } finally {
      setAddingId(null);
    }
  };

  const handleUpdateDefaultCategory = async (id, categoryId) => {
    try {
      await updateDefault(id, { category_id: categoryId || null });
      await loadData();
    } catch (e) {
      showToast('카테고리 변경 실패: ' + e.message, 'error');
    }
  };

  const handleDeleteDefault = async (id) => {
    if (!window.confirm('이 고정 간식을 삭제할까요?')) return;
    try {
      await deleteDefault(id);
      await syncDefaultsToRound();
      await loadData();
      showToast('삭제 완료! 주문 목록에서도 제거됩니다.');
    } catch (e) {
      showToast('삭제 실패: ' + e.message, 'error');
    }
  };

  // 고정 간식을 현재 라운드에 동기화하는 API 호출
  const syncDefaultsToRound = async () => {
    try {
      const round = await fetchCurrentRound();
      if (round?.id) {
        await fetch('/api/rounds/' + round.id + '/sync-defaults', { method: 'POST' });
        showToast('고정 간식이 주문 목록에 반영되었어요!');
      }
    } catch {
      showToast('동기화 실패', 'error');
    }
  };

  /* ---- 멤버 관리 ---- */
  const handleAddMember = async () => {
    const name = newMemberName.trim();
    if (!name) return;
    try {
      await addMember(name);
      setNewMemberName('');
      await loadData();
      showToast('멤버 추가 완료!');
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const handleDeleteMember = async (id) => {
    if (!window.confirm('이 멤버를 삭제할까요?')) return;
    try {
      await deleteMember(id);
      await loadData();
      showToast('삭제 완료');
    } catch (e) {
      showToast('삭제 실패: ' + e.message, 'error');
    }
  };

  const handleStartEditMember = (member) => {
    setEditingMember(member.id);
    setEditMemberName(member.name);
  };

  const handleSaveMember = async (id) => {
    const name = editMemberName.trim();
    if (!name) return;
    try {
      await updateMember(id, name);
      setEditingMember(null);
      await loadData();
      showToast('수정 완료!');
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  /* ---- 카테고리 ---- */
  const handleAddCategory = async () => {
    const name = newCategory.trim();
    if (!name) return;
    try {
      await addCategory({ name });
      setNewCategory('');
      await loadData();
      showToast('카테고리 추가 완료!');
    } catch (e) {
      showToast('추가 실패: ' + e.message, 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('이 카테고리를 삭제할까요? 해당 간식은 "기타"로 이동됩니다.')) return;
    try {
      await deleteCategory(id);
      await loadData();
      showToast('삭제 완료');
    } catch (e) {
      showToast('삭제 실패: ' + e.message, 'error');
    }
  };

  const handleStartEditCategory = (cat) => {
    setEditingCat(cat.id);
    setEditCatName(cat.name);
  };

  const handleSaveCategory = async (id) => {
    const name = editCatName.trim();
    if (!name) return;
    try {
      await updateCategory(id, { name });
      setEditingCat(null);
      await loadData();
      showToast('수정 완료!');
    } catch (e) {
      showToast('수정 실패: ' + e.message, 'error');
    }
  };

  const formatWon = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';

  if (loading) {
    return (
      <div className="settings-page">
        <Header />
        <div className="settings-page__inner">
          <h1 className="settings-page__title">설정</h1>
          <p style={{ textAlign: 'center', color: '#A08070' }}>불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-page">
      <Header />
      <div className="settings-page__inner">
        <h1 className="settings-page__title">설정</h1>

        {/* ===== 인원 설정 ===== */}
        <div className="settings-section">
          <h2 className="settings-section__title">인원 설정</h2>
          <div className="settings-field">
            <span className="settings-field__label">전체 사원 수</span>
            <input
              className="settings-field__input"
              type="number"
              min={1}
              value={memberCount}
              onChange={(e) => setMemberCount(parseInt(e.target.value) || 1)}
            />
          </div>
          <div className="budget-display">
            총 예산: {formatWon(memberCount * 25000)} (1인당 25,000원 × {memberCount}명)
          </div>
          <button className="settings-section__save-btn" onClick={handleSaveMemberCount}>
            인원 설정 저장
          </button>
        </div>

        {/* ===== 멤버 관리 ===== */}
        <div className="settings-section">
          <h2 className="settings-section__title">멤버 관리</h2>
          <p className="default-items__note">
            등록된 멤버는 진입 화면에 버튼으로 표시돼요.
          </p>
          <div className="settings-link-wrap">
            <input
              className="settings-link-input"
              type="text"
              placeholder="새 멤버 이름"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
            />
            <button
              className="settings-add-btn"
              onClick={handleAddMember}
              disabled={!newMemberName.trim()}
            >
              추가
            </button>
          </div>
          {members.map((m) => (
            <div key={m.id} className="category-row">
              {editingMember === m.id ? (
                <>
                  <input
                    className="category-row__edit-input"
                    value={editMemberName}
                    onChange={(e) => setEditMemberName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveMember(m.id)}
                    autoFocus
                  />
                  <button className="category-row__btn" onClick={() => handleSaveMember(m.id)}>저장</button>
                  <button className="category-row__btn" onClick={() => setEditingMember(null)}>취소</button>
                </>
              ) : (
                <>
                  <span className="category-row__name">{m.name}</span>
                  <button className="category-row__btn" onClick={() => handleStartEditMember(m)}>수정</button>
                  <button className="category-row__btn category-row__btn--delete" onClick={() => handleDeleteMember(m.id)}>삭제</button>
                </>
              )}
            </div>
          ))}
        </div>

        {/* ===== 고정 간식 관리 ===== */}
        <div className="settings-section">
          <h2 className="settings-section__title">고정 간식 관리</h2>
          <p className="default-items__note">
            매달 자동 포함되는 간식이에요. 추가/삭제 시 주문 목록에 바로 반영됩니다.
          </p>

          {/* 검색 + 카테고리 선택 */}
          <div className="settings-link-wrap">
            <input
              className="settings-link-input"
              type="text"
              placeholder="고정 간식을 검색해보세요 (예: 생수, 믹스커피)"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearchDefault()}
              disabled={searching}
            />
            <select
              className="settings-category-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">카테고리 선택</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <button
              className="settings-add-btn"
              onClick={handleSearchDefault}
              disabled={searching || !searchKeyword.trim()}
            >
              {searching ? '검색 중...' : '검색'}
            </button>
          </div>

          {/* 검색 결과 */}
          {showResults && (
            <div className="settings-search-results">
              {searching ? (
                <div className="settings-search-results__loading">냠냠 찾는 중...</div>
              ) : searchResults.length === 0 ? (
                <div className="settings-search-results__empty">검색 결과가 없어요 😢</div>
              ) : (
                <>
                  <div className="settings-search-results__header">
                    <span>검색 결과 — 클릭하면 고정 간식에 추가돼요!</span>
                    <button className="settings-search-results__close" onClick={() => { setShowResults(false); setSearchResults([]); }}>닫기</button>
                  </div>
                  {searchResults.map((product) => (
                    <div
                      key={product.product_id}
                      className={`settings-search-result ${addingId === product.product_id ? 'settings-search-result--adding' : ''}`}
                      onClick={() => addingId ? null : handleSelectDefault(product)}
                    >
                      <img
                        className="settings-search-result__img"
                        src={product.image_url}
                        alt={product.name}
                        onError={(e) => { e.target.src = '/images/hamsters/hamster-chips.png'; }}
                      />
                      <div className="settings-search-result__info">
                        <span className="settings-search-result__name">{product.name}</span>
                        <span className="settings-search-result__price">{formatWon(product.price)}</span>
                        <span className="settings-search-result__mall">{product.mall_name}</span>
                      </div>
                      <div className="settings-search-result__action">
                        {addingId === product.product_id ? '추가 중...' : '+ 추가'}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* 등록된 고정 간식 목록 */}
          {defaults.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#A08070', fontSize: 14, marginTop: 16 }}>
              등록된 고정 간식이 없어요
            </p>
          ) : (
            <div style={{ marginTop: 16 }}>
              {defaults.map((item) => (
                <div key={item.id} className="default-item-row">
                  {item.image_url && (
                    <img
                      className="default-item-row__img"
                      src={item.image_url}
                      alt={item.name}
                      onError={(e) => { e.target.src = '/images/hamsters/hamster-chips.png'; }}
                    />
                  )}
                  <div className="default-item-row__info">
                    <div className="default-item-row__name">{item.name}</div>
                    <span className="default-item-row__price">{formatWon(item.price)}</span>
                  </div>
                  <select
                    className="default-item-row__category-select"
                    value={item.category_id || ''}
                    onChange={(e) => handleUpdateDefaultCategory(item.id, e.target.value)}
                  >
                    <option value="">카테고리</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                  <button
                    className="settings-delete-btn"
                    onClick={() => handleDeleteDefault(item.id)}
                  >
                    삭제
                  </button>
                </div>
              ))}
            </div>
          )}
          <button className="settings-section__save-btn" onClick={syncDefaultsToRound}>
            고정 간식 저장 (주문에 반영)
          </button>
        </div>

        {/* ===== 카테고리 관리 ===== */}
        <div className="settings-section">
          <h2 className="settings-section__title">카테고리 관리</h2>
          <div className="settings-link-wrap">
            <input
              className="settings-link-input"
              type="text"
              placeholder="새 카테고리 이름"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
            />
            <button
              className="settings-add-btn"
              onClick={handleAddCategory}
              disabled={!newCategory.trim()}
            >
              추가
            </button>
          </div>
          {categories.map((cat) => (
            <div key={cat.id} className="category-row">
              {editingCat === cat.id ? (
                <>
                  <input
                    className="category-row__edit-input"
                    value={editCatName}
                    onChange={(e) => setEditCatName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveCategory(cat.id)}
                    autoFocus
                  />
                  <button className="category-row__btn" onClick={() => handleSaveCategory(cat.id)}>저장</button>
                  <button className="category-row__btn" onClick={() => setEditingCat(null)}>취소</button>
                </>
              ) : (
                <>
                  <span className="category-row__name">{cat.name}</span>
                  <button className="category-row__btn" onClick={() => handleStartEditCategory(cat)}>수정</button>
                  <button className="category-row__btn category-row__btn--delete" onClick={() => handleDeleteCategory(cat.id)}>삭제</button>
                </>
              )}
            </div>
          ))}
          <button className="settings-section__save-btn" onClick={() => showToast('카테고리가 저장되었어요!')}>
            카테고리 저장
          </button>
        </div>
      </div>

      {toast && (
        <div className={`settings-toast settings-toast--${toast.type}`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
