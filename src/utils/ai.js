// AI Assistant Utility using Google Gemini API for Home Manager

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || 'AIzaSyAjWOYy5RaFX0v9tHapjDxHlB1wVqjkHRs';
const MODEL_NAME = 'gemini-2.5-flash-lite';

/**
 * Sends a structured prompt to the Gemini API and parses the returned JSON recipe.
 */
export const generateAIRecipe = async (promptText) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: promptText
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json"
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error de comunicación con Gemini: ${response.status} - ${errText}`);
  }

  const result = await response.json();
  const jsonText = result.candidates[0].content.parts[0].text;
  return JSON.parse(jsonText);
};

/**
 * Builds the prompt to generate a recipe from a user idea.
 */
export const buildIdeaPrompt = (userIdea) => {
  return `Actúa como un chef bilingüe experto. Crea una receta deliciosa y bien explicada en español a partir de la siguiente idea del usuario: "${userIdea}".
  
  Debes devolver la receta estrictamente en formato JSON utilizando exactamente el siguiente esquema de datos (no incluyas formato Markdown ni texto aclaratorio fuera del JSON):
  {
    "name": "Nombre creativo de la receta en español",
    "meal_type": "breakfast" | "lunch" | "dinner" | "snack",
    "servings": número de porciones sugeridas (número entero),
    "prep_time": tiempo de preparación estimado en minutos (número entero),
    "instructions": "Pasos de cocina numerados secuencialmente, separados por saltos de línea \\n",
    "notes": "Consejos del chef, maridaje o sugerencias de sustitución",
    "tags": ["etiqueta1", "etiqueta2"],
    "ingredients": [
      {
        "ingredient_name": "Nombre del ingrediente en español (ej. Pechuga de Pollo, Huevos, Espinaca)",
        "quantity_required": cantidad necesaria (número decimal, ej: 2, 0.5, 1.5),
        "unit": "unidad de medida en español (usa preferentemente: pzas, bolsas, paquetes, tazas, cdas, cdtas, pizcas, botes, frascos, puñados)"
      }
    ]
  }`;
};

/**
 * Builds the prompt to generate a recipe strictly from available items in inventory.
 */
export const buildInventoryPrompt = (inventoryListText) => {
  return `Actúa como un chef experto en cocina de aprovechamiento (zero-waste). Tu tarea es crear una receta sabrosa y elegante en español utilizando **únicamente y estrictamente** algunos de los ingredientes provistos en la siguiente lista de inventario:
  
  ---
  INGREDIENTES DISPONIBLES EN STOCK:
  ${inventoryListText}
  ---

  REGLAS CRÍTICAS DE COCINA:
  1. NO puedes añadir ningún ingrediente que no esté en la lista anterior (ni condimentos, ni aceites, ni sal, ni condimentos si no están listados). El agua es el único ingrediente libre permitido.
  2. Si no hay sal o aceite en la lista, no los uses en la receta. Crea la receta adaptándote al inventario de forma estricta.
  3. No utilices ingredientes que tengan cantidad 0 en el inventario.
  
  Debes devolver la receta estrictamente en formato JSON en español con este esquema (sin Markdown ni texto adicional fuera del JSON):
  {
    "name": "Nombre de la receta creativa con lo que hay en casa",
    "meal_type": "breakfast" | "lunch" | "dinner" | "snack",
    "servings": número de porciones sugeridas (entero),
    "prep_time": tiempo de preparación en minutos (entero),
    "instructions": "Pasos de preparación detallados y numerados paso a paso, separados por saltos de línea \\n",
    "notes": "Explicación del chef sobre cómo se aprovechó el inventario disponible",
    "tags": ["Aprovechamiento", "Inventario"],
    "ingredients": [
      {
        "ingredient_name": "Nombre exacto del ingrediente tal como aparece en la lista de inventario provista",
        "quantity_required": cantidad numérica necesaria (menor o igual a la cantidad disponible),
        "unit": "unidad de medida exacta del inventario para este ingrediente"
      }
    ]
  }`;
};
