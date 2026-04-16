import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../contexts/UserContext';
import { fetchCurrentRound, fetchParticipations } from '../../services/api';
import './EntryPage.css';

const MARQUEE_TEXT =
  '\u{1F439} 냠냠타임 시작! \u2726 맛있는 거 잔뜩 담자 \u2726 이번 달 간식 타임 \u{1F36A} \u{1F439} 냠냠타임 시작! \u2726 맛있는 거 잔뜩 담자 \u2726 이번 달 간식 타임 \u{1F36A}';

export default function EntryPage() {
  const [customName, setCustomName] = useState('');
  const [knownNames, setKnownNames] = useState([]);
  const { login } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    // Try to load existing participant names from current round
    fetchCurrentRound()
      .then((round) => fetchParticipations(round.id))
      .then((participations) => {
        const names = [...new Set(participations.map((p) => p.user_name))];
        setKnownNames(names);
      })
      .catch(() => {
        // No current round or API down -- that's fine
      });
  }, []);

  const handleSelect = (name, admin = false) => {
    login(name, admin);
    navigate(admin ? '/admin/order' : '/order');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = customName.trim();
    if (!name) return;
    handleSelect(name);
  };

  return (
    <div className="entry-page">
      {/* Marquee */}
      <div className="entry-marquee">
        <span className="entry-marquee__inner">{MARQUEE_TEXT}</span>
      </div>

      {/* Side hamster decorations */}
      <img
        src="/images/hamsters/hamster-pineapple.png"
        alt=""
        className="entry-deco entry-deco--left"
      />
      <img
        src="/images/hamsters/hamster-pineapple.png"
        alt=""
        className="entry-deco entry-deco--right"
      />

      <div className="entry-content">
        {/* Logo */}
        <img
          src="/images/hamsters/logo.png"
          alt="냠냠타임 로고"
          className="entry-logo"
        />

        {/* Title */}
        <h1 className="entry-title">냠냠타임</h1>
        <p className="entry-subtitle">Yum Yum Time! {'\u{1F439}'}</p>

        {/* Known Names */}
        {knownNames.length > 0 && (
          <div className="entry-names">
            {knownNames.map((name) => (
              <button
                key={name}
                className="entry-name-btn"
                onClick={() => handleSelect(name)}
              >
                {name}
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
      </div>
    </div>
  );
}
