import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';

export const aiRecipeZodSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(500),
  cuisine: z.string().trim().min(2).max(60),
  dietType: z.enum(['Vegetarian', 'Non-Vegetarian']),
  ingredients: z.array(z.string().trim().min(1)).min(2).max(30),
  availableIngredients: z.array(z.string().trim().min(1)).default([]),
  missingIngredients: z.array(z.string().trim().min(1)).default([]),
  instructions: z.array(z.string().trim().min(3)).min(2).max(20),
  preparationTime: z.number().int().min(1).max(300),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  servings: z.number().int().min(1).max(16),
  expiringIngredientsUsed: z.array(z.string().trim().min(1)).default([]),
});

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: 'Recipe name' },
    description: { type: Type.STRING, description: 'Short appetizing summary (1-2 sentences)' },
    cuisine: { type: Type.STRING, description: 'Cuisine style' },
    dietType: { type: Type.STRING, enum: ['Vegetarian', 'Non-Vegetarian'] },
    ingredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Complete ingredient list with quantities',
    },
    availableIngredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Names of pantry ingredients used from the provided list',
    },
    missingIngredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Additional ingredients the user does not have in the pantry',
    },
    instructions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Clear step-by-step cooking instructions',
    },
    preparationTime: { type: Type.INTEGER, description: 'Total cooking time in minutes' },
    difficulty: { type: Type.STRING, enum: ['Easy', 'Medium', 'Hard'] },
    servings: { type: Type.INTEGER, description: 'Number of servings' },
    expiringIngredientsUsed: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Ingredients from the priority expiring list used in this recipe',
    },
  },
  required: [
    'name',
    'description',
    'cuisine',
    'dietType',
    'ingredients',
    'availableIngredients',
    'missingIngredients',
    'instructions',
    'preparationTime',
    'difficulty',
    'servings',
    'expiringIngredientsUsed',
  ],
};

function getApiKey() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key || key === 'your_gemini_api_key_here') return '';
  return key;
}

export function normalizeGeminiModelName(rawModel) {
  const cleaned = String(rawModel || '').trim().replace(/^models\//i, '');
  return cleaned || 'gemini-3.5-flash-lite';
}

function getModelName() {
  return normalizeGeminiModelName(process.env.GEMINI_MODEL || env.geminiModel);
}

export function isGeminiConfigured() {
  return Boolean(getApiKey());
}

/**
 * Strips all personal/internal metadata and sorts by expiry proximity first
 * so ingredients approaching their recorded expiry date are never truncated.
 */
export function buildSanitizedPantryPayload(pantryItems = [], maxItems = 35) {
  const usable = pantryItems
    .filter((item) => item.expiryStatus !== 'Consumed' && item.expiryStatus !== 'Expired')
    .slice()
    .sort((a, b) => {
      const daysA = a.daysRemaining ?? 9999;
      const daysB = b.daysRemaining ?? 9999;
      if (daysA !== daysB) return daysA - daysB;
      return (b.priorityScore ?? 0) - (a.priorityScore ?? 0);
    })
    .slice(0, maxItems);

  const structuredIngredients = usable.map((item) => ({
    name: String(item.productName || '').trim(),
    quantity: Number(item.quantity) || 0,
    unit: String(item.unit || 'pcs'),
    urgency: String(item.expiryStatus || 'Fresh'),
    daysUntilRecordedExpiry: item.daysRemaining ?? null,
  }));

  const priorityIngredients = structuredIngredients
    .filter(
      (i) =>
        i.urgency === 'Expiring Today' ||
        i.urgency === 'Expiring Soon' ||
        i.urgency === 'Upcoming'
    )
    .map((i) => i.name);

  return { structuredIngredients, priorityIngredients };
}

function extractJsonObject(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim());
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    return null;
  }
}

