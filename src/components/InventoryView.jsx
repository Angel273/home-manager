import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getTodayString } from '../utils/db';
import Modal from './Modal';

const InventoryView = () => {
  const {
    inventoryItems,
    categories,
    subgroups,
    movements,
    addInventoryItem,
    updateInventoryItem,
    adjustStock,
    deleteInventoryItem,
    t,
    language
  } = useApp();

  const [toasts, setToasts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);

  // Form State
  const [itemId, setItemId] = useState(null); // Set for editing
  const [itemName, setItemName] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState('cat-proteins');
  const [itemSubgroupId, setItemSubgroupId] = useState('');
  const [itemQtyAvailable, setItemQtyAvailable] = useState(0);
  const [itemUnit, setItemUnit] = useState('kg');
  const [itemMinQty, setItemMinQty] = useState(0);
  const [itemLocation, setItemLocation] = useState('Pantry');
  const [itemExpiration, setItemExpiration] = useState('');
  const [itemNotes, setItemNotes] = useState('');
  const [itemMovementNote, setItemMovementNote] = useState('');

  const addToast = (title, desc, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const filteredItems = inventoryItems.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category_id === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (item.location && item.location.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getStockStatus = (item) => {
    if (item.quantity_available === 0) return { label: t('out_of_stock'), class: 'badge-danger', percent: 0 };
    if (item.quantity_available <= item.minimum_quantity) return { label: t('low_stock'), class: 'badge-warning', percent: (item.quantity_available / (item.minimum_quantity || 1)) * 100 };
    return { label: t('available'), class: 'badge-success', percent: 100 };
  };

  const getExpirationStatus = (expDate) => {
    if (!expDate) return null;
    const today = new Date(getTodayString());
    const exp = new Date(expDate);
    const diffTime = exp - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { label: t('expired'), class: 'badge-danger' };
    if (diffDays <= 7) return { label: `${t('expiring_soon')} (${diffDays}d)`, class: 'badge-warning' };
    return { label: expDate, class: 'badge-success' };
  };

  const openAddModal = () => {
    setItemId(null);
    setItemName('');
    setItemCategoryId(categories[0]?.id || 'cat-proteins');
    setItemSubgroupId('');
    setItemQtyAvailable(0);
    setItemUnit('kg');
    setItemMinQty(0);
    setItemLocation('Pantry');
    setItemExpiration('');
    setItemNotes('');
    setItemMovementNote('');
    setIsItemModalOpen(true);
  };

  const openEditModal = (item) => {
    setItemId(item.id);
    setItemName(item.name);
    setItemCategoryId(item.category_id);
    setItemSubgroupId(item.subgroup_id || '');
    setItemQtyAvailable(item.quantity_available);
    setItemUnit(item.unit);
    setItemMinQty(item.minimum_quantity);
    setItemLocation(item.location);
    setItemExpiration(item.expiration_date || '');
    setItemNotes(item.notes || '');
    setItemMovementNote('');
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!itemName) return;

    const data = {
      name: itemName,
      category_id: itemCategoryId,
      subgroup_id: itemSubgroupId || null,
      quantity_available: Number(itemQtyAvailable),
      unit: itemUnit,
      minimum_quantity: Number(itemMinQty),
      location: itemLocation,
      expiration_date: itemExpiration || null,
      notes: itemNotes,
      movement_note: itemMovementNote || (itemId ? 'Manual stock edit' : 'Initial load')
    };

    if (itemId) {
      updateInventoryItem(itemId, data);
      addToast(t('product_updated'), `${t('product_updated_desc')} "${itemName}".`, 'success');
    } else {
      addInventoryItem(data);
      addToast(t('product_added'), `${t('product_added_desc')} "${itemName}".`, 'success');
    }
    setIsItemModalOpen(false);
  };

  const handleDeleteItem = (id, name) => {
    if (confirm(t('confirm_delete_item'))) {
      deleteInventoryItem(id);
      addToast(t('product_deleted'), `${t('product_deleted_desc')} "${name}".`, 'warning');
      setIsItemModalOpen(false);
    }
  };

  const handleQuickAdjust = (itemId, changeAmount, itemName, unit) => {
    adjustStock(itemId, changeAmount);
    addToast(
      t('stock_adjusted'),
      `Stock for "${itemName}" ${changeAmount > 0 ? '+' : ''}${changeAmount} ${unit}.`,
      changeAmount > 0 ? 'success' : 'warning'
    );
  };

  const formSubgroups = subgroups.filter(sub => sub.category_id === itemCategoryId);

  return (
    <div>
      <div className="view-header">
        <div className="view-title">
          <h1>{t('inventory')}</h1>
          <p>{language === 'es' ? 'Monitorea el inventario, registra movimientos manuales y controla fechas de vencimiento.' : 'Track food stock, log manual adjustments, monitor shelf locations, and watch expiration dates.'}</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={() => setIsLogsModalOpen(true)}>
            {t('inspect_logs')}
          </button>
          <button className="btn btn-primary" onClick={openAddModal}>
            {t('add_product')}
          </button>
        </div>
      </div>

      <div className="inventory-container">
        {/* Left Side Category Filters */}
        <div className="glass-card inventory-filters" style={{ padding: '16px', height: 'fit-content' }}>
          <div className="filter-heading">{t('main_categories')}</div>
          <ul className="filter-list">
            <li>
              <button
                className={`filter-btn ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                {t('all_products')} ({inventoryItems.length})
              </button>
            </li>
            {categories.map(cat => {
              const count = inventoryItems.filter(item => item.category_id === cat.id).length;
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
                <li key={cat.id}>
                  <button
                    className={`filter-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat.id)}
                  >
                    {catName} ({count})
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right Side Inventory Table */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ marginBottom: '16px' }}>
            <input
              type="text"
              placeholder={t('search_placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="inventory-table-container">
            {filteredItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                <p style={{ fontSize: '1.5rem', marginBottom: '8px' }}>🔍</p>
                <p>{t('no_products_found')}</p>
              </div>
            ) : (
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>{t('product_header')}</th>
                    <th>{t('subgroup_location')}</th>
                    <th>{t('status_header')}</th>
                    <th>{t('qty_header')}</th>
                    <th>{t('expiration_header')}</th>
                    <th style={{ textAlign: 'right' }}>{t('actions_header')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => {
                    const category = categories.find(c => c.id === item.category_id);
                    const subgroup = subgroups.find(s => s.id === item.subgroup_id);
                    const status = getStockStatus(item);
                    const expStatus = getExpirationStatus(item.expiration_date);
                    
                    const catName = category ? (language === 'es' && category.id === 'cat-proteins' ? 'Proteínas' :
                                    language === 'es' && category.id === 'cat-carbs' ? 'Carbohidratos' :
                                    language === 'es' && category.id === 'cat-vegetables' ? 'Vegetales' :
                                    language === 'es' && category.id === 'cat-fruits' ? 'Frutas' :
                                    language === 'es' && category.id === 'cat-dairy' ? 'Lácteos' :
                                    language === 'es' && category.id === 'cat-fats' ? 'Grasas' :
                                    language === 'es' && category.id === 'cat-seasonings' ? 'Condimentos' :
                                    language === 'es' && category.id === 'cat-sauces' ? 'Salsas' :
                                    language === 'es' && category.id === 'cat-drinks' ? 'Bebidas' :
                                    language === 'es' && category.id === 'cat-other' ? 'Otros' : category.name) : 'Otros';

                    return (
                      <tr key={item.id}>
                        <td>
                          <div style={{ fontWeight: '600' }}>{item.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{catName}</div>
                        </td>
                        <td>
                          <div>{subgroup?.name || '—'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>{item.location || '—'}</div>
                        </td>
                        <td>
                          <span className={`badge ${status.class}`}>{status.label}</span>
                          <div className="stock-meter">
                            <div
                              className="stock-meter-fill"
                              style={{
                                width: `${Math.min(100, status.percent)}%`,
                                backgroundColor: status.class === 'badge-success' ? 'var(--success-color)' : status.class === 'badge-warning' ? 'var(--warning-color)' : 'var(--danger-color)'
                              }}
                            ></div>
                          </div>
                        </td>
                        <td>
                          <div className="stock-qty-adjuster">
                            <button onClick={() => handleQuickAdjust(item.id, -0.5, item.name, item.unit)}>-</button>
                            <span style={{ fontWeight: 'bold', minWidth: '45px', textAlign: 'center' }}>
                              {item.quantity_available} {item.unit}
                            </span>
                            <button onClick={() => handleQuickAdjust(item.id, 0.5, item.name, item.unit)}>+</button>
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '2px' }}>
                            {t('min_stock_label')} {item.minimum_quantity} {item.unit}
                          </div>
                        </td>
                        <td>
                          {expStatus ? (
                            <span className={`badge ${expStatus.class}`} style={{ fontSize: '0.7rem' }}>
                              {expStatus.label}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{t('no_expiration')}</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-small"
                            onClick={() => openEditModal(item)}
                          >
                            {t('edit')}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isItemModalOpen}
        title={itemId ? t('edit_kitchen_product') : t('add_kitchen_product')}
        onClose={() => setIsItemModalOpen(false)}
      >
        <form onSubmit={handleSaveItem}>
          <div className="form-group">
            <label>{t('product_name')}</label>
            <input
              type="text"
              placeholder="e.g. Chicken Breast, Greek Yogurt"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{t('parent_category')}</label>
              <select
                value={itemCategoryId}
                onChange={(e) => {
                  setItemCategoryId(e.target.value);
                  setItemSubgroupId('');
                }}
                required
              >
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
            
            <div className="form-group">
              <label>{t('subgroup_optional')}</label>
              <select
                value={itemSubgroupId}
                onChange={(e) => setItemSubgroupId(e.target.value)}
              >
                <option value="">{t('no_subgroup')}</option>
                {formSubgroups.map(sub => (
                  <option key={sub.id} value={sub.id}>{sub.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{t('qty_available')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={itemQtyAvailable}
                onChange={(e) => setItemQtyAvailable(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group">
              <label>{t('unit_label')}</label>
              <input
                type="text"
                placeholder="e.g. kg, L, pcs, cans"
                value={itemUnit}
                onChange={(e) => setItemUnit(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>{t('min_alert_threshold')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={itemMinQty}
                onChange={(e) => setItemMinQty(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{t('storage_location')}</label>
              <select
                value={itemLocation}
                onChange={(e) => setItemLocation(e.target.value)}
              >
                <option value="Fridge">{language === 'es' ? 'Refrigerador' : 'Fridge'}</option>
                <option value="Freezer">{language === 'es' ? 'Congelador' : 'Freezer'}</option>
                <option value="Pantry">{language === 'es' ? 'Alacena' : 'Pantry'}</option>
                <option value="Cabinet">{language === 'es' ? 'Gabinete' : 'Cabinet'}</option>
                <option value="Spice Rack">{language === 'es' ? 'Especiero' : 'Spice Rack'}</option>
                <option value="Other">{language === 'es' ? 'Otro' : 'Other'}</option>
              </select>
            </div>

            <div className="form-group">
              <label>{t('expiration_header')} (Optional)</label>
              <input
                type="date"
                value={itemExpiration}
                onChange={(e) => setItemExpiration(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>{t('notes_label')}</label>
            <textarea
              placeholder={t('notes_placeholder')}
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
            />
          </div>

          {itemId && (
            <div className="form-group">
              <label>{t('reason_edit')}</label>
              <input
                type="text"
                placeholder={t('reason_edit_placeholder')}
                value={itemMovementNote}
                onChange={(e) => setItemMovementNote(e.target.value)}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            <div>
              {itemId && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDeleteItem(itemId, itemName)}
                >
                  {t('delete_item')}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsItemModalOpen(false)}
              >
                {t('cancel')}
              </button>
              <button type="submit" className="btn btn-primary">
                {t('save_plan')}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Movement History Logs Modal */}
      <Modal
        isOpen={isLogsModalOpen}
        title={t('log_title')}
        onClose={() => setIsLogsModalOpen(false)}
        footer={<button className="btn btn-secondary" onClick={() => setIsLogsModalOpen(false)}>{t('close')}</button>}
      >
        <div style={{ overflowY: 'auto', maxHeight: '60vh' }}>
          {movements.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
              {t('log_no_records')}
            </div>
          ) : (
            <table className="inventory-table" style={{ fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th>{t('log_date')}</th>
                  <th>{t('product_header')}</th>
                  <th>{t('log_type')}</th>
                  <th>{t('log_qty')}</th>
                  <th>{t('log_notes')}</th>
                </tr>
              </thead>
              <tbody>
                {movements.map(mov => {
                  const item = inventoryItems.find(ii => ii.id === mov.inventory_item_id) || { name: `Deleted Item (${mov.inventory_item_id})` };
                  let typeClass = 'badge-success';
                  if (mov.movement_type === 'exit') typeClass = 'badge-danger';
                  if (mov.source === 'recipe_cook') typeClass = 'badge-warning';

                  return (
                    <tr key={mov.id}>
                      <td>{new Date(mov.created_at).toLocaleString(language === 'es' ? 'es-ES' : 'en-US', { dateStyle: 'short', timeStyle: 'short' })}</td>
                      <td><strong>{item.name}</strong></td>
                      <td>
                        <span className={`badge ${typeClass}`} style={{ fontSize: '0.65rem' }}>
                          {mov.source === 'recipe_cook' ? (language === 'es' ? 'Receta' : 'Recipe') : mov.movement_type}
                        </span>
                      </td>
                      <td><strong>{mov.movement_type === 'exit' ? '-' : '+'}{mov.quantity} {mov.unit}</strong></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{mov.notes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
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

export default InventoryView;
