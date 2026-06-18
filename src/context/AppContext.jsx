import React, { createContext, useState, useEffect, useContext } from 'react';
import { initializeDB, saveTable, generateUUID, getTodayString } from '../utils/db';
import { translations } from '../utils/translations';

const AppContext = createContext();

export const useApp = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const [db, setDb] = useState(() => initializeDB());

  // Deconstruct db state for easier local access
  const [categories, setCategories] = useState(db.categories);
  const [subgroups, setSubgroups] = useState(db.subgroups);
  const [inventoryItems, setInventoryItems] = useState(db.inventoryItems);
  const [recipes, setRecipes] = useState(db.recipes);
  const [recipeIngredients, setRecipeIngredients] = useState(db.recipeIngredients);
  const [mealCalendar, setMealCalendar] = useState(db.mealCalendar);
  const [movements, setMovements] = useState(db.movements);
  const [shoppingListItems, setShoppingListItems] = useState(db.shoppingListItems);

  // Synchronize states with localStorage when they change
  useEffect(() => { saveTable('hm_categories', categories); }, [categories]);
  useEffect(() => { saveTable('hm_subgroups', subgroups); }, [subgroups]);
  useEffect(() => { saveTable('hm_inventory_items', inventoryItems); }, [inventoryItems]);
  useEffect(() => { saveTable('hm_recipes', recipes); }, [recipes]);

  // Translation Support State
  const [language, setLanguage] = useState(() => localStorage.getItem('hm_lang') || 'es');

  useEffect(() => {
    localStorage.setItem('hm_lang', language);
  }, [language]);

  const t = (key) => {
    return translations[language]?.[key] || translations['en']?.[key] || key;
  };
  useEffect(() => { saveTable('hm_recipe_ingredients', recipeIngredients); }, [recipeIngredients]);
  useEffect(() => { saveTable('hm_meal_calendar', mealCalendar); }, [mealCalendar]);
  useEffect(() => { saveTable('hm_movements', movements); }, [movements]);
  useEffect(() => { saveTable('hm_shopping_list', shoppingListItems); }, [shoppingListItems]);

  // ==========================================
  // CATEGORIES & SUBGROUPS ACTIONS
  // ==========================================

  const addCategory = (name, description = '') => {
    const newCat = { id: 'cat-' + generateUUID(), name, description };
    setCategories(prev => [...prev, newCat]);
    return newCat;
  };

  const updateCategory = (id, name, description = '') => {
    setCategories(prev => prev.map(c => c.id === id ? { ...c, name, description } : c));
  };

  const deleteCategory = (id) => {
    // Prevent deleting 'cat-other'
    if (id === 'cat-other') return;
    
    // Remove category
    setCategories(prev => prev.filter(c => c.id !== id));
    
    // Remove or reassign subgroups belonging to this category
    setSubgroups(prev => prev.filter(s => s.category_id !== id));
    
    // Reassign inventory items in this category to 'Other'
    setInventoryItems(prev => prev.map(item => 
      item.category_id === id ? { ...item, category_id: 'cat-other', subgroup_id: null } : item
    ));
  };

  const addSubgroup = (category_id, name, description = '') => {
    const newSub = { id: 'sub-' + generateUUID(), category_id, name, description };
    setSubgroups(prev => [...prev, newSub]);
    return newSub;
  };

  const updateSubgroup = (id, category_id, name, description = '') => {
    setSubgroups(prev => prev.map(s => s.id === id ? { ...s, category_id, name, description } : s));
  };

  const deleteSubgroup = (id) => {
    setSubgroups(prev => prev.filter(s => s.id !== id));
    // Reassign items in this subgroup to null
    setInventoryItems(prev => prev.map(item => 
      item.subgroup_id === id ? { ...item, subgroup_id: null } : item
    ));
  };

  // ==========================================
  // RECIPES ACTIONS
  // ==========================================

  const addRecipe = (recipeData, ingredientsList) => {
    const recipeId = 'rec-' + generateUUID();
    const newRecipe = {
      id: recipeId,
      name: recipeData.name,
      meal_type: recipeData.meal_type, // 'breakfast' | 'lunch' | 'dinner' | 'snack'
      servings: Number(recipeData.servings) || 2,
      prep_time: Number(recipeData.prep_time) || 15,
      instructions: recipeData.instructions,
      notes: recipeData.notes || '',
      tags: recipeData.tags || []
    };

    const newIngredients = ingredientsList.map(ing => ({
      id: 'ri-' + generateUUID(),
      recipe_id: recipeId,
      inventory_item_id: ing.inventory_item_id || null,
      ingredient_name: ing.ingredient_name || '',
      quantity_required: Number(ing.quantity_required) || 0,
      unit: ing.unit || ''
    }));

    setRecipes(prev => [...prev, newRecipe]);
    setRecipeIngredients(prev => [...prev, ...newIngredients]);
  };

  const updateRecipe = (recipeId, recipeData, ingredientsList) => {
    setRecipes(prev => prev.map(r => r.id === recipeId ? {
      ...r,
      name: recipeData.name,
      meal_type: recipeData.meal_type,
      servings: Number(recipeData.servings) || 2,
      prep_time: Number(recipeData.prep_time) || 15,
      instructions: recipeData.instructions,
      notes: recipeData.notes || '',
      tags: recipeData.tags || []
    } : r));

    // Rebuild ingredients list for this recipe
    setRecipeIngredients(prev => {
      const filtered = prev.filter(ri => ri.recipe_id !== recipeId);
      const newIngs = ingredientsList.map(ing => ({
        id: ing.id || 'ri-' + generateUUID(),
        recipe_id: recipeId,
        inventory_item_id: ing.inventory_item_id || null,
        ingredient_name: ing.ingredient_name || '',
        quantity_required: Number(ing.quantity_required) || 0,
        unit: ing.unit || ''
      }));
      return [...filtered, ...newIngs];
    });
  };

  const deleteRecipe = (recipeId) => {
    setRecipes(prev => prev.filter(r => r.id !== recipeId));
    setRecipeIngredients(prev => prev.filter(ri => ri.recipe_id !== recipeId));
    // Clean up calendar slots planned with this recipe
    setMealCalendar(prev => prev.filter(mc => mc.recipe_id !== recipeId));
  };

  // ==========================================
  // INVENTORY ITEMS & MOVEMENTS ACTIONS
  // ==========================================

  const addInventoryItem = (itemData) => {
    const itemId = 'item-' + generateUUID();
    const newItem = {
      id: itemId,
      name: itemData.name,
      category_id: itemData.category_id || 'cat-other',
      subgroup_id: itemData.subgroup_id || null,
      quantity_available: Number(itemData.quantity_available) || 0,
      unit: itemData.unit || 'pcs',
      minimum_quantity: Number(itemData.minimum_quantity) || 0,
      location: itemData.location || 'Pantry',
      expiration_date: itemData.expiration_date || null,
      notes: itemData.notes || ''
    };

    setInventoryItems(prev => [...prev, newItem]);

    // Log initial stock creation movement
    const movement = {
      id: 'mov-' + generateUUID(),
      inventory_item_id: itemId,
      movement_type: 'entry',
      quantity: newItem.quantity_available,
      unit: newItem.unit,
      source: 'manual_adjustment',
      source_id: null,
      notes: 'Initial inventory item created',
      created_at: new Date().toISOString()
    };
    setMovements(prev => [movement, ...prev]);
  };

  const updateInventoryItem = (itemId, updatedData) => {
    setInventoryItems(prev => prev.map(item => {
      if (item.id === itemId) {
        const oldQty = item.quantity_available;
        const newQty = Number(updatedData.quantity_available);
        
        // If stock changed manually, log a movement
        if (oldQty !== newQty) {
          const diff = newQty - oldQty;
          const movement = {
            id: 'mov-' + generateUUID(),
            inventory_item_id: itemId,
            movement_type: diff > 0 ? 'entry' : 'exit',
            quantity: Math.abs(diff),
            unit: updatedData.unit || item.unit,
            source: 'manual_adjustment',
            source_id: null,
            notes: updatedData.movement_note || 'Manual stock update',
            created_at: new Date().toISOString()
          };
          setMovements(m => [movement, ...m]);
        }

        return {
          ...item,
          name: updatedData.name,
          category_id: updatedData.category_id,
          subgroup_id: updatedData.subgroup_id || null,
          quantity_available: newQty,
          unit: updatedData.unit,
          minimum_quantity: Number(updatedData.minimum_quantity),
          location: updatedData.location,
          expiration_date: updatedData.expiration_date || null,
          notes: updatedData.notes || ''
        };
      }
      return item;
    }));
  };

  const adjustStock = (itemId, changeAmount, notes = '') => {
    let movementLogged = null;
    setInventoryItems(prev => prev.map(item => {
      if (item.id === itemId) {
        const currentQty = item.quantity_available;
        const targetQty = Math.max(0, currentQty + changeAmount);
        const actualChange = targetQty - currentQty;

        if (actualChange !== 0) {
          movementLogged = {
            id: 'mov-' + generateUUID(),
            inventory_item_id: itemId,
            movement_type: actualChange > 0 ? 'entry' : 'exit',
            quantity: Math.abs(actualChange),
            unit: item.unit,
            source: 'manual_adjustment',
            source_id: null,
            notes: notes || `Quick adjustment of ${changeAmount > 0 ? '+' : ''}${changeAmount} ${item.unit}`,
            created_at: new Date().toISOString()
          };
        }

        return { ...item, quantity_available: targetQty };
      }
      return item;
    }));

    if (movementLogged) {
      setMovements(prev => [movementLogged, ...prev]);
    }
  };

  const deleteInventoryItem = (itemId) => {
    setInventoryItems(prev => prev.filter(item => item.id !== itemId));
    // Clear associations in recipe ingredients
    setRecipeIngredients(prev => prev.map(ri => 
      ri.inventory_item_id === itemId ? { ...ri, inventory_item_id: null } : ri
    ));
    // Remove related shopping list items
    setShoppingListItems(prev => prev.filter(sli => sli.inventory_item_id !== itemId));
    // Clean movements for deleted item
    setMovements(prev => prev.filter(mov => mov.inventory_item_id !== itemId));
  };

  // ==========================================
  // CALENDAR ACTIONS & COOKED LOGIC
  // ==========================================

  const planMeal = (date, meal_type, recipe_id, servings_planned) => {
    const newPlan = {
      id: 'mc-' + generateUUID(),
      date,
      meal_type, // 'breakfast' | 'lunch' | 'dinner'
      recipe_id,
      servings_planned: Number(servings_planned) || 2,
      cooked_status: false,
      cooked_at: null
    };
    setMealCalendar(prev => [...prev, newPlan]);
  };

  const updatePlannedMeal = (id, updates) => {
    setMealCalendar(prev => prev.map(mc => mc.id === id ? {
      ...mc,
      date: updates.date || mc.date,
      meal_type: updates.meal_type || mc.meal_type,
      recipe_id: updates.recipe_id || mc.recipe_id,
      servings_planned: Number(updates.servings_planned) || mc.servings_planned
    } : mc));
  };

  const deletePlannedMeal = (id) => {
    // If it was already cooked, we might want to warn the user, but we will simply delete the slot.
    // If cooked, we don't restore inventory unless the user clicks "Undo Cooked" first.
    setMealCalendar(prev => prev.filter(mc => mc.id !== id));
  };

  const cookMeal = (mealId) => {
    const meal = mealCalendar.find(mc => mc.id === mealId);
    if (!meal || meal.cooked_status) return { success: false, warnings: [] };

    const recipe = recipes.find(r => r.id === meal.recipe_id);
    if (!recipe) return { success: false, warnings: ['Recipe not found.'] };

    const ingredients = recipeIngredients.filter(ri => ri.recipe_id === recipe.id);
    const servingsRatio = meal.servings_planned / recipe.servings;
    const warnings = [];
    const newMovements = [];

    // Map to check inventory changes
    let inventoryUpdated = false;

    setInventoryItems(prevItems => {
      const updatedItems = prevItems.map(item => {
        // Find if this item is used in the recipe
        const recipeIng = ingredients.find(ri => ri.inventory_item_id === item.id);
        if (recipeIng) {
          const qtyRequired = recipeIng.quantity_required * servingsRatio;
          
          if (item.quantity_available < qtyRequired) {
            warnings.push(
              `Insufficient stock for "${item.name}". Required: ${qtyRequired.toFixed(2)} ${item.unit}, Available: ${item.quantity_available.toFixed(2)} ${item.unit}`
            );
          }

          const newQty = Math.max(0, item.quantity_available - qtyRequired);
          inventoryUpdated = true;

          // Log movement
          newMovements.push({
            id: 'mov-' + generateUUID(),
            inventory_item_id: item.id,
            movement_type: 'exit',
            quantity: qtyRequired,
            unit: item.unit,
            source: 'recipe_cook',
            source_id: mealId,
            notes: `Used in recipe "${recipe.name}" (${meal.servings_planned} servings)`,
            created_at: new Date().toISOString()
          });

          return { ...item, quantity_available: newQty };
        }
        return item;
      });

      return updatedItems;
    });

    // Save movements if any
    if (newMovements.length > 0) {
      setMovements(prev => [...newMovements, ...prev]);
    }

    // Set meal as cooked
    setMealCalendar(prev => prev.map(mc => mc.id === mealId ? {
      ...mc,
      cooked_status: true,
      cooked_at: new Date().toISOString()
    } : mc));

    return { success: true, warnings };
  };

  const undoCookMeal = (mealId) => {
    const meal = mealCalendar.find(mc => mc.id === mealId);
    if (!meal || !meal.cooked_status) return;

    // Find movements logged by this cooking event
    const cookMovements = movements.filter(mov => mov.source === 'recipe_cook' && mov.source_id === mealId);

    // Restore stock
    setInventoryItems(prevItems => {
      return prevItems.map(item => {
        const mov = cookMovements.find(m => m.inventory_item_id === item.id);
        if (mov) {
          // Log an compensating entry movement for audit trail
          const undoMov = {
            id: 'mov-' + generateUUID(),
            inventory_item_id: item.id,
            movement_type: 'entry',
            quantity: mov.quantity,
            unit: item.unit,
            source: 'undo_recipe_cook',
            source_id: mealId,
            notes: `Restored stock from undo cooked meal`,
            created_at: new Date().toISOString()
          };
          
          // Add this compensating movement
          setMovements(prev => [undoMov, ...prev]);

          return {
            ...item,
            quantity_available: item.quantity_available + mov.quantity
          };
        }
        return item;
      });
    });

    // Remove the original cooking movements from state to clean history,
    // or keep them and just filter out. Let's keep the history but remove the link
    // to prevent double-undo. Actually, deleting original cook movements is easiest.
    setMovements(prev => prev.filter(mov => !(mov.source === 'recipe_cook' && mov.source_id === mealId)));

    // Revert cooked status
    setMealCalendar(prev => prev.map(mc => mc.id === mealId ? {
      ...mc,
      cooked_status: false,
      cooked_at: null
    } : mc));
  };

  // ==========================================
  // SHOPPING LIST ACTIONS
  // ==========================================

  const addShoppingItem = (name, suggested_quantity, unit, category_id = null, reason = 'manual') => {
    const newItem = {
      id: 'sli-' + generateUUID(),
      inventory_item_id: null,
      name,
      suggested_quantity: Number(suggested_quantity) || 1,
      unit,
      category_id,
      reason, // 'low_stock' | 'recipe_requirement' | 'out_of_stock' | 'manual'
      purchased_status: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    setShoppingListItems(prev => [...prev, newItem]);
  };

  const toggleShoppingItemPurchased = (id) => {
    setShoppingListItems(prev => prev.map(sli => sli.id === id ? {
      ...sli,
      purchased_status: !sli.purchased_status,
      updated_at: new Date().toISOString()
    } : sli));
  };

  const deleteShoppingItem = (id) => {
    setShoppingListItems(prev => prev.filter(sli => sli.id !== id));
  };

  const clearPurchased = () => {
    setShoppingListItems(prev => prev.filter(sli => !sli.purchased_status));
  };

  const purchaseCheckedItems = () => {
    const checkedItems = shoppingListItems.filter(sli => sli.purchased_status);
    if (checkedItems.length === 0) return;

    // Add purchased quantities back to inventory
    setInventoryItems(prevItems => {
      return prevItems.map(item => {
        // Find shopping items linked to this product
        const purchasedGroup = checkedItems.filter(sli => sli.inventory_item_id === item.id);
        if (purchasedGroup.length > 0) {
          const totalAdded = purchasedGroup.reduce((sum, current) => sum + current.suggested_quantity, 0);
          
          // Log movements for each purchased item
          purchasedGroup.forEach(purchased => {
            const movement = {
              id: 'mov-' + generateUUID(),
              inventory_item_id: item.id,
              movement_type: 'entry',
              quantity: purchased.suggested_quantity,
              unit: item.unit,
              source: 'purchase_list',
              source_id: purchased.id,
              notes: `Purchased via Shopping List (${purchased.reason})`,
              created_at: new Date().toISOString()
            };
            setMovements(m => [movement, ...m]);
          });

          return {
            ...item,
            quantity_available: item.quantity_available + totalAdded
          };
        }
        return item;
      });
    });

    // Handle non-inventoried items or items with null ID that were purchased.
    // We can't add them to inventory automatically because they don't map to anything,
    // but we remove them from the shopping list.
    
    // Remove all checked/purchased items from the shopping list
    setShoppingListItems(prev => prev.filter(sli => !sli.purchased_status));
  };

  const generateShoppingList = () => {
    // 1. Calculate future recipe requirements (from today onwards, unpaid/uncooked meals)
    const today = getTodayString();
    const futureMeals = mealCalendar.filter(mc => !mc.cooked_status && mc.date >= today);

    // Map to keep track of total requirements by inventory_item_id (or ingredient name for custom items)
    const recipeRequirements = {}; 
    const unlinkedRecipeRequirements = {}; // For ingredients not linked to inventory items

    futureMeals.forEach(meal => {
      const recipe = recipes.find(r => r.id === meal.recipe_id);
      if (!recipe) return;

      const ingredients = recipeIngredients.filter(ri => ri.recipe_id === recipe.id);
      const servingsRatio = meal.servings_planned / recipe.servings;

      ingredients.forEach(ing => {
        const qtyNeeded = ing.quantity_required * servingsRatio;

        if (ing.inventory_item_id) {
          if (!recipeRequirements[ing.inventory_item_id]) {
            recipeRequirements[ing.inventory_item_id] = {
              qty: 0,
              meals: []
            };
          }
          recipeRequirements[ing.inventory_item_id].qty += qtyNeeded;
          recipeRequirements[ing.inventory_item_id].meals.push({
            name: recipe.name,
            date: meal.date,
            qty: qtyNeeded,
            unit: ing.unit
          });
        } else {
          // Unlinked ingredients (e.g. "fresh parsley")
          const cleanName = ing.ingredient_name.trim().toLowerCase();
          if (!unlinkedRecipeRequirements[cleanName]) {
            unlinkedRecipeRequirements[cleanName] = {
              name: ing.ingredient_name,
              qty: 0,
              unit: ing.unit,
              meals: []
            };
          }
          unlinkedRecipeRequirements[cleanName].qty += qtyNeeded;
          unlinkedRecipeRequirements[cleanName].meals.push({
            name: recipe.name,
            date: meal.date,
            qty: qtyNeeded,
            unit: ing.unit
          });
        }
      });
    });

    // 2. Scan all inventory items to check:
    //    a) If it is below its minimum_quantity (low stock gap)
    //    b) If it is needed for future meals (taking into account available stock)
    const newShoppingList = [];

    inventoryItems.forEach(item => {
      const futureReq = recipeRequirements[item.id] ? recipeRequirements[item.id].qty : 0;
      const available = item.quantity_available;
      const minimum = item.minimum_quantity;

      // We need to buy:
      // - Enough to satisfy future recipes
      // - Enough to keep minimum stock after recipes are cooked,
      // But standard MVP formula: suggested buy = Math.max(0, Math.max(minimum, futureReq) - available)
      // This ensures available + buy >= minimum and available + buy >= futureReq
      const suggestedBuy = Math.max(0, Math.max(minimum, futureReq) - available);

      if (suggestedBuy > 0) {
        let reason = 'low_stock';
        let reasonDesc = '';

        if (available === 0) {
          reason = 'out_of_stock';
        }

        const details = [];
        if (available < minimum) {
          details.push(`Low stock (Min: ${minimum} ${item.unit}, Avail: ${available} ${item.unit})`);
        }
        if (futureReq > 0) {
          reason = 'recipe_requirement';
          const mealList = recipeRequirements[item.id].meals.map(m => 
            `for ${m.name} on ${m.date} (${m.qty.toFixed(2)} ${m.unit})`
          ).join(', ');
          details.push(`Required for planned meals: ${futureReq.toFixed(2)} ${item.unit} (${mealList})`);
        }

        newShoppingList.push({
          id: 'sli-' + generateUUID(),
          inventory_item_id: item.id,
          name: item.name,
          suggested_quantity: Number(suggestedBuy.toFixed(2)),
          unit: item.unit,
          category_id: item.category_id,
          reason: reason, // 'low_stock' | 'recipe_requirement' | 'out_of_stock'
          reason_description: details.join(' & '),
          purchased_status: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }
    });

    // 3. Add unlinked recipe ingredients to the shopping list
    Object.keys(unlinkedRecipeRequirements).forEach(key => {
      const req = unlinkedRecipeRequirements[key];
      const mealList = req.meals.map(m => 
        `for ${m.name} on ${m.date} (${m.qty.toFixed(2)} ${m.unit})`
      ).join(', ');

      newShoppingList.push({
        id: 'sli-' + generateUUID(),
        inventory_item_id: null,
        name: req.name,
        suggested_quantity: Number(req.qty.toFixed(2)),
        unit: req.unit,
        category_id: null,
        reason: 'recipe_requirement',
        reason_description: `Required for planned meals: ${req.qty.toFixed(2)} ${req.unit} (${mealList})`,
        purchased_status: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    });

    // Merge new shopping list items with existing ones
    // Preserving manual entries that have reason = 'manual'
    const manualEntries = shoppingListItems.filter(sli => sli.reason === 'manual' && !sli.purchased_status);
    
    // We replace the calculated ones with fresh calculations, preserving manual additions
    setShoppingListItems([...manualEntries, ...newShoppingList]);
  };

  return (
    <AppContext.Provider value={{
      categories,
      subgroups,
      inventoryItems,
      recipes,
      recipeIngredients,
      mealCalendar,
      movements,
      shoppingListItems,

      // Category / Subgroup methods
      addCategory,
      updateCategory,
      deleteCategory,
      addSubgroup,
      updateSubgroup,
      deleteSubgroup,

      // Recipe methods
      addRecipe,
      updateRecipe,
      deleteRecipe,

      // Inventory methods
      addInventoryItem,
      updateInventoryItem,
      adjustStock,
      deleteInventoryItem,

      // Calendar methods
      planMeal,
      updatePlannedMeal,
      deletePlannedMeal,
      cookMeal,
      undoCookMeal,

      // Shopping list methods
      addShoppingItem,
      toggleShoppingItemPurchased,
      deleteShoppingItem,
      clearPurchased,
      purchaseCheckedItems,
      generateShoppingList,

      // Translations
      language,
      setLanguage,
      t
    }}>
      {children}
    </AppContext.Provider>
  );
};
