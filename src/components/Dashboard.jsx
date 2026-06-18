import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getTodayString } from '../utils/db';
import Modal from './Modal';

const Dashboard = ({ setActiveTab }) => {
  const {
    mealCalendar,
    recipes,
    recipeIngredients,
    inventoryItems,
    shoppingListItems,
    cookMeal,
    undoCookMeal,
    adjustStock,
    generateShoppingList,
    t,
    language
  } = useApp();

  const [toasts, setToasts] = useState([]);
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  const addToast = (title, desc, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const today = getTodayString();
  const todayMeals = mealCalendar.filter(m => m.date === today);

  // Separate slot meals
  const breakfastMeal = todayMeals.find(m => m.meal_type === 'breakfast');
  const lunchMeal = todayMeals.find(m => m.meal_type === 'lunch');
  const dinnerMeal = todayMeals.find(m => m.meal_type === 'dinner');

  // Low stock calculation
  const lowStockItems = inventoryItems.filter(
    item => item.quantity_available <= item.minimum_quantity
  );

  // Statistics
  const stats = {
    mealsToday: todayMeals.length,
    cookedMeals: todayMeals.filter(m => m.cooked_status).length,
    lowStock: lowStockItems.length,
    shoppingCount: shoppingListItems.filter(s => !s.purchased_status).length,
    totalRecipes: recipes.length
  };

  const handleCook = (mealId) => {
    const res = cookMeal(mealId);
    if (res.success) {
      if (res.warnings && res.warnings.length > 0) {
        addToast(t('cooked_alerts'), `${res.warnings.length} ${t('ingredients_short')}`, 'warning');
      } else {
        addToast(t('meal_cooked'), t('inventory_updated'), 'success');
      }
    } else {
      addToast(t('error_cooking'), res.warnings[0] || 'Could not complete action.', 'danger');
    }
  };

  const handleUndoCook = (mealId) => {
    undoCookMeal(mealId);
    addToast(t('status_undone'), t('reverted_stock'), 'success');
  };

  const handleQuickRestock = (itemId, unit) => {
    const input = prompt(`${t('enter_qty')} (${unit}):`, '1');
    const amount = parseFloat(input);
    if (!isNaN(amount) && amount > 0) {
      adjustStock(itemId, amount, 'Quick restock from Dashboard');
      addToast(t('stock_adjusted'), `${t('added_qty')} (+${amount} ${unit})`, 'success');
    }
  };

  const handleQuickShoppingGenerate = () => {
    generateShoppingList();
    addToast(t('shopping_synced'), t('shopping_synced_desc'), 'success');
    setActiveTab('shopping');
  };

  const renderMealCard = (slotName, meal, slotClass) => {
    const localizedSlotName = slotName === 'Breakfast' ? (language === 'es' ? 'Desayuno' : 'Breakfast') :
                             slotName === 'Lunch' ? (language === 'es' ? 'Almuerzo' : 'Lunch') :
                             (language === 'es' ? 'Cena' : 'Dinner');

    if (!meal) {
      return (
        <div className="today-meal-card">
          <div className="today-meal-info">
            <span className={`badge ${slotClass} meal-slot-label`}>{localizedSlotName}</span>
            <div className="today-meal-details">
              <h4>{t('no_meal_planned')}</h4>
              <p>{t('click_to_plan')}</p>
            </div>
          </div>
          <button className="btn btn-secondary btn-small" onClick={() => setActiveTab('calendar')}>{t('plan')}</button>
        </div>
      );
    }

    const recipe = recipes.find(r => r.id === meal.recipe_id);
    if (!recipe) return null;

    return (
      <div className={`today-meal-card ${meal.cooked_status ? 'cooked' : ''}`}>
        <div className="today-meal-info">
          <span className={`badge ${slotClass} meal-slot-label`}>{localizedSlotName}</span>
          <div className="today-meal-details">
            <h4>{recipe.name}</h4>
            <p>{meal.servings_planned} {language === 'es' ? 'porciones planificadas' : 'planned servings'} • {t('prep_time_m')}: {recipe.prep_time}m</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-secondary btn-small"
            onClick={() => {
              // Assemble full ingredients with details
              const recipeIngs = recipeIngredients
                .filter(ri => ri.recipe_id === recipe.id)
                .map(ri => {
                  const inv = inventoryItems.find(ii => ii.id === ri.inventory_item_id);
                  return { ...ri, available: inv ? inv.quantity_available : 0 };
                });
              setSelectedRecipe({ ...recipe, ingredients: recipeIngs, plannedServings: meal.servings_planned });
            }}
          >
            {t('recipe')}
          </button>
          
          {meal.cooked_status ? (
            <button
              className="btn btn-secondary btn-small"
              onClick={() => handleUndoCook(meal.id)}
            >
              {t('undo')}
            </button>
          ) : (
            <button
              className="btn btn-success btn-small"
              onClick={() => handleCook(meal.id)}
            >
              {t('cooked')}
            </button>
          )}
        </div>
      </div>
    );
  };

  const formattedDate = new Date().toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div>
      <div className="view-header">
        <div className="view-title">
          <h1>{t('welcome_home')}</h1>
          <p>{t('dashboard_subtitle')}{formattedDate}.</p>
        </div>
      </div>

      {/* Quick Statistics Row */}
      <div className="quick-stats-row">
        <div className="glass-card stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <h3>{t('meals_today')}</h3>
            <p>{stats.cookedMeals} / {stats.mealsToday}</p>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon" style={{ color: stats.lowStock > 0 ? 'var(--warning-color)' : 'inherit' }}>⚠️</div>
          <div className="stat-info">
            <h3>{t('low_stock_alerts')}</h3>
            <p>{stats.lowStock}</p>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon">🛒</div>
          <div className="stat-info">
            <h3>{t('shopping_items')}</h3>
            <p>{stats.shoppingCount}</p>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon">🍳</div>
          <div className="stat-info">
            <h3>{t('total_recipes')}</h3>
            <p>{stats.totalRecipes}</p>
          </div>
        </div>
      </div>

      {/* Dashboard Grid */}
      <div className="dashboard-grid">
        {/* Left Side: Today's Meals */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{t('today_meal_plan')}</h2>
            <button className="btn btn-secondary btn-small" onClick={() => setActiveTab('calendar')}>{t('go_to_calendar')}</button>
          </div>
          <div className="today-meals-container">
            {renderMealCard('Breakfast', breakfastMeal, 'badge-breakfast')}
            {renderMealCard('Lunch', lunchMeal, 'badge-lunch')}
            {renderMealCard('Dinner', dinnerMeal, 'badge-dinner')}
          </div>
        </div>

        {/* Right Side: Low Stock Alerts */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{t('stock_alerts')}</h2>
            {lowStockItems.length > 0 && (
              <button className="btn btn-primary btn-small" onClick={handleQuickShoppingGenerate}>
                {t('generate_list')}
              </button>
            )}
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto', maxHeight: '270px' }}>
            {lowStockItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>
                <p style={{ fontSize: '1.5rem', marginBottom: '8px' }}>🎉</p>
                <p style={{ fontSize: '0.85rem' }}>{t('all_stocked')}</p>
              </div>
            ) : (
              lowStockItems.map(item => (
                <div key={item.id} className="alert-item">
                  <div className="alert-item-info">
                    <h4>{item.name}</h4>
                    <p>
                      {language === 'es' ? 'Stock' : 'Stock'}: <span style={{ color: item.quantity_available === 0 ? 'var(--danger-color)' : 'var(--warning-color)', fontWeight: 'bold' }}>
                        {item.quantity_available} {item.unit}
                      </span>
                      {` (${t('min_stock_label')} ${item.minimum_quantity} ${item.unit})`}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      className="btn btn-secondary btn-small btn-icon"
                      title={t('quick_restock')}
                      onClick={() => handleQuickRestock(item.id, item.unit)}
                    >
                      ➕
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginTop: '12px' }}>
        <div className="glass-card" style={{ cursor: 'pointer', textAlign: 'center', padding: '20px' }} onClick={() => setActiveTab('calendar')}>
          <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>📅</div>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{t('calendar')}</h4>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{language === 'es' ? 'Planifica desayunos, almuerzos y cenas' : 'Plan breakfast, lunch, and dinner'}</p>
        </div>
        <div className="glass-card" style={{ cursor: 'pointer', textAlign: 'center', padding: '20px' }} onClick={() => setActiveTab('inventory')}>
          <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>📦</div>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{t('inventory')}</h4>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{language === 'es' ? 'Controla el stock y ubicaciones' : 'Manage food stock and locations'}</p>
        </div>
        <div className="glass-card" style={{ cursor: 'pointer', textAlign: 'center', padding: '20px' }} onClick={() => setActiveTab('recipes')}>
          <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>🍳</div>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{t('recipes')}</h4>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{language === 'es' ? 'Navega recetas y escala ingredientes' : 'Browse meals and scale ingredients'}</p>
        </div>
        <div className="glass-card" style={{ cursor: 'pointer', textAlign: 'center', padding: '20px' }} onClick={() => setActiveTab('shopping')}>
          <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>🛒</div>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{t('shopping')}</h4>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{language === 'es' ? 'Genera listas de compras automáticas' : 'Auto-generate list for deficits'}</p>
        </div>
      </div>

      {/* Recipe Detail Modal */}
      <Modal
        isOpen={selectedRecipe !== null}
        title={selectedRecipe ? `${selectedRecipe.name} (${t('serves')} ${selectedRecipe.servings})` : ''}
        onClose={() => setSelectedRecipe(null)}
        footer={<button className="btn btn-secondary" onClick={() => setSelectedRecipe(null)}>{t('close')}</button>}
      >
        {selectedRecipe && (
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <span className={`badge badge-${selectedRecipe.meal_type}`}>{language === 'es' && selectedRecipe.meal_type === 'breakfast' ? 'desayuno' : language === 'es' && selectedRecipe.meal_type === 'lunch' ? 'almuerzo' : language === 'es' && selectedRecipe.meal_type === 'dinner' ? 'cena' : selectedRecipe.meal_type}</span>
              <span className="badge badge-success">⏱️ {selectedRecipe.prep_time} mins</span>
              {selectedRecipe.plannedServings && (
                <span className="badge badge-warning" style={{ background: 'rgba(234, 88, 12, 0.1)', color: 'var(--warning-color)', borderColor: 'var(--warning-border)' }}>
                  {language === 'es' ? `Porciones: ${selectedRecipe.plannedServings}` : `Plan servings: ${selectedRecipe.plannedServings}`}
                </span>
              )}
            </div>

            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>{t('ingredients')}</h3>
            <ul style={{ listStyle: 'none', paddingLeft: 0, marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {selectedRecipe.ingredients.map(ing => {
                // Calculate scaled quantities if planned servings are different from recipe servings
                const ratio = selectedRecipe.plannedServings ? (selectedRecipe.plannedServings / selectedRecipe.servings) : 1;
                const scaledQty = ing.quantity_required * ratio;
                const isShort = ing.available < scaledQty;

                return (
                  <li key={ing.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', opacity: isShort && !selectedRecipe.cooked_status ? 0.8 : 1 }}>
                    <span>• {ing.ingredient_name}: <strong>{scaledQty.toFixed(2)} {ing.unit}</strong></span>
                    {ing.inventory_item_id ? (
                      <span style={{ fontSize: '0.75rem', color: isShort ? 'var(--danger-color)' : 'var(--success-color)' }}>
                        ({isShort ? `${t('short')} ${language === 'es' ? 'Hay' : 'Has'} ${ing.available.toFixed(2)}` : `${t('stock_ok')}: ${ing.available.toFixed(2)}`})
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('not_inventoried')}</span>
                    )}
                  </li>
                );
              })}
            </ul>

            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>{t('instructions')}</h3>
            <div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.6' }}>
              {selectedRecipe.instructions}
            </div>

            {selectedRecipe.notes && (
              <>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>{t('chef_notes')}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>{selectedRecipe.notes}</p>
              </>
            )}
          </div>
        )}
      </Modal>

      {/* Toast Notification Container */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span className="toast-title">{toast.title}</span>
            <span className="toast-desc">{toast.desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
