import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classifyFoodItem, summarizeExpiryBuckets } from '../src/services/expiryEngine.js';
import { matchRecipesToPantry } from '../src/services/recipeMatchingEngine.js';
import { addDaysToDateString, parseCalendarDateToUTC } from '../src/utils/dateUtils.js';

const REF_DATE = new Date('2026-12-23T06:00:00.000Z'); // 2026-12-23 11:30 IST
const REF_STR = '2026-12-23';
const TZ = 'Asia/Kolkata';

function makeItem(name, offsetDays, extra = {}) {
  return {
    productName: name,
    category: 'Vegetables',
    quantity: 1,
    unit: 'kg',
    status: 'active',
    purchaseDate: parseCalendarDateToUTC(addDaysToDateString(REF_STR, -5)),
    expiryDate: parseCalendarDateToUTC(addDaysToDateString(REF_STR, offsetDays)),
    ...extra,
  };
}

describe('Expiry Intelligence Engine', () => {
  it('classifies all expiry statuses accurately', () => {
    assert.equal(classifyFoodItem(makeItem('Milk', -2), REF_DATE, TZ).expiryStatus, 'Expired');
    assert.equal(classifyFoodItem(makeItem('Curd', 0), REF_DATE, TZ).expiryStatus, 'Expiring Today');
    assert.equal(classifyFoodItem(makeItem('Spinach', 1), REF_DATE, TZ).expiryStatus, 'Expiring Soon');
    assert.equal(classifyFoodItem(makeItem('Paneer', 3), REF_DATE, TZ).expiryStatus, 'Expiring Soon');
    assert.equal(classifyFoodItem(makeItem('Peas', 4), REF_DATE, TZ).expiryStatus, 'Upcoming');
    assert.equal(classifyFoodItem(makeItem('Carrot', 7), REF_DATE, TZ).expiryStatus, 'Upcoming');
    assert.equal(classifyFoodItem(makeItem('Rice', 30), REF_DATE, TZ).expiryStatus, 'Fresh');
    assert.equal(
      classifyFoodItem(makeItem('Bread', -1, { status: 'consumed' }), REF_DATE, TZ).expiryStatus,
      'Consumed'
    );
  });

  it('ranks expired and today items above fresh items via priorityScore', () => {
    const expired = classifyFoodItem(makeItem('Old Bread', -3, { quantity: 2 }), REF_DATE, TZ);
    const today = classifyFoodItem(makeItem('Milk', 0, { quantity: 1 }), REF_DATE, TZ);
    const soon = classifyFoodItem(makeItem('Spinach', 2, { quantity: 1 }), REF_DATE, TZ);
    const fresh = classifyFoodItem(makeItem('Basmati Rice', 120, { quantity: 5 }), REF_DATE, TZ);

    assert.ok(expired.priorityScore > today.priorityScore);
    assert.ok(today.priorityScore > soon.priorityScore);
    assert.ok(soon.priorityScore > fresh.priorityScore);
  });

  it('summarizes expiry buckets correctly', () => {
    const items = [
      classifyFoodItem(makeItem('A', -1), REF_DATE, TZ),
      classifyFoodItem(makeItem('B', 0), REF_DATE, TZ),
      classifyFoodItem(makeItem('C', 2), REF_DATE, TZ),
      classifyFoodItem(makeItem('D', 6), REF_DATE, TZ),
      classifyFoodItem(makeItem('E', 15), REF_DATE, TZ),
      classifyFoodItem(makeItem('F', -2, { status: 'consumed' }), REF_DATE, TZ),
    ];
    const buckets = summarizeExpiryBuckets(items);
    assert.deepEqual(buckets, {
      totalActive: 5,
      fresh: 1,
      upcoming: 1,
      expiringSoon: 1,
      expiringToday: 1,
      expired: 1,
      consumed: 1,
    });
  });
});

describe('Recipe Matching Engine', () => {
  const recipes = [
    {
      name: 'Vegetable Pulao',
      cuisine: 'North Indian',
      dietType: 'Vegetarian',
      preparationTime: 30,
      difficulty: 'Easy',
      ingredients: ['Potato', 'Tomato', 'Onion', 'Rice', 'Green Peas', 'Cumin Seeds'],
    },
    {
      name: 'Paneer Tikka',
      cuisine: 'North Indian',
      dietType: 'Vegetarian',
      preparationTime: 35,
      difficulty: 'Medium',
      ingredients: ['Paneer', 'Curd', 'Capsicum', 'Onion'],
    },
    {
      name: 'Chicken Curry',
      cuisine: 'North Indian',
      dietType: 'Non-Vegetarian',
      preparationTime: 45,
      difficulty: 'Medium',
      ingredients: ['Chicken', 'Onion', 'Tomato', 'Ginger', 'Garlic'],
    },
  ];

  it('calculates exact match percentage and missing ingredients', () => {
    const pantry = [
      classifyFoodItem(makeItem('Potato', 10), REF_DATE, TZ),
      classifyFoodItem(makeItem('Tomato', 1), REF_DATE, TZ),
      classifyFoodItem(makeItem('Onion', 14), REF_DATE, TZ),
      classifyFoodItem(makeItem('Basmati Rice', 90), REF_DATE, TZ),
      classifyFoodItem(makeItem('Peas', 4), REF_DATE, TZ),
    ];

    const matches = matchRecipesToPantry({ recipes, pantryItems: pantry, dietType: 'Vegetarian' });
    assert.equal(matches[0].name, 'Vegetable Pulao');
    assert.equal(matches[0].matchedCount, 5);
    assert.equal(matches[0].totalIngredients, 6);
    assert.equal(matches[0].matchPercentage, 83);
    assert.deepEqual(matches[0].missingIngredients, ['Cumin Seeds']);
    assert.ok(matches[0].expiringIngredientsUsed.includes('Tomato'));
  });

  it('filters out expired ingredients and respects diet preferences', () => {
    const pantry = [
      classifyFoodItem(makeItem('Chicken', -2), REF_DATE, TZ), // Expired — must be excluded
      classifyFoodItem(makeItem('Onion', 5), REF_DATE, TZ),
      classifyFoodItem(makeItem('Tomato', 5), REF_DATE, TZ),
    ];

    const vegOnly = matchRecipesToPantry({ recipes, pantryItems: pantry, dietType: 'Vegetarian' });
    assert.ok(vegOnly.every((r) => r.dietType === 'Vegetarian'));

    const all = matchRecipesToPantry({ recipes, pantryItems: pantry, dietType: 'All' });
    const chicken = all.find((r) => r.name === 'Chicken Curry');
    assert.ok(chicken.missingIngredients.includes('Chicken'));
  });
});
