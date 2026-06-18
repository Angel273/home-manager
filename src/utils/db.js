// Database helper and Seed data for Home Manager (Spanish units & translations)

export const generateUUID = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

// Initial Categories
const defaultCategories = [
  { id: 'cat-proteins', name: 'Proteins', description: 'Meats, eggs, fish, and other protein sources' },
  { id: 'cat-carbs', name: 'Carbohydrates', description: 'Grains, pasta, bread, and potatoes' },
  { id: 'cat-vegetables', name: 'Vegetables', description: 'Fresh, frozen, or canned vegetables' },
  { id: 'cat-fruits', name: 'Fruits', description: 'Fresh and dried fruits' },
  { id: 'cat-dairy', name: 'Dairy', description: 'Milk, cheese, butter, and yogurt' },
  { id: 'cat-fats', name: 'Fats', description: 'Oils, nuts, seeds, and spreads' },
  { id: 'cat-seasonings', name: 'Seasonings', description: 'Spices, herbs, salt, and pepper' },
  { id: 'cat-sauces', name: 'Sauces', description: 'Condiments, dressings, and cooking sauces' },
  { id: 'cat-drinks', name: 'Drinks', description: 'Water, juices, sodas, and teas' },
  { id: 'cat-other', name: 'Other', description: 'Household goods and miscellaneous items' }
];

// Initial Subgroups
const defaultSubgroups = [
  { id: 'sub-chicken', category_id: 'cat-proteins', name: 'Pollo', description: 'Pechugas, muslos, pollo entero' },
  { id: 'sub-beef', category_id: 'cat-proteins', name: 'Res', description: 'Carne molida, bistec, cortes' },
  { id: 'sub-pork', category_id: 'cat-proteins', name: 'Cerdo', description: 'Chuletas, tocino, lomo' },
  { id: 'sub-eggs', category_id: 'cat-proteins', name: 'Huevos', description: 'Huevos de gallina, codorniz' },
  { id: 'sub-turkey', category_id: 'cat-proteins', name: 'Pavo', description: 'Pechuga de pavo, carne molida' },
  { id: 'sub-seafood', category_id: 'cat-proteins', name: 'Mariscos', description: 'Pescado, camarón, salmón' },
  
  { id: 'sub-rice', category_id: 'cat-carbs', name: 'Arroz', description: 'Arroz blanco, integral, jazmín' },
  { id: 'sub-pasta', category_id: 'cat-carbs', name: 'Pasta', description: 'Espagueti, penne, fideos' },
  { id: 'sub-bread', category_id: 'cat-carbs', name: 'Pan', description: 'Pan de caja, bolillos, baguettes' },
  { id: 'sub-potatoes', category_id: 'cat-carbs', name: 'Papas', description: 'Papas, camote' },
  { id: 'sub-tortillas', category_id: 'cat-carbs', name: 'Tortillas', description: 'Tortillas de maíz y harina' },
  { id: 'sub-oats', category_id: 'cat-carbs', name: 'Avena', description: 'Avena en hojuelas' },

  { id: 'sub-broccoli', category_id: 'cat-vegetables', name: 'Brócoli', description: 'Brócoli fresco o congelado' },
  { id: 'sub-spinach', category_id: 'cat-vegetables', name: 'Espinaca', description: 'Espinacas tiernas' },
  { id: 'sub-cabbage', category_id: 'cat-vegetables', name: 'Col', description: 'Col morada y verde' },
  { id: 'sub-zucchini', category_id: 'cat-vegetables', name: 'Calabacita', description: 'Calabacita verde y amarilla' },
  { id: 'sub-onion', category_id: 'cat-vegetables', name: 'Cebolla', description: 'Cebolla blanca, morada, amarilla' },
  { id: 'sub-pepper', category_id: 'cat-vegetables', name: 'Pimiento', description: 'Pimientos morrones' }
];

