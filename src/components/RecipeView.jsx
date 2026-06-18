import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { generateUUID } from '../utils/db';
import { generateAIRecipe, buildIdeaPrompt, buildInventoryPrompt } from '../utils/ai';
import Modal from './Modal';

const RecipeView = () => {
  const {
    recipes,
    recipeIngredients,
    inventoryItems,
    addRecipe,
    updateRecipe,
    deleteRecipe,
    addShoppingItem,
    t,
    language
  } = useApp();

  const [toasts, setToasts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMealType, setSelectedMealType] = useState('all');
  
  // Modals state
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);

  // Form State
  const [editId, setEditId] = useState(null); // Set for editing
  const [recipeName, setRecipeName] = useState('');
  const [recipeMealType, setRecipeMealType] = useState('breakfast');
  const [recipeServings, setRecipeServings] = useState(2);
  const [recipePrepTime, setRecipePrepTime] = useState(15);
  const [recipeInstructions, setRecipeInstructions] = useState('');
  const [recipeNotes, setRecipeNotes] = useState('');
  const [recipeTagsString, setRecipeTagsString] = useState('');
  const [formIngredients, setFormIngredients] = useState([]);

  // AI Assistant State
  const [aiTab, setAiTab] = useState('idea'); // 'idea' | 'inventory'
  const [aiIdea, setAiIdea] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [generatedRecipe, setGeneratedRecipe] = useState(null);

  const addToast = (title, desc, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const filteredRecipes = recipes.filter(r => {
    const matchesMealType = selectedMealType === 'all' || r.meal_type === selectedMealType;
    const matchesSearch = r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          r.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesMealType && matchesSearch;
  });

  const openCreateModal = () => {
    setEditId(null);
    setRecipeName('');
    setRecipeMealType('breakfast');
    setRecipeServings(2);
    setRecipePrepTime(15);
    setRecipeInstructions('');
    setRecipeNotes('');
    setRecipeTagsString('');
    setFormIngredients([{ id: 'form-ing-' + generateUUID(), inventory_item_id: '', ingredient_name: '', quantity_required: '', unit: '' }]);
    setIsEditModalOpen(true);
  };

  const openEditModal = (recipe) => {
    setEditId(recipe.id);
    setRecipeName(recipe.name);
    setRecipeMealType(recipe.meal_type);
    setRecipeServings(recipe.servings);
    setRecipePrepTime(recipe.prep_time);
    setRecipeInstructions(recipe.instructions);
    setRecipeNotes(recipe.notes || '');
    setRecipeTagsString(recipe.tags.join(', '));
    
    const ings = recipeIngredients.filter(ri => ri.recipe_id === recipe.id);
    setFormIngredients(ings.map(ri => ({
      id: ri.id,
      inventory_item_id: ri.inventory_item_id || '',
      ingredient_name: ri.ingredient_name,
      quantity_required: ri.quantity_required,
      unit: ri.unit
    })));

    setIsEditModalOpen(true);
  };

  const handleAddIngredientRow = () => {
    setFormIngredients(prev => [
      ...prev,
      {
        id: 'form-ing-' + generateUUID(),
        inventory_item_id: '',
        ingredient_name: '',
        quantity_required: '',
        unit: ''
      }
    ]);
  };

  const handleRemoveIngredientRow = (id) => {
    setFormIngredients(prev => prev.filter(ing => ing.id !== id));
  };

  const handleIngredientChange = (id, field, value) => {
    setFormIngredients(prev => prev.map(ing => {
      if (ing.id === id) {
        let updated = { ...ing, [field]: value };

        if (field === 'inventory_item_id' && value !== '') {
          const invItem = inventoryItems.find(ii => ii.id === value);
          if (invItem) {
            updated.ingredient_name = invItem.name;
            updated.unit = invItem.unit;
          }
        } else if (field === 'inventory_item_id' && value === '') {
          updated.ingredient_name = '';
          updated.unit = '';
        }

        return updated;
      }
      return ing;
    }));
  };

  const handleSaveRecipe = (e) => {
    e.preventDefault();
    if (!recipeName) return;

    const validIngredients = formIngredients.filter(ing => 
      ing.ingredient_name.trim() !== '' && Number(ing.quantity_required) > 0
    );

    if (validIngredients.length === 0) {
      alert(language === 'es' ? 'Añade al menos un ingrediente válido con cantidad mayor que cero.' : 'Please add at least one ingredient with a name and a quantity greater than zero.');
      return;
    }

    const tags = recipeTagsString
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    const recipeData = {
      name: recipeName,
      meal_type: recipeMealType,
      servings: Number(recipeServings),
      prep_time: Number(recipePrepTime),
      instructions: recipeInstructions,
      notes: recipeNotes,
      tags: tags
    };

    if (editId) {
      updateRecipe(editId, recipeData, validIngredients);
      addToast(t('recipe_updated'), `${t('recipe_updated_desc')} "${recipeName}".`, 'success');
    } else {
      addRecipe(recipeData, validIngredients);
      addToast(t('recipe_created'), `${t('recipe_created_desc')} "${recipeName}".`, 'success');
    }

    setIsEditModalOpen(false);
  };

  const handleDeleteRecipe = (id, name) => {
    if (confirm(t('confirm_delete_recipe'))) {
      deleteRecipe(id);
      addToast(t('recipe_deleted'), `${t('recipe_deleted_desc')} "${name}".`, 'warning');
      setIsEditModalOpen(false);
    }
  };

  // ==========================================
  // AI ASSISTANT HANDLERS
  // ==========================================

  const handleRunAIGenerator = async () => {
    setAiError('');
    setAiLoading(true);
    setGeneratedRecipe(null);

    try {
      let prompt = '';
      
      if (aiTab === 'idea') {
        if (!aiIdea.trim()) {
          setAiError(language === 'es' ? 'Por favor introduce una idea o antojo.' : 'Please enter an idea or food craving.');
          setAiLoading(false);
          return;
        }
        prompt = buildIdeaPrompt(aiIdea);
      } else {
        // Cocinar con Inventario
        const availableItems = inventoryItems.filter(item => item.quantity_available > 0);
        if (availableItems.length === 0) {
          setAiError(language === 'es' ? 'No tienes ingredientes con stock disponible en tu inventario.' : 'You do not have any ingredients in stock in your inventory.');
          setAiLoading(false);
          return;
        }

        const itemsText = availableItems
          .map(item => `- ${item.name}: ${item.quantity_available} ${item.unit}`)
          .join('\n');
        
        prompt = buildInventoryPrompt(itemsText);
      }

      const recipeJSON = await generateAIRecipe(prompt);
      setGeneratedRecipe(recipeJSON);
    } catch (err) {
      console.error(err);
      setAiError(language === 'es' ? `No se pudo generar la receta. Detalle: ${err.message}` : `Could not generate recipe: ${err.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveAIRecipe = () => {
    if (!generatedRecipe) return;

    // Map ingredients to database schemas (matching by name case-insensitively)
    const ingredients = generatedRecipe.ingredients.map(ing => {
      const matchedItem = inventoryItems.find(ii => 
        ii.name.trim().toLowerCase() === ing.ingredient_name.trim().toLowerCase()
      );
      return {
        inventory_item_id: matchedItem ? matchedItem.id : null,
        ingredient_name: ing.ingredient_name,
        quantity_required: Number(ing.quantity_required),
        unit: ing.unit
      };
    });

    addRecipe(generatedRecipe, ingredients);
    addToast(t('recipe_created'), `${t('recipe_created_desc')} "${generatedRecipe.name}".`, 'success');
    setIsAIModalOpen(false);
  };

  const handleGenerateShoppingListForAI = () => {
    if (!generatedRecipe) return;

    let countAdded = 0;

    generatedRecipe.ingredients.forEach(ing => {
      // Find if we have a matched inventory item
      const matchedItem = inventoryItems.find(ii => 
        ii.name.trim().toLowerCase() === ing.ingredient_name.trim().toLowerCase()
      );

      if (matchedItem) {
        const deficit = Math.max(0, Number(ing.quantity_required) - matchedItem.quantity_available);
        if (deficit > 0) {
          addShoppingItem(
            matchedItem.name,
            Number(deficit.toFixed(2)),
            matchedItem.unit,
            matchedItem.category_id,
            'recipe_requirement'
          );
          countAdded++;
        }
      } else {
        // Not matched, add full required amount
        addShoppingItem(
          ing.ingredient_name,
          Number(Number(ing.quantity_required).toFixed(2)),
          ing.unit,
          null,
          'recipe_requirement'
        );
        countAdded++;
      }
    });

    addToast(
      t('item_added'),
      language === 'es' ? 
        `Se añadieron ${countAdded} ingrediente(s) faltante(s) a la lista de compras.` : 
        `Added ${countAdded} missing ingredient(s) to the shopping list.`,
      'success'
    );
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-title">
          <h1>{t('recipes')}</h1>
          <p>{language === 'es' ? 'Crea y administra recetas de cocina, vincula ingredientes con el stock del inventario y define etiquetas.' : 'Create and edit recipes, link ingredients to live inventory items, and set tags.'}</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setAiIdea('');
              setAiError('');
              setGeneratedRecipe(null);
              setAiLoading(false);
              setIsAIModalOpen(true);
            }}
          >
            ✨ Asistente IA
          </button>
          <button className="btn btn-primary" onClick={openCreateModal}>
            {t('create_recipe')}
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="glass-card" style={{ padding: '16px', marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flexGrow: 1, minWidth: '240px' }}>
          <input
            type="text"
            placeholder={t('search_recipes_placeholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div>
          <select
            value={selectedMealType}
            onChange={(e) => setSelectedMealType(e.target.value)}
            style={{ width: '180px' }}
          >
            <option value="all">{t('all_meal_types')}</option>
            <option value="breakfast">{language === 'es' ? 'Desayunos' : 'Breakfast'}</option>
            <option value="lunch">{language === 'es' ? 'Almuerzos' : 'Lunch'}</option>
            <option value="dinner">{language === 'es' ? 'Cenas' : 'Dinner'}</option>
            <option value="snack">{language === 'es' ? 'Snacks' : 'Snack'}</option>
          </select>
        </div>
      </div>

      {/* Recipes Grid */}
      <div className="recipes-grid">
        {filteredRecipes.length === 0 ? (
          <div className="glass-card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            <p style={{ fontSize: '1.5rem', marginBottom: '8px' }}>🍳</p>
            <p>{t('no_recipes')}</p>
          </div>
        ) : (
          filteredRecipes.map(recipe => (
            <div key={recipe.id} className="glass-card recipe-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <span className={`badge badge-${recipe.meal_type}`}>{language === 'es' && recipe.meal_type === 'breakfast' ? 'desayuno' : language === 'es' && recipe.meal_type === 'lunch' ? 'almuerzo' : language === 'es' && recipe.meal_type === 'dinner' ? 'cena' : recipe.meal_type}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
                  ⏱️ {recipe.prep_time}m
                </span>
              </div>
              
              <h3>{recipe.name}</h3>
              <div className="recipe-card-meta">
                {t('serves')} {recipe.servings}
              </div>

              <div className="recipe-card-instructions">
                {recipe.instructions}
              </div>

              {recipe.tags && recipe.tags.length > 0 && (
                <div className="recipe-tags">
                  {recipe.tags.map((tag, i) => (
                    <span key={i} className="recipe-tag">{tag}</span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                <button
                  className="btn btn-secondary btn-small"
                  style={{ flex: 1 }}
                  onClick={() => {
                    const recipeIngs = recipeIngredients
                      .filter(ri => ri.recipe_id === recipe.id)
                      .map(ri => {
                        const inv = inventoryItems.find(ii => ii.id === ri.inventory_item_id);
                        return { ...ri, available: inv ? inv.quantity_available : 0 };
                      });
                    setSelectedRecipe({ ...recipe, ingredients: recipeIngs });
                  }}
                >
                  {t('view_details')}
                </button>
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => openEditModal(recipe)}
                >
                  {t('edit')}
                </button>
              </div>
            </div>
          ))
        )}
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
            </div>

            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>{t('ingredients')}</h3>
            <ul style={{ listStyle: 'none', paddingLeft: 0, marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {selectedRecipe.ingredients.map(ing => {
                const isShort = ing.available < ing.quantity_required;
                return (
                  <li key={ing.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span>• {ing.ingredient_name}: <strong>{ing.quantity_required} {ing.unit}</strong></span>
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

      {/* Create / Edit Recipe Modal */}
      <Modal
        isOpen={isEditModalOpen}
        title={editId ? t('edit_recipe_details') : t('create_new_recipe')}
        onClose={() => setIsEditModalOpen(false)}
      >
        <form onSubmit={handleSaveRecipe}>
          <div className="form-group">
            <label>{language === 'es' ? 'Nombre de Receta' : 'Recipe Name'}</label>
            <input
              type="text"
              placeholder="e.g. Garlic Herb Salmon"
              value={recipeName}
              onChange={(e) => setRecipeName(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{t('meal_type')}</label>
              <select
                value={recipeMealType}
                onChange={(e) => setRecipeMealType(e.target.value)}
              >
                <option value="breakfast">{language === 'es' ? 'Desayuno' : 'Breakfast'}</option>
                <option value="lunch">{language === 'es' ? 'Almuerzo' : 'Lunch'}</option>
                <option value="dinner">{language === 'es' ? 'Cena' : 'Dinner'}</option>
                <option value="snack">{language === 'es' ? 'Snack' : 'Snack'}</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>{language === 'es' ? 'Porciones Estándar' : 'Standard Servings'}</label>
              <input
                type="number"
                min="1"
                max="50"
                value={recipeServings}
                onChange={(e) => setRecipeServings(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>{language === 'es' ? 'Tiempo de Preparación (minutos)' : 'Prep Time (minutes)'}</label>
              <input
                type="number"
                min="1"
                max="300"
                value={recipePrepTime}
                onChange={(e) => setRecipePrepTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>{t('recipe_tags')}</label>
            <input
              type="text"
              placeholder="e.g. Low carb, High protein, Quick prep"
              value={recipeTagsString}
              onChange={(e) => setRecipeTagsString(e.target.value)}
            />
          </div>

          {/* INGREDIENTS BUILDER */}
          <div className="form-group">
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {t('ingredients')}
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={handleAddIngredientRow}
              >
                {t('add_ingredient_row')}
              </button>
            </label>

            <div className="ingredients-builder" style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto', marginTop: '6px' }}>
              {formIngredients.map((formIng, index) => (
                <div key={formIng.id} className="builder-row">
                  <select
                    value={formIng.inventory_item_id}
                    onChange={(e) => handleIngredientChange(formIng.id, 'inventory_item_id', e.target.value)}
                    style={{ flex: 1, padding: '8px 12px', fontSize: '0.85rem' }}
                  >
                    <option value="">{t('custom_ingredient')}</option>
                    {inventoryItems.map(item => (
                      <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder={language === 'es' ? 'Ingrediente' : 'Ingredient name'}
                    value={formIng.ingredient_name}
                    onChange={(e) => handleIngredientChange(formIng.id, 'ingredient_name', e.target.value)}
                    required
                    style={{ flex: 1.2, padding: '8px 12px', fontSize: '0.85rem' }}
                  />

                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    placeholder={language === 'es' ? 'Cant' : 'Qty'}
                    value={formIng.quantity_required}
                    onChange={(e) => handleIngredientChange(formIng.id, 'quantity_required', e.target.value)}
                    required
                    style={{ width: '80px', padding: '8px 12px', fontSize: '0.85rem' }}
                  />

                  <input
                    type="text"
                    placeholder={language === 'es' ? 'Unid' : 'Unit'}
                    value={formIng.unit}
                    onChange={(e) => handleIngredientChange(formIng.id, 'unit', e.target.value)}
                    required
                    style={{ width: '80px', padding: '8px 12px', fontSize: '0.85rem' }}
                  />

                  <button
                    type="button"
                    className="btn btn-danger btn-small btn-icon"
                    onClick={() => handleRemoveIngredientRow(formIng.id)}
                    style={{ padding: '6px' }}
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>{t('cooking_instructions')}</label>
            <textarea
              placeholder={t('instructions_placeholder')}
              value={recipeInstructions}
              onChange={(e) => setRecipeInstructions(e.target.value)}
              required
              style={{ minHeight: '120px' }}
            />
          </div>

          <div className="form-group">
            <label>{language === 'es' ? 'Notas de Receta (Opcional)' : 'Chef Notes (Optional)'}</label>
            <textarea
              placeholder="Store in freezer, substitute option..."
              value={recipeNotes}
              onChange={(e) => setRecipeNotes(e.target.value)}
              style={{ minHeight: '60px' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
            <div>
              {editId && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDeleteRecipe(editId, recipeName)}
                >
                  {t('delete_recipe')}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsEditModalOpen(false)}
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

      {/* AI ASSISTANT MODAL */}
      <Modal
        isOpen={isAIModalOpen}
        title={language === 'es' ? '✨ Asistente de Recetas con IA' : '✨ AI Recipe Assistant'}
        onClose={() => setIsAIModalOpen(false)}
      >
        <div>
          {/* Sub Tabs */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
            <button
              type="button"
              className={`btn ${aiTab === 'idea' ? 'btn-primary' : 'btn-secondary'} btn-small`}
              onClick={() => { setAiTab('idea'); setGeneratedRecipe(null); setAiError(''); }}
            >
              💡 {language === 'es' ? 'Generar por Idea' : 'Generate by Idea'}
            </button>
            <button
              type="button"
              className={`btn ${aiTab === 'inventory' ? 'btn-primary' : 'btn-secondary'} btn-small`}
              onClick={() => { setAiTab('inventory'); setGeneratedRecipe(null); setAiError(''); }}
            >
              📦 {language === 'es' ? 'Cocinar con mi Inventario' : 'Cook with my Inventory'}
            </button>
          </div>

          {/* Tab Content */}
          {aiTab === 'idea' ? (
            <div className="form-group">
              <label>{language === 'es' ? 'Escribe qué tipo de comida quieres o qué antojo tienes:' : 'Describe what kind of food you want or what you are craving:'}</label>
              <textarea
                value={aiIdea}
                onChange={(e) => setAiIdea(e.target.value)}
                placeholder={language === 'es' ? 'Ej: Almuerzo rápido con pollo, Receta de postre keto de chocolate, Cena elegante de pasta...' : 'e.g. Quick lunch with chicken, Keto chocolate dessert, Elegant pasta dinner...'}
                style={{ minHeight: '80px', marginBottom: '8px' }}
                disabled={aiLoading}
              />
            </div>
          ) : (
            <div className="form-group">
              <label>{language === 'es' ? 'Ingredientes en stock disponibles:' : 'In-stock ingredients available:'}</label>
              {inventoryItems.filter(item => item.quantity_available > 0).length === 0 ? (
                <p style={{ color: 'var(--danger-color)', fontSize: '0.85rem', fontStyle: 'italic', marginBottom: '12px' }}>
                  {language === 'es' ? 'No tienes ingredientes con stock en tu inventario.' : 'You do not have any ingredients in stock in your inventory.'}
                </p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '100px', overflowY: 'auto', padding: '8px', background: 'rgba(0,0,0,0.15)', borderRadius: '8px', marginBottom: '12px' }}>
                  {inventoryItems.filter(item => item.quantity_available > 0).map(item => (
                    <span key={item.id} className="badge badge-success" style={{ fontSize: '0.7rem' }}>
                      {item.name} ({item.quantity_available} {item.unit})
                    </span>
                  ))}
                </div>
              )}
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '12px', fontStyle: 'italic' }}>
                {language === 'es' ? 'La IA creará una receta utilizando únicamente y estrictamente los ingredientes listados arriba.' : 'AI will create a recipe utilizing strictly and solely the ingredients listed above.'}
              </p>
            </div>
          )}

          {/* Error Message */}
          {aiError && (
            <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-color)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.85rem' }}>
              {aiError}
            </div>
          )}

          {/* Trigger Button */}
          {!generatedRecipe && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button className="btn btn-secondary" onClick={() => setIsAIModalOpen(false)} disabled={aiLoading}>
                {t('cancel')}
              </button>
              <button className="btn btn-primary" onClick={handleRunAIGenerator} disabled={aiLoading}>
                {aiLoading ? (
                  <span>✨ {language === 'es' ? 'Diseñando Receta con Gemini...' : 'Designing Recipe with Gemini...'}</span>
                ) : (
                  <span>✨ {language === 'es' ? 'Generar Receta con IA' : 'Generate Recipe with AI'}</span>
                )}
              </button>
            </div>
          )}

          {/* Generated Recipe Result */}
          {generatedRecipe && (
            <div className="glass-card" style={{ background: 'rgba(0,0,0,0.1)', marginTop: '8px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className={`badge badge-${generatedRecipe.meal_type}`}>{language === 'es' && generatedRecipe.meal_type === 'breakfast' ? 'desayuno' : language === 'es' && generatedRecipe.meal_type === 'lunch' ? 'almuerzo' : language === 'es' && generatedRecipe.meal_type === 'dinner' ? 'cena' : generatedRecipe.meal_type}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>⏱️ {generatedRecipe.prep_time} mins • {t('serves')} {generatedRecipe.servings}</span>
              </div>
              
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{generatedRecipe.name}</h3>
              
              {/* Ingredients checks */}
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, borderBottom: '1px solid var(--border-color)', paddingBottom: '2px', marginBottom: '6px' }}>{t('ingredients')}</h4>
                <ul style={{ listStyle: 'none', paddingLeft: 0, display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem' }}>
                  {generatedRecipe.ingredients.map((ing, i) => {
                    const matchedItem = inventoryItems.find(ii => 
                      ii.name.trim().toLowerCase() === ing.ingredient_name.trim().toLowerCase()
                    );
                    const hasStock = matchedItem && matchedItem.quantity_available >= Number(ing.quantity_required);
                    const availText = matchedItem ? `${matchedItem.quantity_available} ${matchedItem.unit}` : '0';

                    return (
                      <li key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>• {ing.ingredient_name}: <strong>{ing.quantity_required} {ing.unit}</strong></span>
                        {matchedItem ? (
                          <span style={{ fontSize: '0.75rem', color: hasStock ? 'var(--success-color)' : 'var(--warning-color)' }}>
                            ({hasStock ? (language === 'es' ? 'En stock' : 'In stock') : `${language === 'es' ? 'Stock corto: hay' : 'Short: has'} ${availText}`})
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({language === 'es' ? 'No inventariado' : 'Not inventoried'})</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Instructions */}
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, borderBottom: '1px solid var(--border-color)', paddingBottom: '2px', marginBottom: '6px' }}>{t('instructions')}</h4>
                <div style={{ whiteSpace: 'pre-line', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  {generatedRecipe.instructions}
                </div>
              </div>

              {/* Notes */}
              {generatedRecipe.notes && (
                <div>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, borderBottom: '1px solid var(--border-color)', paddingBottom: '2px', marginBottom: '6px' }}>{t('chef_notes')}</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>{generatedRecipe.notes}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '8px' }}>
                <button className="btn btn-secondary btn-small" onClick={() => setGeneratedRecipe(null)}>
                  🔄 {language === 'es' ? 'Volver a intentar' : 'Try Again'}
                </button>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary btn-small" onClick={handleGenerateShoppingListForAI}>
                    🛒 {language === 'es' ? 'Generar Lista de Compra' : 'Generate Shopping List'}
                  </button>
                  <button className="btn btn-success btn-small" onClick={handleSaveAIRecipe}>
                    💾 {language === 'es' ? 'Guardar Receta' : 'Save Recipe'}
                  </button>
                </div>
              </div>
            </div>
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

export default RecipeView;
