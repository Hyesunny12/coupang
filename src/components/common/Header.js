import { NavLink, useNavigate } from 'react-router-dom';
import { useUser } from '../../contexts/UserContext';
import './Header.css';

export default function Header() {
  const { userName, isAdmin, logout } = useUser();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `header__nav-link${isActive ? ' header__nav-link--active' : ''}`;

  return (
    <header className="header">
      <div className="header__left">
        <img
          src="/images/hamsters/logo.png"
          alt="냠냠타임"
          className="header__logo"
        />
        <span className="header__brand">냠냠타임</span>
      </div>

      <nav className="header__nav">
        <NavLink to="/order" className={linkClass}>
          {'\u{1F36A}'} 주문
        </NavLink>
        <NavLink to="/settings" className={linkClass}>
          {'\u2699\uFE0F'} 설정
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin/order" className={linkClass}>
            {'\u{1F4CB}'} 주문관리
          </NavLink>
        )}
      </nav>

      <div className="header__right">
        {userName && (
          <>
            <span className="header__user">
              {'\u{1F439}'} {userName}
            </span>
            <button className="header__logout" onClick={handleLogout}>
              나가기
            </button>
          </>
        )}
      </div>
    </header>
  );
}