// Initial Inventory Items (Units instead of Kg/L)
const defaultInventoryItems = [
  { id: 'item-chicken', name: 'Pechuga de Pollo', category_id: 'cat-proteins', subgroup_id: 'sub-chicken', quantity_available: 10, unit: 'pzas', minimum_quantity: 4, location: 'Freezer', expiration_date: '2026-09-30', notes: 'Ricas en proteína' },
  { id: 'item-beef', name: 'Carne Molida de Res', category_id: 'cat-proteins', subgroup_id: 'sub-beef', quantity_available: 1, unit: 'paquetes', minimum_quantity: 3, location: 'Freezer', expiration_date: '2026-08-15', notes: 'Para tacos o hamburguesas' }, // Low stock
  { id: 'item-pork', name: 'Chuletas de Cerdo', category_id: 'cat-proteins', subgroup_id: 'sub-pork', quantity_available: 6, unit: 'pzas', minimum_quantity: 3, location: 'Fridge', expiration_date: '2026-06-25', notes: 'Comprar frescas' },
  { id: 'item-eggs', name: 'Huevos', category_id: 'cat-proteins', subgroup_id: 'sub-eggs', quantity_available: 3, unit: 'pzas', minimum_quantity: 12, location: 'Fridge', expiration_date: '2026-07-02', notes: 'Básico para desayunos' }, // Low stock
  { id: 'item-broccoli', name: 'Brócoli', category_id: 'cat-vegetables', subgroup_id: 'sub-broccoli', quantity_available: 3, unit: 'pzas', minimum_quantity: 2, location: 'Fridge', expiration_date: '2026-06-22', notes: 'Desinfectar antes de usar' },
  { id: 'item-spinach', name: 'Espinaca', category_id: 'cat-vegetables', subgroup_id: 'sub-spinach', quantity_available: 1, unit: 'bolsas', minimum_quantity: 2, location: 'Fridge', expiration_date: '2026-06-21', notes: 'Se marchita rápido' }, // Low stock
  { id: 'item-zucchini', name: 'Calabacita', category_id: 'cat-vegetables', subgroup_id: 'sub-zucchini', quantity_available: 3, unit: 'pzas', minimum_quantity: 2, location: 'Fridge', expiration_date: '2026-06-24', notes: 'Orgánicas' },
  { id: 'item-cheese', name: 'Queso Crema', category_id: 'cat-dairy', subgroup_id: null, quantity_available: 1, unit: 'pzas', minimum_quantity: 2, location: 'Fridge', expiration_date: '2026-07-10', notes: 'Para guisados y postres' }, // Low stock
  { id: 'item-yogurt', name: 'Yogur Griego', category_id: 'cat-dairy', subgroup_id: null, quantity_available: 5, unit: 'tazas', minimum_quantity: 2, location: 'Fridge', expiration_date: '2026-07-05', notes: 'Sin azúcar, natural' },
  { id: 'item-nuts', name: 'Nueces Mixtas', category_id: 'cat-fats', subgroup_id: null, quantity_available: 10, unit: 'puñados', minimum_quantity: 4, location: 'Pantry', expiration_date: '2026-12-31', notes: 'Almendras y nueces' },
  { id: 'item-oil', name: 'Aceite de Oliva', category_id: 'cat-fats', subgroup_id: null, quantity_available: 60, unit: 'cdas', minimum_quantity: 20, location: 'Pantry', expiration_date: '2027-06-01', notes: 'Extra virgen' },
  { id: 'item-salt', name: 'Sal Marina', category_id: 'cat-seasonings', subgroup_id: null, quantity_available: 100, unit: 'pizcas', minimum_quantity: 20, location: 'Pantry', expiration_date: null, notes: 'Sal fina' },
  { id: 'item-pepper', name: 'Pimienta Negra', category_id: 'cat-seasonings', subgroup_id: null, quantity_available: 50, unit: 'pizcas', minimum_quantity: 10, location: 'Pantry', expiration_date: null, notes: 'Molida gruesa' },
  { id: 'item-garlic', name: 'Ajo en Polvo', category_id: 'cat-seasonings', subgroup_id: null, quantity_available: 30, unit: 'cdtas', minimum_quantity: 10, location: 'Pantry', expiration_date: null, notes: 'Orgánico' },
  { id: 'item-greensauce', name: 'Salsa Verde', category_id: 'cat-sauces', subgroup_id: null, quantity_available: 4, unit: 'tazas', minimum_quantity: 2, location: 'Pantry', expiration_date: '2026-10-15', notes: 'Salsa verde de tomatillo suave' }
];

