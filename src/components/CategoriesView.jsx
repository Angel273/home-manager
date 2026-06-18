import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { generateUUID } from '../utils/db';
import Modal from './Modal';

const CategoriesView = () => {
  const {
    categories,
    subgroups,
    inventoryItems,
    addCategory,
    updateCategory,
    deleteCategory,
    addSubgroup,
    updateSubgroup,
    deleteSubgroup,
    t,
    language
  } = useApp();

  const [toasts, setToasts] = useState([]);
  
  // Modals state
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);

  // Category Form State
  const [catId, setCatId] = useState(null); // Set for editing
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');

  // Subgroup Form State
  const [subId, setSubId] = useState(null); // Set for editing
  const [subCategoryId, setSubCategoryId] = useState('');
  const [subName, setSubName] = useState('');
  const [subDescription, setSubDescription] = useState('');

  const addToast = (title, desc, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  // ==========================================
  // CATEGORY OPERATIONS
  // ==========================================
  
  const openAddCatModal = () => {
    setCatId(null);
    setCatName('');
    setCatDescription('');
    setIsCatModalOpen(true);
  };

  const openEditCatModal = (cat) => {
    setCatId(cat.id);
    
    const baseName = language === 'es' && cat.id === 'cat-proteins' ? 'Proteínas' :
                    language === 'es' && cat.id === 'cat-carbs' ? 'Carbohidratos' :
                    language === 'es' && cat.id === 'cat-vegetables' ? 'Vegetales' :
                    language === 'es' && cat.id === 'cat-fruits' ? 'Frutas' :
                    language === 'es' && cat.id === 'cat-dairy' ? 'Lácteos' :
                    language === 'es' && cat.id === 'cat-fats' ? 'Grasas' :
                    language === 'es' && cat.id === 'cat-seasonings' ? 'Condimentos' :
                    language === 'es' && cat.id === 'cat-sauces' ? 'Salsas' :
                    language === 'es' && cat.id === 'cat-drinks' ? 'Bebidas' :
                    language === 'es' && cat.id === 'cat-other' ? 'Otros' : cat.name;

    setCatName(baseName);
    setCatDescription(cat.description || '');
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!catName.trim()) return;

    if (catId) {
      updateCategory(catId, catName, catDescription);
      addToast(t('category_updated'), `${language === 'es' ? 'Modificado:' : 'Modified:'} "${catName}".`, 'success');
    } else {
      addCategory(catName, catDescription);
      addToast(t('category_created'), `${language === 'es' ? 'Creado:' : 'Created:'} "${catName}".`, 'success');
    }
    setIsCatModalOpen(false);
  };

  const handleDeleteCategory = (id, name) => {
    if (id === 'cat-other') {
      alert(language === 'es' ? 'La categoría "Otros" es del sistema y no puede eliminarse.' : 'The "Other" category is a default system category and cannot be deleted.');
      return;
    }

    const itemCount = inventoryItems.filter(item => item.category_id === id).length;
    let warningMsg = language === 'es' ? 
      `¿Estás seguro de que quieres eliminar la categoría "${name}"? Se quitarán todos sus subgrupos.` :
      `Are you sure you want to delete the "${name}" category? All nested subgroups will be removed.`;
      
    if (itemCount > 0) {
      warningMsg += language === 'es' ? 
        ` Advertencia: ${itemCount} producto(s) asignado(s) se moverán a "Otros".` :
        ` Warning: ${itemCount} product(s) currently assigned to this category will be reassigned to "Other".`;
    }

    if (confirm(warningMsg)) {
      deleteCategory(id);
      addToast(t('category_deleted'), `${language === 'es' ? 'Eliminado:' : 'Removed:'} "${name}".`, 'warning');
      setIsCatModalOpen(false);
    }
  };

  // ==========================================
  // SUBGROUP OPERATIONS
  // ==========================================

  const openAddSubModal = (categoryId) => {
    setSubId(null);
    setSubCategoryId(categoryId);
    setSubName('');
    setSubDescription('');
    setIsSubModalOpen(true);
  };

  const openEditSubModal = (sub) => {
    setSubId(sub.id);
    setSubCategoryId(sub.category_id);
    setSubName(sub.name);
    setSubDescription(sub.description || '');
    setIsSubModalOpen(true);
  };

  const handleSaveSubgroup = (e) => {
    e.preventDefault();
    if (!subName.trim() || !subCategoryId) return;

    if (subId) {
      updateSubgroup(subId, subCategoryId, subName, subDescription);
      addToast(t('subgroup_updated'), `${language === 'es' ? 'Modificado:' : 'Modified:'} "${subName}".`, 'success');
    } else {
      addSubgroup(subCategoryId, subName, subDescription);
      addToast(t('subgroup_created'), `${language === 'es' ? 'Creado:' : 'Created:'} "${subName}".`, 'success');
    }
    setIsSubModalOpen(false);
  };

  const handleDeleteSubgroup = (id, name) => {
    const itemCount = inventoryItems.filter(item => item.subgroup_id === id).length;
    let warningMsg = language === 'es' ? 
      `¿Estás seguro de que quieres eliminar el subgrupo "${name}"?` :
      `Are you sure you want to delete the "${name}" subgroup?`;
      
    if (itemCount > 0) {
      warningMsg += language === 'es' ? 
        ` Advertencia: ${itemCount} producto(s) asignado(s) se quedarán sin subgrupo.` :
        ` Warning: ${itemCount} product(s) in this subgroup will have their subgroup set to none.`;
    }

    if (confirm(warningMsg)) {
      deleteSubgroup(id);
      addToast(t('subgroup_deleted'), `${language === 'es' ? 'Eliminado:' : 'Removed:'} "${name}".`, 'warning');
      setIsSubModalOpen(false);
    }
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-title">
          <h1>{t('categories')}</h1>
          <p>{t('category_subtitle')}</p>
        </div>
        <button className="btn btn-primary" onClick={openAddCatModal}>
          {t('new_category')}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
        {categories.map(cat => {
          const catSubgroups = subgroups.filter(s => s.category_id === cat.id);
          const catItemCount = inventoryItems.filter(item => item.category_id === cat.id).length;
          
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

          const catDesc = cat.description; // We can keep description, or fallback if empty
          
          return (
            <div key={cat.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', minHeight: '280px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{catName}</h3>
                <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>
                  {catItemCount} {language === 'es' ? 'artículos' : 'products'}
                </span>
              </div>
              
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px', minHeight: '38px' }}>
                {catDesc || (language === 'es' ? 'Sin descripción.' : 'No description provided.')}
              </p>

              {/* Subgroups List */}
              <div style={{ flexGrow: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{t('subgroups_title')}</span>
                  <button
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--accent-light)' }}
                    onClick={() => openAddSubModal(cat.id)}
                  >
                    {t('add_subgroup')}
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '120px', overflowY: 'auto' }}>
                  {catSubgroups.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>{t('no_subgroups')}</span>
                  ) : (
                    catSubgroups.map(sub => {
                      const subItemCount = inventoryItems.filter(item => item.subgroup_id === sub.id).length;
                      return (
                        <div key={sub.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', padding: '6px 10px', borderRadius: '6px' }}>
                          <span style={{ fontSize: '0.85rem' }}>
                            {sub.name} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>({subItemCount})</span>
                          </span>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.75rem' }}
                              onClick={() => openEditSubModal(sub)}
                              title={t('edit')}
                            >
                              ✏️
                            </button>
                            <button
                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.75rem' }}
                              onClick={() => handleDeleteSubgroup(sub.id, sub.name)}
                              title={t('delete')}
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

              {/* Category Card Actions */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                <button
                  className="btn btn-secondary btn-small"
                  style={{ flex: 1 }}
                  onClick={() => openEditCatModal(cat)}
                >
                  {t('edit_category')}
                </button>
                {cat.id !== 'cat-other' && (
                  <button
                    className="btn btn-danger btn-small"
                    onClick={() => handleDeleteCategory(cat.id, catName)}
                  >
                    {t('delete')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Category Modal */}
      <Modal
        isOpen={isCatModalOpen}
        title={catId ? t('edit_category') : t('create_category')}
        onClose={() => setIsCatModalOpen(false)}
      >
        <form onSubmit={handleSaveCategory}>
          <div className="form-group">
            <label>{t('category_name')}</label>
            <input
              type="text"
              placeholder="e.g. Seafood, Cleaning, Baking"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>{language === 'es' ? 'Descripción' : 'Description'}</label>
            <textarea
              placeholder="Provide a brief description of the products that fall in this category..."
              value={catDescription}
              onChange={(e) => setCatDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            <div>
              {catId && catId !== 'cat-other' && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDeleteCategory(catId, catName)}
                >
                  {t('delete')}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsCatModalOpen(false)}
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

      {/* Subgroup Modal */}
      <Modal
        isOpen={isSubModalOpen}
        title={subId ? t('edit_subgroup') : t('create_subgroup')}
        onClose={() => setIsSubModalOpen(false)}
      >
        <form onSubmit={handleSaveSubgroup}>
          <div className="form-group">
            <label>{t('parent_category_label')}</label>
            <select
              value={subCategoryId}
              onChange={(e) => setSubCategoryId(e.target.value)}
              required
            >
              <option value="" disabled>{language === 'es' ? 'Seleccionar categoría padre' : 'Select parent category'}</option>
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
            <label>{t('subgroup_name')}</label>
            <input
              type="text"
              placeholder="e.g. Salmon (under Proteins), Rice (under Carbohydrates)"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>{t('subgroup_description')}</label>
            <textarea
              placeholder="Details about this subgroup..."
              value={subDescription}
              onChange={(e) => setSubDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            <div>
              {subId && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDeleteSubgroup(subId, subName)}
                >
                  {t('delete')}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsSubModalOpen(false)}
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

export default CategoriesView;
