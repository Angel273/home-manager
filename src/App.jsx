import React, { useState, useEffect } from 'react';
import { useApp } from './context/AppContext';
import Dashboard from './components/Dashboard';
import CalendarView from './components/CalendarView';
import InventoryView from './components/InventoryView';
import RecipeView from './components/RecipeView';
import ShoppingListView from './components/ShoppingListView';
import CategoriesView from './components/CategoriesView';

const App = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState(() => localStorage.getItem('hm_theme') || 'dark');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { t, language, setLanguage } = useApp();

  useEffect(() => {
    localStorage.setItem('hm_theme', theme);
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const toggleLanguage = () => {
    setLanguage(prev => (prev === 'en' ? 'es' : 'en'));
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} />;
      case 'calendar':
        return <CalendarView />;
      case 'inventory':
        return <InventoryView />;
      case 'recipes':
        return <RecipeView />;
      case 'shopping':
        return <ShoppingListView />;
      case 'categories':
        return <CategoriesView />;
      default:
        return <Dashboard setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className={`app-container ${theme === 'light' ? 'light-theme' : ''}`}>
      {/* Mobile Top Header */}
      <header className="app-mobile-header">
        <div className="sidebar-logo" style={{ margin: 0, paddingLeft: 0 }}>
          <span>Home Manager</span> 🏠
        </div>
        <button
          className="mobile-menu-toggle"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Toggle Menu"
        >
          ☰
        </button>
      </header>

      {/* Backdrop for mobile drawer */}
      {isMobileMenuOpen && (
        <div
          className="app-mobile-overlay"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Responsive Sidebar */}
      <aside className={`app-sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        {/* Mobile Header Inside Drawer */}
        <div className="sidebar-header-mobile">
          <div className="sidebar-logo" style={{ margin: 0, paddingLeft: 0 }}>
            <span>Home Manager</span> 🏠
          </div>
          <button
            className="mobile-menu-close"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Close Menu"
          >
            ✕
          </button>
        </div>

        {/* Desktop Header */}
        <div className="sidebar-logo desktop-only">
          <span>Home Manager</span> 🏠
        </div>

        <nav className="sidebar-menu">
          <button
            className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('dashboard');
              setIsMobileMenuOpen(false);
            }}
          >
            <span style={{ fontSize: '1.1rem' }}>🏠</span> {t('dashboard')}
          </button>
          <button
            className={`menu-item ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('calendar');
              setIsMobileMenuOpen(false);
            }}
          >
            <span style={{ fontSize: '1.1rem' }}>📅</span> {t('calendar')}
          </button>
          <button
            className={`menu-item ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('inventory');
              setIsMobileMenuOpen(false);
            }}
          >
            <span style={{ fontSize: '1.1rem' }}>📦</span> {t('inventory')}
          </button>
          <button
            className={`menu-item ${activeTab === 'recipes' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('recipes');
              setIsMobileMenuOpen(false);
            }}
          >
            <span style={{ fontSize: '1.1rem' }}>🍳</span> {t('recipes')}
          </button>
          <button
            className={`menu-item ${activeTab === 'shopping' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('shopping');
              setIsMobileMenuOpen(false);
            }}
          >
            <span style={{ fontSize: '1.1rem' }}>🛒</span> {t('shopping')}
          </button>
          <button
            className={`menu-item ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('categories');
              setIsMobileMenuOpen(false);
            }}
          >
            <span style={{ fontSize: '1.1rem' }}>🗂️</span> {t('categories')}
          </button>

          {/* Bilingual Language Switcher */}
          <button
            className="menu-item"
            onClick={toggleLanguage}
            style={{
              marginTop: 'auto',
              border: '1px solid var(--border-color)',
              background: 'rgba(255, 255, 255, 0.02)',
              color: 'var(--text-secondary)',
              fontWeight: '600',
              marginBottom: '8px'
            }}
          >
            🌐 {language === 'en' ? 'Español' : 'English'}
          </button>

          {/* Elegant Theme Toggle Button */}
          <button
            className="menu-item"
            onClick={toggleTheme}
            style={{
              border: '1px solid var(--border-color)',
              background: 'rgba(255, 255, 255, 0.02)',
              color: 'var(--text-secondary)',
              fontWeight: '600'
            }}
          >
            {theme === 'dark' ? t('solar_light') : t('solar_dark')}
          </button>
        </nav>
        <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
          <p>{t('version')}</p>
          <p>{t('copyright')}</p>
          <button
            onClick={() => {
              if (confirm(language === 'es' ? '¿Restablecer todos los datos al estado de fábrica?' : 'Reset all data to factory default?')) {
                localStorage.clear();
                window.location.reload();
              }
            }}
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--text-muted)',
              fontSize: '0.72rem',
              textDecoration: 'underline',
              cursor: 'pointer',
              marginTop: '4px',
              fontFamily: 'inherit'
            }}
          >
            {language === 'es' ? 'Restablecer Datos' : 'Reset Data'}
          </button>
        </div>
      </aside>

      {/* View Content Panel */}
      <main className="app-content">
        {renderActiveView()}
      </main>
    </div>
  );
};

export default App;