// Initial Recipes (translated names & updated quantities)
const defaultRecipes = [
  {
    id: 'rec-chicken-broccoli',
    name: 'Pollo con Brócoli Bajo en Carbohidratos',
    meal_type: 'dinner',
    servings: 2,
    prep_time: 25,
    instructions: '1. Corta la pechuga de pollo en cubos pequeños.\n2. Lava y corta el brócoli en piezas medianas.\n3. Calienta el aceite de oliva en una sartén a fuego medio.\n4. Condimenta el pollo con sal y ajo en polvo, y saltéalo por 8-10 minutos hasta que esté dorado.\n5. Agrega el brócoli y cocina al vapor con 2 cucharadas de agua, tapado, por 5 minutos.\n6. Incorpora la barra de queso crema y mezcla continuamente hasta que se derrita por completo, cubriendo el pollo y el brócoli.\n7. Sirve caliente.',
    notes: 'Receta alta en proteínas, baja en carbohidratos.',
    tags: ['Bajo en carbohidratos', 'Alto en proteínas', 'Keto friendly']
  },
  {
    id: 'rec-eggs-spinach',
    name: 'Huevos con Espinaca',
    meal_type: 'breakfast',
    servings: 1,
    prep_time: 10,
    instructions: '1. Lava bien las hojas de espinaca fresca.\n2. Calienta el aceite de oliva en una sartén antiadherente a fuego medio.\n3. Añade la espinaca y saltea por 2 minutos hasta que se reduzca.\n4. En un tazón pequeño, bate los huevos con una pizca de sal.\n5. Vierte los huevos batidos sobre la espinaca y revuelve suavemente por 3-4 minutos hasta cocinar por completo.\n6. Sirve inmediatamente.',
    notes: 'Desayuno rápido y nutritivo.',
    tags: ['Alto en proteínas', 'Económico', 'Rápida preparación']
  },
  {
    id: 'rec-beef-zucchini',
    name: 'Carne Molida con Calabacitas',
    meal_type: 'lunch',
    servings: 2,
    prep_time: 30,
    instructions: '1. Lava y corta las calabacitas en cubos pequeños.\n2. Calienta el aceite en una sartén grande.\n3. Agrega la carne molida de res y condimenta con sal. Cocina desmoronando la carne con una espátula por 8-10 minutos hasta que dore.\n4. Retira el exceso de grasa si lo deseas.\n5. Agrega las calabacitas picadas y la pimienta negra.\n6. Tapa y cocina a fuego medio-bajo por 8-10 minutos hasta que las calabacitas estén suaves.\n7. Sirve caliente.',
    notes: 'Receta muy sencilla, ideal para preparar con anticipación.',
    tags: ['Meal prep', 'Bajo en carbohidratos', 'Alto en proteínas']
  },
  {
    id: 'rec-pork-sauce',
    name: 'Chuletas de Cerdo en Salsa Verde',
    meal_type: 'lunch',
    servings: 2,
    prep_time: 45,
    instructions: '1. Corta las chuletas de cerdo en cubos medianos.\n2. Sella el cerdo en una olla con un poco de aceite a fuego medio-alto hasta dorar (unos 10 mins).\n3. Vierte la salsa verde sobre las chuletas doradas y agrega la sal.\n4. Reduce el fuego a bajo, tapa la olla y cocina a fuego lento por 30 minutos hasta que la carne esté tierna.\n5. Sirve caliente con arroz o tortillas.',
    notes: 'Clásico sabroso, se puede congelar.',
    tags: ['Congelable', 'Alto en proteínas']
  },
  {
    id: 'rec-yogurt-nuts',
    name: 'Yogur Griego con Nueces',
    meal_type: 'breakfast',
    servings: 1,
    prep_time: 5,
    instructions: '1. Sirve las tazas de yogur griego en un tazón.\n2. Pica ligeramente las nueces mixtas.\n3. Agrega las nueces sobre el yogur.\n4. Opcional: agrega frutos rojos o un toque de miel.',
    notes: 'Sin necesidad de cocinar.',
    tags: ['Bajo en carbohidratos', 'Rápido', 'Sin cocina']
  }
];

