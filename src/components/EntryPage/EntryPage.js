import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../contexts/UserContext';
import { fetchMembers, addMember } from '../../services/api';
import './EntryPage.css';

const MARQUEE_TEXT =
  '\u{1F439} 냠냠타임 시작! \u2726 맛있는 거 잔뜩 담자 \u2726 이번 달 간식 타임 \u{1F36A} \u{1F439} 냠냠타임 시작! \u2726 맛있는 거 잔뜩 담자 \u2726 이번 달 간식 타임 \u{1F36A}';

export default function EntryPage() {
  const [customName, setCustomName] = useState('');
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  const { login } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    fetchMembers()
      .then((data) => setMembers(data))
      .catch(() => {});
  }, []);

  const handleSelect = (name, admin = false) => {
    login(name, admin);
    navigate(admin ? '/admin/order' : '/order');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = customName.trim();
    if (!name) return;
    setError('');

    // 이미 등록된 이름인지 확인
    const exists = members.some((m) => m.name === name);
    if (!exists) {
      try {
        await addMember(name);
      } catch (err) {
        if (err.message.includes('이미 등록된')) {
          setError('이미 등록된 이름이에요!');
          return;
        }
      }
    }
    handleSelect(name);
  };

  return (
    <div className="entry-page">
      {/* Marquee */}
      <div className="entry-marquee">
        <span className="entry-marquee__inner">{MARQUEE_TEXT}</span>
      </div>

      {/* Hamster decorations */}
      <img src="/images/hamsters/hamster-pineapple.png" alt="" className="entry-deco entry-deco--left-top" />
      <img src="/images/hamsters/hamster-chips.png" alt="" className="entry-deco entry-deco--left-bottom" />
      <img src="/images/hamsters/hamster-strawberry.png" alt="" className="entry-deco entry-deco--right-top" />
      <img src="/images/hamsters/hamster-ramen.png" alt="" className="entry-deco entry-deco--right-bottom" />
      <img src="/images/hamsters/hamster-hashbrown.png" alt="" className="entry-deco entry-deco--center-bottom" />

      <div className="entry-content">
        {/* Title — 로고 없이 텍스트만 */}
        <h1 className="entry-title">냠냠타임</h1>
        <p className="entry-subtitle">Yum Yum Time! {'\u{1F439}'}</p>

        {/* Registered Members */}
        {members.length > 0 && (
          <div className="entry-names">
            {members.map((m) => (
              <button
                key={m.id}
                className="entry-name-btn"
                onClick={() => handleSelect(m.name)}
              >
                {m.name}
              </button>
            ))}
          </div>
        )}

        {/* Admin Button */}
        <div className="entry-names">
          <button
            className="entry-admin-btn"
            onClick={() => handleSelect('관리자', true)}
          >
            {'\u{1F451}'} 관리자
          </button>
        </div>

        {/* Divider */}
        <div className="entry-divider">또는 이름 입력</div>

        {/* Custom Name Input */}
        <form className="entry-input-row" onSubmit={handleSubmit}>
          <input
            type="text"
            className="entry-input"
            placeholder="이름을 입력하세요..."
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            maxLength={20}
          />
          <button
            type="submit"
            className="entry-submit-btn"
            disabled={!customName.trim()}
          >
            입장
          </button>
        </form>
        {error && <p className="entry-error">{error}</p>}
      </div>
    </div>
  );
}
