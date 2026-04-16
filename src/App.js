import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { UserProvider } from './contexts/UserContext';
import EntryPage from './components/EntryPage/EntryPage';
import MainPage from './components/MainPage/MainPage';
import SettingsPage from './components/SettingsPage/SettingsPage';
import OrderPage from './components/OrderPage/OrderPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <Routes>
          <Route path="/" element={<EntryPage />} />
          <Route path="/order" element={<MainPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin/order" element={<OrderPage />} />
        </Routes>
      </UserProvider>
    </BrowserRouter>
  );
}

export default App;