// Initial Recipe Ingredients (Units matching inventory)
const defaultRecipeIngredients = [
  // Pollo con Brócoli
  { id: 'ri-1', recipe_id: 'rec-chicken-broccoli', inventory_item_id: 'item-chicken', ingredient_name: 'Pechuga de Pollo', quantity_required: 2, unit: 'pzas' },
  { id: 'ri-2', recipe_id: 'rec-chicken-broccoli', inventory_item_id: 'item-broccoli', ingredient_name: 'Brócoli', quantity_required: 1, unit: 'pzas' },
  { id: 'ri-3', recipe_id: 'rec-chicken-broccoli', inventory_item_id: 'item-cheese', ingredient_name: 'Queso Crema', quantity_required: 0.5, unit: 'pzas' },
  { id: 'ri-4', recipe_id: 'rec-chicken-broccoli', inventory_item_id: 'item-oil', ingredient_name: 'Aceite de Oliva', quantity_required: 2, unit: 'cdas' },
  { id: 'ri-5', recipe_id: 'rec-chicken-broccoli', inventory_item_id: 'item-salt', ingredient_name: 'Sal Marina', quantity_required: 2, unit: 'pizcas' },
  { id: 'ri-6', recipe_id: 'rec-chicken-broccoli', inventory_item_id: 'item-garlic', ingredient_name: 'Ajo en Polvo', quantity_required: 1, unit: 'cdtas' },

  // Huevos con Espinaca
  { id: 'ri-7', recipe_id: 'rec-eggs-spinach', inventory_item_id: 'item-eggs', ingredient_name: 'Huevos', quantity_required: 3, unit: 'pzas' },
  { id: 'ri-8', recipe_id: 'rec-eggs-spinach', inventory_item_id: 'item-spinach', ingredient_name: 'Espinaca', quantity_required: 1, unit: 'bolsas' },
  { id: 'ri-9', recipe_id: 'rec-eggs-spinach', inventory_item_id: 'item-oil', ingredient_name: 'Aceite de Oliva', quantity_required: 1, unit: 'cdas' },
  { id: 'ri-10', recipe_id: 'rec-eggs-spinach', inventory_item_id: 'item-salt', ingredient_name: 'Sal Marina', quantity_required: 1, unit: 'pizcas' },

  // Carne Molida con Calabacitas
  { id: 'ri-11', recipe_id: 'rec-beef-zucchini', inventory_item_id: 'item-beef', ingredient_name: 'Carne Molida de Res', quantity_required: 1, unit: 'paquetes' },
  { id: 'ri-12', recipe_id: 'rec-beef-zucchini', inventory_item_id: 'item-zucchini', ingredient_name: 'Calabacita', quantity_required: 2, unit: 'pzas' },
  { id: 'ri-13', recipe_id: 'rec-beef-zucchini', inventory_item_id: 'item-oil', ingredient_name: 'Aceite de Oliva', quantity_required: 1, unit: 'cdas' },
  { id: 'ri-14', recipe_id: 'rec-beef-zucchini', inventory_item_id: 'item-salt', ingredient_name: 'Sal Marina', quantity_required: 2, unit: 'pizcas' },

  // Chuletas de Cerdo en Salsa Verde
  { id: 'ri-15', recipe_id: 'rec-pork-sauce', inventory_item_id: 'item-pork', ingredient_name: 'Chuletas de Cerdo', quantity_required: 4, unit: 'pzas' },
  { id: 'ri-16', recipe_id: 'rec-pork-sauce', inventory_item_id: 'item-greensauce', ingredient_name: 'Salsa Verde', quantity_required: 2, unit: 'tazas' },
  { id: 'ri-17', recipe_id: 'rec-pork-sauce', inventory_item_id: 'item-salt', ingredient_name: 'Sal Marina', quantity_required: 2, unit: 'pizcas' },

  // Yogur Griego con Nueces
  { id: 'ri-18', recipe_id: 'rec-yogurt-nuts', inventory_item_id: 'item-yogurt', ingredient_name: 'Yogur Griego', quantity_required: 2, unit: 'tazas' },
  { id: 'ri-19', recipe_id: 'rec-yogurt-nuts', inventory_item_id: 'item-nuts', ingredient_name: 'Nueces Mixtas', quantity_required: 2, unit: 'puñados' }
];

