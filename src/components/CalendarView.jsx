import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getTodayString } from '../utils/db';
import Modal from './Modal';

const CalendarView = () => {
  const {
    mealCalendar,
    recipes,
    recipeIngredients,
    inventoryItems,
    planMeal,
    updatePlannedMeal,
    deletePlannedMeal,
    cookMeal,
    undoCookMeal,
    t,
    language
  } = useApp();

  const [toasts, setToasts] = useState([]);
  const [viewMode, setViewMode] = useState('week'); // 'week' | 'month'
  const [currentDate, setCurrentDate] = useState(new Date()); // Anchor date
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  // Form State
  const [planId, setPlanId] = useState(null); // Set for editing
  const [planDate, setPlanDate] = useState(getTodayString());
  const [planMealType, setPlanMealType] = useState('breakfast');
  const [planRecipeId, setPlanRecipeId] = useState('');
  const [planServings, setPlanServings] = useState(2);

  const addToast = (title, desc, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  // ==========================================
  // DATE CALCULATION HELPERS
  // ==========================================

  const getMonday = (d) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  const addDays = (date, days) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  const formatLocalDateString = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const weekStart = getMonday(currentDate);
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  const handlePrevWeek = () => setCurrentDate(prev => addDays(prev, -7));
  const handleNextWeek = () => setCurrentDate(prev => addDays(prev, 7));

  const handlePrevMonth = () => {
    setCurrentDate(prev => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() - 1);
      return next;
    });
  };
  const handleNextMonth = () => {
    setCurrentDate(prev => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() + 1);
      return next;
    });
  };

  // ==========================================
  // MEAL ACTIONS
  // ==========================================

  const handleCook = (mealId) => {
    const res = cookMeal(mealId);
    if (res.success) {
      if (res.warnings && res.warnings.length > 0) {
        addToast(t('cooked_alerts'), `${res.warnings.length} ${t('ingredients_short')}`, 'warning');
      } else {
        addToast(t('meal_cooked'), t('inventory_updated'), 'success');
      }
    } else {
      addToast(t('error_cooking'), res.warnings[0] || 'Cooking failed.', 'danger');
    }
  };

  const handleUndoCook = (mealId) => {
    undoCookMeal(mealId);
    addToast(t('status_undone'), t('reverted_stock'), 'success');
  };

  const openAddModal = (dateStr = '', mealType = 'breakfast') => {
    setPlanId(null);
    setPlanDate(dateStr || getTodayString());
    setPlanMealType(mealType);
    if (recipes.length > 0) {
      setPlanRecipeId(recipes[0].id);
      setPlanServings(recipes[0].servings);
    } else {
      setPlanRecipeId('');
      setPlanServings(2);
    }
    setIsPlanModalOpen(true);
  };

  const openEditModal = (meal) => {
    setPlanId(meal.id);
    setPlanDate(meal.date);
    setPlanMealType(meal.meal_type);
    setPlanRecipeId(meal.recipe_id);
    setPlanServings(meal.servings_planned);
    setIsPlanModalOpen(true);
  };

  const handleRecipeChangeInForm = (recipeId) => {
    setPlanRecipeId(recipeId);
    const recipe = recipes.find(r => r.id === recipeId);
    if (recipe) {
      setPlanServings(recipe.servings);
    }
  };

  const handleSavePlan = (e) => {
    e.preventDefault();
    if (!planRecipeId) {
      alert(t('no_recipes'));
      return;
    }

    if (planId) {
      updatePlannedMeal(planId, {
        date: planDate,
        meal_type: planMealType,
        recipe_id: planRecipeId,
        servings_planned: Number(planServings)
      });
      addToast(t('plan_updated'), t('plan_updated_desc'), 'success');
    } else {
      planMeal(planDate, planMealType, planRecipeId, Number(planServings));
      addToast(t('add_plan_success'), t('add_plan_success_desc'), 'success');
    }
    setIsPlanModalOpen(false);
  };

  const handleDeletePlan = (id) => {
    if (confirm(t('confirm_remove_plan'))) {
      deletePlannedMeal(id);
      addToast(t('plan_removed'), t('plan_removed_desc'), 'success');
      setIsPlanModalOpen(false);
    }
  };

  // ==========================================
  // MONTH GRID CALCULATION
  // ==========================================

  const getMonthData = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    let startDayOfWeek = firstDayOfMonth.getDay();
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    const totalDays = new Date(year, month + 1, 0).getDate();
    const days = [];

    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthDays - i),
        isCurrentMonth: false
      });
    }

    for (let i = 1; i <= totalDays; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }

    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }

    return days;
  };

  const monthCells = getMonthData();

  // ==========================================
  // RENDER COMPONENT
  // ==========================================

  const renderSlotMeals = (dateStr, mealType) => {
    const slotMeals = mealCalendar.filter(m => m.date === dateStr && m.meal_type === mealType);
    const localizedSlotName = mealType === 'breakfast' ? (language === 'es' ? 'Desayuno' : 'Breakfast') :
                             mealType === 'lunch' ? (language === 'es' ? 'Almuerzo' : 'Lunch') :
                             (language === 'es' ? 'Cena' : 'Dinner');

    return (
      <div className="calendar-slot">
        <div className="calendar-slot-title">
          {localizedSlotName}
          <button
            style={{ float: 'right', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.9rem', color: 'var(--accent-light)' }}
            onClick={() => openAddModal(dateStr, mealType)}
            title={`${t('plan')} ${localizedSlotName}`}
          >
            ＋
          </button>
        </div>
        {slotMeals.map(meal => {
          const recipe = recipes.find(r => r.id === meal.recipe_id);
          if (!recipe) return null;

          return (
            <div key={meal.id} className={`calendar-meal-card ${meal.cooked_status ? 'cooked' : ''}`}>
              <h4 title={recipe.name}>{recipe.name}</h4>
              <p>{meal.servings_planned} {language === 'es' ? 'porciones' : 'servings'}</p>
              <div className="calendar-meal-actions">
                <button
                  className="btn btn-secondary btn-small btn-icon"
                  style={{ padding: '4px' }}
                  title={t('view_details')}
                  onClick={() => {
                    const recipeIngs = recipeIngredients
                      .filter(ri => ri.recipe_id === recipe.id)
                      .map(ri => {
                        const inv = inventoryItems.find(ii => ii.id === ri.inventory_item_id);
                        return { ...ri, available: inv ? inv.quantity_available : 0 };
                      });
                    setSelectedRecipe({ ...recipe, ingredients: recipeIngs, plannedServings: meal.servings_planned, cooked_status: meal.cooked_status });
                  }}
                >
                  👁️
                </button>
                <button
                  className="btn btn-secondary btn-small btn-icon"
                  style={{ padding: '4px' }}
                  title={t('edit')}
                  onClick={() => openEditModal(meal)}
                >
                  ✏️
                </button>
                {meal.cooked_status ? (
                  <button
                    className="btn btn-secondary btn-small"
                    style={{ padding: '2px 6px', fontSize: '0.65rem' }}
                    onClick={() => handleUndoCook(meal.id)}
                  >
                    {t('undo')}
                  </button>
                ) : (
                  <button
                    className="btn btn-success btn-small"
                    style={{ padding: '2px 6px', fontSize: '0.65rem' }}
                    onClick={() => handleCook(meal.id)}
                  >
                    {t('cooked')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-title">
          <h1>{t('calendar')}</h1>
          <p>{language === 'es' ? 'Planifica recetas semanales o mensuales, ajusta porciones y registra cocinados.' : 'Plan weekly or monthly recipes, adjust planned servings, and cook directly from schedule.'}</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className={`btn ${viewMode === 'week' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('week')}
          >
            {t('weekly')}
          </button>
          <button
            className={`btn ${viewMode === 'month' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('month')}
          >
            {t('monthly')}
          </button>
          <button className="btn btn-primary" onClick={() => openAddModal()}>
            ＋ {t('plan_meal')}
          </button>
        </div>
      </div>

      {/* Calendar Controls */}
      <div className="calendar-controls glass-card" style={{ padding: '16px' }}>
        {viewMode === 'week' ? (
          <>
            <button className="btn btn-secondary btn-small" onClick={handlePrevWeek}>{t('prev_week')}</button>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
              {t('week_of')} {weekStart.toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </h3>
            <button className="btn btn-secondary btn-small" onClick={handleNextWeek}>{t('next_week')}</button>
          </>
        ) : (
          <>
            <button className="btn btn-secondary btn-small" onClick={handlePrevMonth}>{t('prev_month')}</button>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
              {currentDate.toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US', { month: 'long', year: 'numeric' })}
            </h3>
            <button className="btn btn-secondary btn-small" onClick={handleNextMonth}>{t('next_month')}</button>
          </>
        )}
      </div>

      {/* Week Grid View */}
      {viewMode === 'week' && (
        <div className="calendar-grid-week">
          {weekDays.map(day => {
            const dateStr = formatLocalDateString(day);
            const isToday = dateStr === getTodayString();
            
            return (
              <div key={dateStr} className={`calendar-day-col ${isToday ? 'today' : ''}`}>
                <div className="calendar-day-header">
                  <h3>{day.toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US', { weekday: 'short' })}</h3>
                  <span>{day.toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US', { month: 'short', day: 'numeric' })}</span>
                </div>
                {renderSlotMeals(dateStr, 'breakfast')}
                {renderSlotMeals(dateStr, 'lunch')}
                {renderSlotMeals(dateStr, 'dinner')}
              </div>
            );
          })}
        </div>
      )}

      {/* Month Grid View */}
      {viewMode === 'month' && (
        <div className="glass-card" style={{ padding: '12px' }}>
          {/* Days Names Header */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', marginBottom: '8px', fontWeight: 'bold', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <div>{language === 'es' ? 'Lun' : 'Mon'}</div>
            <div>{language === 'es' ? 'Mar' : 'Tue'}</div>
            <div>{language === 'es' ? 'Mié' : 'Wed'}</div>
            <div>{language === 'es' ? 'Jue' : 'Thu'}</div>
            <div>{language === 'es' ? 'Vie' : 'Fri'}</div>
            <div>{language === 'es' ? 'Sáb' : 'Sat'}</div>
            <div>{language === 'es' ? 'Dom' : 'Sun'}</div>
          </div>
          <div className="calendar-grid-month">
            {monthCells.map((cell, idx) => {
              const dateStr = formatLocalDateString(cell.date);
              const isToday = dateStr === getTodayString();
              const plannedForDay = mealCalendar.filter(m => m.date === dateStr);

              return (
                <div key={idx} className={`month-day-cell ${cell.isCurrentMonth ? '' : 'other-month'} ${isToday ? 'today' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span className="month-day-number">{cell.date.getDate()}</span>
                    <button
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--text-muted)' }}
                      onClick={() => openAddModal(dateStr)}
                      title={t('plan_meal')}
                    >
                      ＋
                    </button>
                  </div>
                  <div className="month-meal-dots">
                    {plannedForDay.map(meal => {
                      const recipe = recipes.find(r => r.id === meal.recipe_id);
                      if (!recipe) return null;
                      return (
                        <div
                          key={meal.id}
                          className={`month-meal-dot ${meal.meal_type} ${meal.cooked_status ? 'cooked' : ''}`}
                          style={{ opacity: meal.cooked_status ? 0.5 : 1, textDecoration: meal.cooked_status ? 'line-through' : 'none' }}
                          title={`${meal.meal_type.toUpperCase()}: ${recipe.name}`}
                          onClick={() => {
                            const recipeIngs = recipeIngredients
                              .filter(ri => ri.recipe_id === recipe.id)
                              .map(ri => {
                                const inv = inventoryItems.find(ii => ii.id === ri.inventory_item_id);
                                return { ...ri, available: inv ? inv.quantity_available : 0 };
                              });
                            setSelectedRecipe({ ...recipe, ingredients: recipeIngs, plannedServings: meal.servings_planned, cooked_status: meal.cooked_status });
                          }}
                        >
                          {recipe.name}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Plan Meal Modal */}
      <Modal
        isOpen={isPlanModalOpen}
        title={planId ? t('edit_planned_meal') : t('plan_meal_title')}
        onClose={() => setIsPlanModalOpen(false)}
      >
        {recipes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '12px' }}>
            <p style={{ marginBottom: '16px' }}>{t('no_recipes')}</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('no_recipes_desc')}</p>
          </div>
        ) : (
          <form onSubmit={handleSavePlan}>
            <div className="form-group">
              <label>{t('select_recipe')}</label>
              <select
                value={planRecipeId}
                onChange={(e) => handleRecipeChangeInForm(e.target.value)}
                required
              >
                {recipes.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({language === 'es' && r.meal_type === 'breakfast' ? 'desayuno' : language === 'es' && r.meal_type === 'lunch' ? 'almuerzo' : language === 'es' && r.meal_type === 'dinner' ? 'cena' : language === 'es' && r.meal_type === 'snack' ? 'snack' : r.meal_type})
                  </option>
                ))}
              </select>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label>{t('date')}</label>
                <input
                  type="date"
                  value={planDate}
                  onChange={(e) => setPlanDate(e.target.value)}
                  required
                />
              </div>
              
              <div className="form-group">
                <label>{t('meal_type')}</label>
                <select
                  value={planMealType}
                  onChange={(e) => setPlanMealType(e.target.value)}
                >
                  <option value="breakfast">{language === 'es' ? 'Desayuno' : 'Breakfast'}</option>
                  <option value="lunch">{language === 'es' ? 'Almuerzo' : 'Lunch'}</option>
                  <option value="dinner">{language === 'es' ? 'Cena' : 'Dinner'}</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>{t('planned_servings')}</label>
              <input
                type="number"
                min="1"
                max="50"
                value={planServings}
                onChange={(e) => setPlanServings(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
              <div>
                {planId && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => handleDeletePlan(planId)}
                  >
                    {t('delete_plan')}
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsPlanModalOpen(false)}
                >
                  {t('cancel')}
                </button>
                <button type="submit" className="btn btn-primary">
                  {t('save_plan')}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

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
                  {language === 'es' ? `Porciones: ${selectedRecipe.plannedServings}` : `Planned Servings: ${selectedRecipe.plannedServings}`}
                </span>
              )}
            </div>

            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>{t('ingredients')}</h3>
            <ul style={{ listStyle: 'none', paddingLeft: 0, marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {selectedRecipe.ingredients.map(ing => {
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

export default CalendarView;
