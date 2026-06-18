import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const ShoppingListView = () => {
  const {
    shoppingListItems,
    categories,
    generateShoppingList,
    addShoppingItem,
    toggleShoppingItemPurchased,
    deleteShoppingItem,
    clearPurchased,
    purchaseCheckedItems,
    t,
    language
  } = useApp();

  const [toasts, setToasts] = useState([]);
  
  // Custom Manual Addition form state
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemUnit, setItemUnit] = useState('pcs');
  const [itemCategoryId, setItemCategoryId] = useState('');

  const addToast = (title, desc, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const handleGenerateList = () => {
    generateShoppingList();
    addToast(t('shopping_synced'), t('shopping_synced_desc'), 'success');
  };

  const handleManualAdd = (e) => {
    e.preventDefault();
    if (!itemName.trim() || !itemQty) return;

    addShoppingItem(
      itemName,
      Number(itemQty),
      itemUnit,
      itemCategoryId || null,
      'manual'
    );
    addToast(t('item_added'), `${t('item_added_desc')} "${itemName}".`, 'success');
    
    // Clear form
    setItemName('');
    setItemQty('');
    setItemUnit('pcs');
    setItemCategoryId('');
  };

  const handlePurchaseChecked = () => {
    const checkedCount = shoppingListItems.filter(sli => sli.purchased_status).length;
    if (checkedCount === 0) {
      alert(language === 'es' ? 'Marca primero algunos artículos como comprados.' : 'Please check/mark some items as purchased first.');
      return;
    }

    purchaseCheckedItems();
    addToast(t('restock_completed'), t('restock_completed_desc'), 'success');
  };

  const handleClearChecked = () => {
    const checkedCount = shoppingListItems.filter(sli => sli.purchased_status).length;
    if (checkedCount === 0) return;

    if (confirm(language === 'es' ? `¿Limpiar los ${checkedCount} artículos comprados sin añadirlos al stock?` : `Clear all ${checkedCount} purchased item(s) without adding them to stock?`)) {
      clearPurchased();
      addToast(t('list_cleaned'), t('list_cleaned_desc'), 'info');
    }
  };

  const sortedItems = [...shoppingListItems].sort((a, b) => {
    if (a.purchased_status !== b.purchased_status) {
      return a.purchased_status ? 1 : -1;
    }
    return a.name.localeCompare(b.name);
  });

  const uncheckedCount = shoppingListItems.filter(s => !s.purchased_status).length;
  const checkedCount = shoppingListItems.filter(s => s.purchased_status).length;

  return (
    <div>
      <div className="view-header">
        <div className="view-title">
          <h1>{t('shopping')}</h1>
          <p>{language === 'es' ? 'Calcula automáticamente ingredientes faltantes basándote en menús programados o añade productos manualmente.' : 'Generate automatic purchases based on recipe gaps and low stock, or add manual items.'}</p>
        </div>
        <button className="btn btn-primary" onClick={handleGenerateList}>
          {t('sync_gaps')}
        </button>
      </div>

      <div className="shopping-container">
        {/* Left Side Shopping Checklist */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>
              {t('checklist')} ({uncheckedCount} {t('pending')}, {checkedCount} {t('checked')})
            </h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              {checkedCount > 0 && (
                <>
                  <button className="btn btn-secondary btn-small" onClick={handleClearChecked}>
                    {t('clear_checked')}
                  </button>
                  <button className="btn btn-success btn-small" onClick={handlePurchaseChecked}>
                    {t('stock_checked')}
                  </button>
                </>
              )}
            </div>
          </div>

          <div>
            {sortedItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-secondary)' }}>
                <p style={{ fontSize: '2rem', marginBottom: '8px' }}>🛒</p>
                <p style={{ fontWeight: '500' }}>{t('empty_shopping')}</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  {t('empty_shopping_desc')}
                </p>
              </div>
            ) : (
              sortedItems.map(item => {
                const category = categories.find(c => c.id === item.category_id);
                let reasonBadgeClass = 'badge-success';
                let reasonLabel = t('manual_reason');

                if (item.reason === 'out_of_stock') {
                  reasonBadgeClass = 'badge-danger';
                  reasonLabel = t('out_of_stock');
                } else if (item.reason === 'low_stock') {
                  reasonBadgeClass = 'badge-warning';
                  reasonLabel = t('low_stock');
                } else if (item.reason === 'recipe_requirement') {
                  reasonBadgeClass = 'badge-lunch';
                  reasonLabel = t('required_for_meals');
                }

                // Translate reason description
                let reasonDesc = item.reason_description;
                if (language === 'es' && reasonDesc) {
                  reasonDesc = reasonDesc
                    .replace('Low stock', 'Stock bajo')
                    .replace('Min:', 'Mín:')
                    .replace('Avail:', 'Disp:')
                    .replace('Required for planned meals:', 'Requerido para comidas planificadas:')
                    .replace('for ', 'para ')
                    .replace('on ', 'el ');
                }

                const catName = category ? (language === 'es' && category.id === 'cat-proteins' ? 'Proteínas' :
                                language === 'es' && category.id === 'cat-carbs' ? 'Carbohidratos' :
                                language === 'es' && category.id === 'cat-vegetables' ? 'Vegetales' :
                                language === 'es' && category.id === 'cat-fruits' ? 'Frutas' :
                                language === 'es' && category.id === 'cat-dairy' ? 'Lácteos' :
                                language === 'es' && category.id === 'cat-fats' ? 'Grasas' :
                                language === 'es' && category.id === 'cat-seasonings' ? 'Condimentos' :
                                language === 'es' && category.id === 'cat-sauces' ? 'Salsas' :
                                language === 'es' && category.id === 'cat-drinks' ? 'Bebidas' :
                                language === 'es' && category.id === 'cat-other' ? 'Otros' : category.name) : '';

                return (
                  <div key={item.id} className={`shopping-item-row ${item.purchased_status ? 'purchased' : ''}`}>
                    <div className="shopping-item-left">
                      <input
                        type="checkbox"
                        className="shopping-checkbox"
                        checked={item.purchased_status}
                        onChange={() => toggleShoppingItemPurchased(item.id)}
                      />
                      <div className="shopping-item-details">
                        <span className="shopping-item-name" style={{ fontWeight: '600', fontSize: '1rem' }}>
                          {item.name}
                        </span>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <span className={`badge ${reasonBadgeClass}`} style={{ fontSize: '0.6rem', padding: '2px 6px' }}>
                            {reasonLabel}
                          </span>
                          {category && <span style={{ color: 'var(--text-muted)' }}>• {catName}</span>}
                        </div>
                        {reasonDesc && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px', fontStyle: 'italic' }}>
                            {reasonDesc}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shopping-item-right">
                      <span className="shopping-item-qty">
                        {item.suggested_quantity} {item.unit}
                      </span>
                      <button
                        className="btn btn-secondary btn-small btn-icon"
                        style={{ border: 'none', background: 'transparent' }}
                        onClick={() => deleteShoppingItem(item.id)}
                        title={language === 'es' ? 'Quitar' : 'Remove'}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side Quick Manual Add */}
        <div className="glass-card" style={{ padding: '20px', height: 'fit-content' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '16px' }}>{t('quick_add_item')}</h2>
          
          <form onSubmit={handleManualAdd}>
            <div className="form-group">
              <label>{t('product_name')}</label>
              <input
                type="text"
                placeholder="e.g. Toilet paper, Apples"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>{t('qty_header')}</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="1"
                  value={itemQty}
                  onChange={(e) => setItemQty(e.target.value)}
                  required
                />
              </div>
              
              <div className="form-group">
                <label>{t('unit_label')}</label>
                <input
                  type="text"
                  placeholder="pcs, kg, bags"
                  value={itemUnit}
                  onChange={(e) => setItemUnit(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>{t('parent_category')} (Optional)</label>
              <select
                value={itemCategoryId}
                onChange={(e) => setItemCategoryId(e.target.value)}
              >
                <option value="">{language === 'es' ? 'Sin Categoría' : 'No Category'}</option>
                {categories.map(cat => {
                  const catName = language === 'es' && cat.id === 'cat-proteins' ? 'Proteínas' :
                                  language === 'es' && cat.id === 'cat-carbs' ? 'Carbohidratos' :
                                  language === 'es' && cat.id === 'cat-vegetables' ? 'Vegetales' :
                                  language === 'es' && cat.id === 'cat-fruits' ? 'Frutas' :
                                  language === 'es' && cat.id === 'cat-dairy' ? 'Lácteos' :
                                  language === 'es' && cat.id === 'cat-fats' ? 'Grasas' :
                                  language === 'es' && cat.id === 'cat-seasonings' ? 'Condimentos' :
                                  language === 'es' && cat.id === 'cat-sauces' ? 'Salsas' :
                                  language === 'es' && cat.id === 'cat-drinks' ? 'Bebidas' :
                                  language === 'es' && cat.id === 'cat-other' ? 'Otros' : cat.name;
                  return (
                    <option key={cat.id} value={cat.id}>{catName}</option>
                  );
                })}
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
              {t('quick_add_item')}
            </button>
          </form>
        </div>
      </div>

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

export default ShoppingListView;