export const getTodayString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDateOffsetString = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Initial Meal Calendar items
const defaultMealCalendar = [
  { id: 'mc-1', date: getTodayString(), meal_type: 'breakfast', recipe_id: 'rec-yogurt-nuts', servings_planned: 1, cooked_status: false, cooked_at: null },
  { id: 'mc-2', date: getTodayString(), meal_type: 'lunch', recipe_id: 'rec-beef-zucchini', servings_planned: 2, cooked_status: false, cooked_at: null },
  { id: 'mc-3', date: getTodayString(), meal_type: 'dinner', recipe_id: 'rec-chicken-broccoli', servings_planned: 2, cooked_status: false, cooked_at: null },
  
  { id: 'mc-4', date: getDateOffsetString(1), meal_type: 'breakfast', recipe_id: 'rec-eggs-spinach', servings_planned: 2, cooked_status: false, cooked_at: null },
  { id: 'mc-5', date: getDateOffsetString(1), meal_type: 'lunch', recipe_id: 'rec-pork-sauce', servings_planned: 2, cooked_status: false, cooked_at: null },
  { id: 'mc-6', date: getDateOffsetString(2), meal_type: 'dinner', recipe_id: 'rec-chicken-broccoli', servings_planned: 4, cooked_status: false, cooked_at: null }
];

// Initial Movements
const defaultMovements = [
  { id: 'mov-1', inventory_item_id: 'item-chicken', movement_type: 'entry', quantity: 10, unit: 'pzas', source: 'manual_adjustment', source_id: null, notes: 'Initial inventory load', created_at: new Date(Date.now() - 86400000 * 3).toISOString() },
  { id: 'mov-2', inventory_item_id: 'item-beef', movement_type: 'entry', quantity: 1, unit: 'paquetes', source: 'manual_adjustment', source_id: null, notes: 'Initial stock', created_at: new Date(Date.now() - 86400000 * 3).toISOString() },
  { id: 'mov-3', inventory_item_id: 'item-eggs', movement_type: 'entry', quantity: 3, unit: 'pzas', source: 'manual_adjustment', source_id: null, notes: 'Remaining eggs', created_at: new Date(Date.now() - 86400000 * 3).toISOString() }
];

// Helper to initialize and retrieve database
export const initializeDB = () => {
  const getOrSet = (key, defaultValue) => {
    const data = localStorage.getItem(key);
    if (data) {
      try {
        return JSON.parse(data);
      } catch (e) {
        console.error('Error parsing localStorage key ' + key, e);
      }
    }
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  };

  return {
    categories: getOrSet('hm_categories', defaultCategories),
    subgroups: getOrSet('hm_subgroups', defaultSubgroups),
    inventoryItems: getOrSet('hm_inventory_items', defaultInventoryItems),
    recipes: getOrSet('hm_recipes', defaultRecipes),
    recipeIngredients: getOrSet('hm_recipe_ingredients', defaultRecipeIngredients),
    mealCalendar: getOrSet('hm_meal_calendar', defaultMealCalendar),
    movements: getOrSet('hm_movements', defaultMovements),
    shoppingListItems: getOrSet('hm_shopping_list', [])
  };
};

export const saveTable = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};
