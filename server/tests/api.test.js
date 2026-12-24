import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/fridgelog_test';
process.env.GEMINI_API_KEY = ''; // Force local fallback test deterministically

const { default: app } = await import('../src/app.js');
const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { Recipe } = await import('../src/models/Recipe.js');
const { addDaysToDateString, getTodayDateString } = await import('../src/utils/dateUtils.js');
const { env, resolveAllowedOrigins } = await import('../src/config/env.js');

const today = getTodayDateString();
let userACookie;
let userBCookie;
let userAToken;
let itemAId;
let shoppingAId;
let dbAvailable = true;
const validOrigin = 'http://localhost:5173';

describe('FRIDGELOG REST API Integration Tests', () => {
  before(async () => {
    try {
      await connectDB(process.env.MONGODB_URI);
      await mongoose.connection.dropDatabase();

      // Seed minimal catalog recipe for fallback & matching tests
      await Recipe.create({
        slug: 'test-vegetable-pulao',
        isCatalog: true,
        name: 'Vegetable Pulao',
        cuisine: 'North Indian',
        mealType: 'Lunch',
        dietType: 'Vegetarian',
        ingredients: ['Potato', 'Tomato', 'Onion', 'Basmati Rice', 'Green Peas', 'Cumin Seeds'],
        instructions: ['Rinse rice.', 'Saute vegetables and rice.', 'Simmer until done.'],
        preparationTime: 30,
        difficulty: 'Easy',
        servings: 2,
      });
    } catch (err) {
      dbAvailable = false;
      console.warn('[TEST] Skipping DB integration suite (MongoDB not reachable):', err.message);
    }
  });

  after(async () => {
    if (dbAvailable && mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await disconnectDB();
    }
  });

  it('rejects unauthenticated access to protected routes', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');
    const res = await request(app).get('/api/food');
    assert.equal(res.status, 401);
  });

  it('registers User A and sets HTTP-only auth cookie', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Tester',
      email: 'alice@example.com',
      password: 'StrongPassword123!',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'alice@example.com');
    assert.equal(res.body.user.password, undefined);
    userACookie = res.headers['set-cookie'];
    assert.ok(userACookie && userACookie.some((c) => c.includes('HttpOnly')));
  });

  it('prevents duplicate registration and rejects invalid login credentials', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Again',
      email: 'alice@example.com',
      password: 'StrongPassword123!',
    });
    assert.equal(dup.status, 409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword!',
    });
    assert.equal(badLogin.status, 401);
  });

  it('logs in User A successfully and fetches /me', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');
    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'StrongPassword123!',
    });
    assert.equal(login.status, 200);
    userACookie = login.headers['set-cookie'];
    const authCookie = userACookie.find((cookie) => cookie.startsWith('fridgelog_token='));
    userAToken = authCookie ? authCookie.split(';')[0].split('=')[1] : null;
    assert.ok(userAToken);

    const me = await request(app).get('/api/auth/me').set('Cookie', userACookie);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'alice@example.com');
  });

  it('enforces CSRF origin checks for cookie mutations', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');

    const missingHeaders = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie);
    assert.equal(missingHeaders.status, 403);

    const invalidOrigin = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie)
      .set('Origin', 'https://attacker.example');
    assert.equal(invalidOrigin.status, 403);

    const malformedOrigin = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie)
      .set('Origin', 'not a url');
    assert.equal(malformedOrigin.status, 403);

    const invalidReferer = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie)
      .set('Referer', 'https://attacker.example/page');
    assert.equal(invalidReferer.status, 403);

    const malformedReferer = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie)
      .set('Referer', 'not a url');
    assert.equal(malformedReferer.status, 403);

    const validOriginRequest = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin);
    assert.equal(validOriginRequest.status, 200);

    const validRefererRequest = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie)
      .set('Referer', `${validOrigin}/dashboard`);
    assert.equal(validRefererRequest.status, 200);

    const bearerOnly = await request(app)
      .post('/api/food')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        productName: 'Bearer Item',
        category: 'Vegetables',
        quantity: 1,
        unit: 'pcs',
        purchaseDate: today,
        expiryDate: addDaysToDateString(today, 2),
      });
    assert.equal(bearerOnly.status, 201);

    const cookieAndBearer = await request(app)
      .post('/api/food')
      .set('Cookie', userACookie)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        productName: 'Cookie Precedence Item',
        category: 'Vegetables',
        quantity: 1,
        unit: 'pcs',
        purchaseDate: today,
        expiryDate: addDaysToDateString(today, 2),
      });
    assert.equal(cookieAndBearer.status, 403);

    const headRequest = await request(app)
      .head('/api/auth/me')
      .set('Cookie', userACookie);
    assert.equal(headRequest.status, 200);

    const optionsRequest = await request(app)
      .options('/api/food')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .set('Access-Control-Request-Method', 'POST');
    assert.equal(optionsRequest.status, 204);

    env.allowedOrigins.add('https://allowed.example');
    const suffixLookalike = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', userACookie)
      .set('Origin', 'https://allowed.example.evil');
    assert.equal(suffixLookalike.status, 403);
    env.allowedOrigins.delete('https://allowed.example');
  });

  it('validates production CLIENT_URL configuration', () => {
    assert.throws(
      () => resolveAllowedOrigins('production', ''),
      /CLIENT_URL environment variable must be set/
    );
    assert.throws(
      () => resolveAllowedOrigins('production', 'not a url'),
      /CLIENT_URL must be a valid HTTP or HTTPS origin/
    );
    assert.throws(
      () => resolveAllowedOrigins('production', 'http://localhost:5173'),
      /must not use localhost or 127\.0\.0\.1/
    );
    assert.throws(
      () => resolveAllowedOrigins('production', 'http://127.0.0.1:5173'),
      /must not use localhost or 127\.0\.0\.1/
    );

    const origins = resolveAllowedOrigins('production', 'https://allowed.example');
    assert.deepEqual([...origins], ['https://allowed.example']);
  });

  it('validates and creates pantry items for User A', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');

    // Invalid quantity rejected
    const badQty = await request(app)
      .post('/api/food')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({
        productName: 'Tomato',
        category: 'Vegetables',
        quantity: -2,
        unit: 'kg',
        purchaseDate: today,
        expiryDate: addDaysToDateString(today, 2),
      });
    assert.equal(badQty.status, 400);

    // Expiry before purchase without confirmation rejected
    const badDate = await request(app)
      .post('/api/food')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({
        productName: 'Milk',
        category: 'Dairy',
        quantity: 1,
        unit: 'litre',
        purchaseDate: today,
        expiryDate: addDaysToDateString(today, -3),
      });
    assert.equal(badDate.status, 400);

    // Valid item succeeds
    const ok = await request(app)
      .post('/api/food')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({
        productName: 'Tomato',
        category: 'Vegetables',
        quantity: 2,
        unit: 'kg',
        purchaseDate: addDaysToDateString(today, -1),
        expiryDate: addDaysToDateString(today, 2),
        storageLocation: 'Refrigerator',
        purchasePrice: 80,
      });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.item.expiryStatus, 'Expiring Soon');
    itemAId = ok.body.item._id;
  });

  it('edits pantry item and enforces user data isolation', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');

    const updated = await request(app)
      .put(`/api/food/${itemAId}`)
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({ quantity: 3 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.item.quantity, 3);

    // Register User B
    const regB = await request(app).post('/api/auth/register').send({
      name: 'Bob Tester',
      email: 'bob@example.com',
      password: 'StrongPassword123!',
    });
    assert.equal(regB.status, 201);
    userBCookie = regB.headers['set-cookie'];

    // User B cannot read, edit, or delete User A's item
    const getByB = await request(app).get(`/api/food/${itemAId}`).set('Cookie', userBCookie);
    assert.equal(getByB.status, 404);
    const delByB = await request(app)
      .delete(`/api/food/${itemAId}`)
      .set('Cookie', userBCookie)
      .set('Origin', validOrigin);
    assert.equal(delByB.status, 404);
    const listB = await request(app).get('/api/food').set('Cookie', userBCookie);
    assert.equal(listB.body.count, 0);
  });

  it('deduplicates notifications across repeated dashboard loads', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');

    const first = await request(app).get('/api/notifications').set('Cookie', userACookie);
    assert.equal(first.status, 200);
    const count1 = first.body.count;
    assert.ok(count1 >= 1);

    const second = await request(app).get('/api/notifications').set('Cookie', userACookie);
    assert.equal(second.status, 200);
    assert.equal(second.body.count, count1);
  });

  it('matches local recipes and falls back gracefully without Gemini key', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');

    const match = await request(app)
      .post('/api/recipes/match')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({ dietType: 'Vegetarian' });
    assert.equal(match.status, 200);
    assert.equal(match.body.matches[0].name, 'Vegetable Pulao');

    const ai = await request(app)
      .post('/api/recipes/ai-generate')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({ dietType: 'Vegetarian', cuisine: 'Indian', maxTime: 45, difficulty: 'Easy' });
    assert.equal(ai.status, 200);
    assert.equal(ai.body.mode, 'local-fallback');
    assert.equal(ai.body.fallbackUsed, true);
  });

  it('supports shopping list CRUD and purchase toggling', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');

    const create = await request(app)
      .post('/api/shopping')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({ itemName: 'Cumin Seeds', quantity: 100, unit: 'g', category: 'Spices', source: 'recipe' });
    assert.equal(create.status, 201);
    shoppingAId = create.body.item._id;

    const toggle = await request(app)
      .patch(`/api/shopping/${shoppingAId}/purchase`)
      .set('Cookie', userACookie)
      .set('Origin', validOrigin);
    assert.equal(toggle.status, 200);
    assert.equal(toggle.body.item.isPurchased, true);

    const del = await request(app)
      .delete(`/api/shopping/${shoppingAId}`)
      .set('Cookie', userACookie)
      .set('Origin', validOrigin);
    assert.equal(del.status, 200);
  });

  it('consumes multiple items and saves multiple favorites without index collisions', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB unavailable');

    const secondItem = await request(app)
      .post('/api/food')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({
        productName: 'Onion',
        category: 'Vegetables',
        quantity: 1,
        unit: 'kg',
        purchaseDate: today,
        expiryDate: addDaysToDateString(today, 10),
        storageLocation: 'Pantry',
        purchasePrice: 40,
      });
    assert.equal(secondItem.status, 201);

    const consume1 = await request(app)
      .patch(`/api/food/${itemAId}/consume`)
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({});
    assert.equal(consume1.status, 200);
    assert.equal(consume1.body.item.expiryStatus, 'Consumed');

    const consume2 = await request(app)
      .patch(`/api/food/${secondItem.body.item._id}/consume`)
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({});
    assert.equal(consume2.status, 200);
    assert.equal(consume2.body.item.expiryStatus, 'Consumed');

    const fav1 = await request(app)
      .post('/api/recipes/favorites')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({
        name: 'Quick Jeera Rice',
        ingredients: ['Rice', 'Cumin'],
        instructions: ['Cook rice with cumin.'],
        preparationTime: 20,
      });
    assert.equal(fav1.status, 201);

    const fav2 = await request(app)
      .post('/api/recipes/favorites')
      .set('Cookie', userACookie)
      .set('Origin', validOrigin)
      .send({
        name: 'Quick Tomato Soup',
        ingredients: ['Tomato', 'Garlic'],
        instructions: ['Simmer and blend.'],
        preparationTime: 20,
      });
    assert.equal(fav2.status, 201);

    const del = await request(app)
      .delete(`/api/food/${itemAId}`)
      .set('Cookie', userACookie)
      .set('Origin', validOrigin);
    assert.equal(del.status, 200);
  });
});
