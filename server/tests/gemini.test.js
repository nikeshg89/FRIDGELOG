import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  isGeminiConfigured,
  buildSanitizedPantryPayload,
  validateGeminiRecipePayload,
  generateRecipeWithGemini,
} from '../src/services/geminiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const originalKey = process.env.GEMINI_API_KEY;

afterEach(() => {
  if (originalKey === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = originalKey;
  }
});

describe('Gemini AI Service (Unit & Security)', () => {
  it('detects missing or placeholder API keys safely', () => {
    delete process.env.GEMINI_API_KEY;
    assert.equal(isGeminiConfigured(), false);

    process.env.GEMINI_API_KEY = '';
    assert.equal(isGeminiConfigured(), false);

    process.env.GEMINI_API_KEY = 'your_gemini_api_key_here';
    assert.equal(isGeminiConfigured(), false);
  });

  it('throws GEMINI_NOT_CONFIGURED when API key is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    await assert.rejects(
      () => generateRecipeWithGemini({ pantryItems: [{ productName: 'Tomato', quantity: 2, unit: 'pcs', expiryStatus: 'Expiring Soon' }] }),
      (err) => err.code === 'GEMINI_NOT_CONFIGURED'
    );
  });

  it('strips personal/DB fields and sorts expiring items first before slicing', () => {
    const items = [
      {
        _id: 'secret-id-1',
        userId: 'user-123',
        productName: 'Basmati Rice',
        quantity: 2,
        unit: 'kg',
        purchasePrice: 250,
        notes: 'Private note',
        expiryStatus: 'Fresh',
        daysRemaining: 120,
        priorityScore: 5,
      },
      {
        _id: 'secret-id-2',
        userId: 'user-123',
        productName: 'Spinach',
        quantity: 1,
        unit: 'bunch',
        expiryStatus: 'Expiring Today',
        daysRemaining: 0,
        priorityScore: 80,
      },
      {
        productName: 'Old Bread',
        quantity: 1,
        unit: 'pack',
        expiryStatus: 'Expired',
        daysRemaining: -2,
        priorityScore: 90,
      },
    ];

    const { structuredIngredients, priorityIngredients } = buildSanitizedPantryPayload(items);
    assert.equal(structuredIngredients.length, 2); // Expired excluded
    assert.equal(structuredIngredients[0].name, 'Spinach'); // Sorted first!
    assert.deepEqual(priorityIngredients, ['Spinach']);
    assert.equal(structuredIngredients[1].userId, undefined);
    assert.equal(structuredIngredients[1].purchasePrice, undefined);
    assert.equal(structuredIngredients[1].notes, undefined);
  });

  it('validates well-formed Gemini JSON output and rejects invalid responses', () => {
    const valid = validateGeminiRecipePayload({
      name: 'Palak Khichdi',
      description: 'Comforting one-pot rice and lentil dish with spinach.',
      cuisine: 'North Indian',
      dietType: 'Vegetarian',
      ingredients: ['Spinach', 'Moong Dal', 'Rice', 'Cumin Seeds'],
      availableIngredients: ['Spinach', 'Rice'],
      missingIngredients: ['Moong Dal', 'Cumin Seeds'],
      instructions: ['Wash rice and dal.', 'Cook with spinach and spices.'],
      preparationTime: '25',
      difficulty: 'Easy',
      servings: '2',
      expiringIngredientsUsed: ['Spinach'],
    });
    assert.equal(valid.source, 'ai');
    assert.equal(valid.preparationTime, 25);
    assert.equal(valid.servings, 2);
    assert.equal(valid.matchPercentage, 50);

    assert.throws(
      () => validateGeminiRecipePayload({ name: 'X' }),
      (err) => err.code === 'GEMINI_INVALID_OUTPUT'
    );
  });

  it('ensures no Gemini API key or VITE_GEMINI variable appears in client source', () => {
    const clientSrc = path.resolve(__dirname, '../../client/src');
    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(clientSrc);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.equal(
        /VITE_GEMINI|GEMINI_API_KEY|AIza[0-9A-Za-z\-_]{20,}/.test(content),
        false,
        `Potential secret reference found in ${file}`
      );
    }
  });
});
