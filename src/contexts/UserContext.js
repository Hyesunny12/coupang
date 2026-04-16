import { createContext, useContext, useState, useEffect } from 'react';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [userName, setUserName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('nyamnyam_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUserName(parsed.userName || '');
        setIsAdmin(parsed.isAdmin || false);
      } catch {
        // ignore corrupted data
      }
    }
  }, []);

  const login = (name, admin = false) => {
    setUserName(name);
    setIsAdmin(admin);
    localStorage.setItem(
      'nyamnyam_user',
      JSON.stringify({ userName: name, isAdmin: admin })
    );
  };

  const logout = () => {
    setUserName('');
    setIsAdmin(false);
    localStorage.removeItem('nyamnyam_user');
  };

  return (
    <UserContext.Provider value={{ userName, isAdmin, login, logout }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}

export default UserContext;