export function validateGeminiRecipePayload(parsed, fallbackTime = 30) {
  if (!parsed || typeof parsed !== 'object') {
    const err = new Error('Gemini returned empty or non-JSON recipe payload.');
    err.code = 'GEMINI_INVALID_OUTPUT';
    throw err;
  }

  const normalized = {
    ...parsed,
    preparationTime:
      typeof parsed.preparationTime === 'string'
        ? parseInt(parsed.preparationTime, 10) || fallbackTime
        : Math.round(Number(parsed.preparationTime) || fallbackTime),
    servings:
      typeof parsed.servings === 'string'
        ? parseInt(parsed.servings, 10) || 2
        : Math.round(Number(parsed.servings) || 2),
  };

  const result = aiRecipeZodSchema.safeParse(normalized);
  if (!result.success) {
    const err = new Error(
      `Gemini recipe validation failed: ${result.error.issues[0]?.message || 'invalid shape'}`
    );
    err.code = 'GEMINI_INVALID_OUTPUT';
    throw err;
  }

  const validated = result.data;
  const totalCount = validated.ingredients.length || 1;
  const matchPercentage = Math.min(
    100,
    Math.round((validated.availableIngredients.length / totalCount) * 100)
  );

  return {
    ...validated,
    source: 'ai',
    matchPercentage,
  };
}

function sanitizeErrorMessage(err) {
  const raw = String(err?.message || 'Unknown Gemini error');
  // Never leak any API key or token fragment into logs
  return raw.replace(/AIza[0-9A-Za-z\-_]{10,}/g, '[REDACTED]').slice(0, 200);
}

/**
 * Generates a personalized Indian/household recipe via the official @google/genai SDK.
 * API key is read strictly from process.env.GEMINI_API_KEY on the backend.
 */
export async function generateRecipeWithGemini({
  pantryItems = [],
  dietType = 'Vegetarian',
  cuisine = 'Indian',
  maxTime = 30,
  difficulty = 'Easy',
  excludeNames = [],
  timeoutMs = 20000,
}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    const err = new Error('GEMINI_NOT_CONFIGURED');
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const { structuredIngredients, priorityIngredients } = buildSanitizedPantryPayload(pantryItems);
  if (structuredIngredients.length === 0) {
    const err = new Error('No usable pantry ingredients available for Gemini.');
    err.code = 'NO_INGREDIENTS';
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = [
    'You are a practical Indian household chef and pantry recipe assistant for FRIDGELOG.',
    'Generate ONE personalized, easy-to-follow recipe using the user pantry ingredients below.',
    'Strongly prioritize ingredients marked "Expiring Today" or "Expiring Soon" so they are used first.',
    'Clearly separate ingredients already in the pantry (availableIngredients) from items the user needs to buy (missingIngredients).',
    'Never claim that cooking instructions guarantee food safety.',
    '',
    'User preferences:',
    `- Diet type: ${dietType}`,
    `- Cuisine: ${cuisine}`,
    `- Max cooking time: ${maxTime} minutes`,
    `- Difficulty: ${difficulty}`,
    excludeNames.length > 0 ? `- Do NOT suggest these recipes again: ${excludeNames.join(', ')}` : '',
    '',
    'Available pantry ingredients (non-personal structured JSON, sorted by urgency):',
    JSON.stringify(structuredIngredients, null, 2),
    '',
    'Priority ingredients approaching their recorded expiry dates:',
    JSON.stringify(priorityIngredients),
  ]
    .filter(Boolean)
    .join('\n');

  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      const err = new Error('Gemini API request timed out.');
      err.code = 'GEMINI_TIMEOUT';
      reject(err);
    }, timeoutMs);
  });

  let response;
  try {
    response = await Promise.race([
      ai.models.generateContent({
        model: getModelName(),
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          temperature: 0.7,
        },
      }),
      timeoutPromise,
    ]);
  } catch (err) {
    if (err.code === 'GEMINI_TIMEOUT') throw err;
    console.error('[GEMINI] API call failed:', sanitizeErrorMessage(err));
    const wrapped = new Error('Gemini API request failed.');
    wrapped.code = 'GEMINI_API_ERROR';
    throw wrapped;
  } finally {
    clearTimeout(timeoutId);
  }

  const rawText = response?.text ?? '';
  let parsed;
  try {
    parsed = extractJsonObject(rawText);
  } catch {
    const err = new Error('Gemini returned unparseable JSON.');
    err.code = 'GEMINI_INVALID_OUTPUT';
    throw err;
  }

  return validateGeminiRecipePayload(parsed, maxTime);
}
