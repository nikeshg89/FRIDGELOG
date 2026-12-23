import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server environment & models (resolving dependencies from server/node_modules)
await import('../server/src/config/env.js');
const { connectDB, disconnectDB } = await import('../server/src/config/db.js');
const { FoodProduct } = await import('../server/src/models/FoodProduct.js');
const { Recipe } = await import('../server/src/models/Recipe.js');
const { User } = await import('../server/src/models/User.js');
const { FoodItem } = await import('../server/src/models/FoodItem.js');
const { ShoppingList } = await import('../server/src/models/ShoppingList.js');
const { WasteLog } = await import('../server/src/models/WasteLog.js');
const { Notification } = await import('../server/src/models/Notification.js');
const { addDaysToDateString, getTodayDateString, parseCalendarDateToUTC } = await import(
  '../server/src/utils/dateUtils.js'
);

function slugify(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function seedCatalog() {
  const productsRaw = fs.readFileSync(path.resolve(__dirname, 'foodProducts.json'), 'utf8');
  const recipesRaw = fs.readFileSync(path.resolve(__dirname, 'indianRecipes.json'), 'utf8');

  const products = JSON.parse(productsRaw);
  const recipes = JSON.parse(recipesRaw);

  console.log(`[SEED] Upserting ${products.length} food catalog products...`);
  const productOps = products.map((p) => ({
    updateOne: {
      filter: { productName: p.productName },
      update: { $set: p },
      upsert: true,
    },
  }));
  const productResult = await FoodProduct.bulkWrite(productOps, { ordered: false });
  console.log(
    `[SEED] FoodProducts complete (inserted: ${productResult.upsertedCount}, modified: ${productResult.modifiedCount}, total in DB: ${await FoodProduct.countDocuments()})`
  );

  console.log(`[SEED] Upserting ${recipes.length} Indian catalog recipes...`);
  const recipeOps = recipes.map((r) => {
    const slug = slugify(r.name);
    return {
      updateOne: {
        filter: { slug },
        update: {
          $set: {
            slug,
            userId: null,
            isCatalog: true,
            isFavorite: false,
            source: 'catalog',
            name: r.name,
            description: r.description || `${r.cuisine} ${r.mealType.toLowerCase()} recipe (${r.dietType}).`,
            cuisine: r.cuisine,
            mealType: r.mealType,
            dietType: r.dietType,
            ingredients: r.ingredients,
            instructions: r.instructions,
            preparationTime: r.preparationTime,
            difficulty: r.difficulty,
            servings: r.servings || 2,
          },
        },
        upsert: true,
      },
    };
  });
  const recipeResult = await Recipe.bulkWrite(recipeOps, { ordered: false });
  console.log(
    `[SEED] Recipes complete (inserted: ${recipeResult.upsertedCount}, modified: ${recipeResult.modifiedCount}, total catalog in DB: ${await Recipe.countDocuments({ isCatalog: true })})`
  );
}

/**
 * Clearly labeled demo seed mode (--demo flag only).
 * Creates a demo account and realistic sample pantry items relative to today's date
 * so portfolios/interview demos have meaningful live states without fabricating customer stats.
 */
async function seedDemoAccount() {
  const demoEmail = (process.env.DEMO_USER_EMAIL || 'demo@fridgelog.app').toLowerCase();
  const demoPassword = process.env.DEMO_USER_PASSWORD || 'DemoPassword123!';
  const demoName = process.env.DEMO_USER_NAME || 'Demo Student';

  let user = await User.findOne({ email: demoEmail });
  if (!user) {
    user = await User.create({
      name: demoName,
      email: demoEmail,
      password: demoPassword,
    });
    console.log(`[SEED:DEMO] Created demo user: ${demoEmail}`);
  } else {
    console.log(`[SEED:DEMO] Using existing demo user: ${demoEmail}`);
  }

  const today = getTodayDateString();
  const sampleInventory = [
    { productName: 'Amul Taaza Milk', category: 'Dairy', quantity: 1, unit: 'litre', purchaseOffset: -4, expiryOffset: 0, storageLocation: 'Refrigerator', purchasePrice: 56, notes: 'Demo sample item' },
    { productName: 'Spinach (Palak)', category: 'Vegetables', quantity: 1, unit: 'bunch', purchaseOffset: -3, expiryOffset: 1, storageLocation: 'Refrigerator', purchasePrice: 25, notes: 'Use soon for dal or palak paneer' },
    { productName: 'Amul Malai Paneer', category: 'Dairy', quantity: 200, unit: 'g', purchaseOffset: -5, expiryOffset: 2, storageLocation: 'Refrigerator', purchasePrice: 95, notes: 'Half pack left' },
    { productName: 'Whole Wheat Bread', category: 'Bakery', quantity: 1, unit: 'pack', purchaseOffset: -4, expiryOffset: -1, storageLocation: 'Countertop', purchasePrice: 45, notes: 'Past recorded date - inspect before use' },
    { productName: 'Tomato', category: 'Vegetables', quantity: 500, unit: 'g', purchaseOffset: -2, expiryOffset: 3, storageLocation: 'Refrigerator', purchasePrice: 30 },
    { productName: 'Onion', category: 'Vegetables', quantity: 1, unit: 'kg', purchaseOffset: -6, expiryOffset: 14, storageLocation: 'Pantry', purchasePrice: 42 },
    { productName: 'Potato', category: 'Vegetables', quantity: 1.5, unit: 'kg', purchaseOffset: -5, expiryOffset: 18, storageLocation: 'Pantry', purchasePrice: 48 },
    { productName: 'Green Peas', category: 'Vegetables', quantity: 250, unit: 'g', purchaseOffset: -2, expiryOffset: 5, storageLocation: 'Refrigerator', purchasePrice: 40 },
    { productName: 'Basmati Rice', category: 'Grains', quantity: 2, unit: 'kg', purchaseOffset: -20, expiryOffset: 150, storageLocation: 'Pantry', purchasePrice: 260 },
    { productName: 'Toor Dal', category: 'Grains', quantity: 1, unit: 'kg', purchaseOffset: -15, expiryOffset: 120, storageLocation: 'Pantry', purchasePrice: 165 },
    { productName: 'Mother Dairy Curd (Dahi)', category: 'Dairy', quantity: 400, unit: 'g', purchaseOffset: -2, expiryOffset: 4, storageLocation: 'Refrigerator', purchasePrice: 35 },
    { productName: 'Banana', category: 'Fruits', quantity: 6, unit: 'pcs', purchaseOffset: -2, expiryOffset: 2, storageLocation: 'Countertop', purchasePrice: 36 },
    { productName: 'Eggs', category: 'Meat', quantity: 10, unit: 'pcs', purchaseOffset: -3, expiryOffset: 9, storageLocation: 'Refrigerator', purchasePrice: 75 },
    { productName: 'Coriander Leaves', category: 'Vegetables', quantity: 1, unit: 'bunch', purchaseOffset: -2, expiryOffset: 1, storageLocation: 'Refrigerator', purchasePrice: 15 },
    { productName: 'Cumin Seeds (Jeera)', category: 'Spices', quantity: 100, unit: 'g', purchaseOffset: -25, expiryOffset: 180, storageLocation: 'Spice Rack', purchasePrice: 70 },
    { productName: 'Turmeric Powder (Haldi)', category: 'Spices', quantity: 200, unit: 'g', purchaseOffset: -30, expiryOffset: 210, storageLocation: 'Spice Rack', purchasePrice: 65 },
  ];

  // Insert only if demo user has no items yet (idempotent)
  const existingCount = await FoodItem.countDocuments({ userId: user._id });
  if (existingCount === 0) {
    const docs = sampleInventory.map((item) => ({
      userId: user._id,
      productName: item.productName,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      purchaseDate: parseCalendarDateToUTC(addDaysToDateString(today, item.purchaseOffset)),
      expiryDate: parseCalendarDateToUTC(addDaysToDateString(today, item.expiryOffset)),
      storageLocation: item.storageLocation,
      purchasePrice: item.purchasePrice,
      notes: item.notes || '',
    }));
    await FoodItem.insertMany(docs);
    console.log(`[SEED:DEMO] Inserted ${docs.length} clearly labeled sample pantry items.`);
  } else {
    console.log(`[SEED:DEMO] Demo user already has ${existingCount} pantry items; skipping insert.`);
  }

  const existingShopping = await ShoppingList.countDocuments({ userId: user._id });
  if (existingShopping === 0) {
    await ShoppingList.insertMany([
      { userId: user._id, itemName: 'Ginger', quantity: 200, unit: 'g', category: 'Vegetables', source: 'recipe' },
      { userId: user._id, itemName: 'Garam Masala', quantity: 100, unit: 'g', category: 'Spices', source: 'manual' },
      { userId: user._id, itemName: 'Apple', quantity: 1, unit: 'kg', category: 'Fruits', source: 'manual' },
    ]);
    console.log('[SEED:DEMO] Inserted 3 sample shopping list items.');
  }

  // Only create minimal transparent demo history logs if none exist
  const existingLogs = await WasteLog.countDocuments({ userId: user._id });
  if (existingLogs === 0) {
    const sampleConsumed = [
      { productName: 'Poha (Flattened Rice)', category: 'Grains', quantity: 500, unit: 'g', estimatedValue: 45, daysAgo: 2 },
      { productName: 'Apple', category: 'Fruits', quantity: 4, unit: 'pcs', estimatedValue: 80, daysAgo: 5 },
      { productName: 'Carrot', category: 'Vegetables', quantity: 500, unit: 'g', estimatedValue: 35, daysAgo: 35 },
      { productName: 'Idli Dosa Batter', category: 'Packaged Foods', quantity: 1, unit: 'kg', estimatedValue: 65, daysAgo: 40 },
    ];
    await WasteLog.insertMany(
      sampleConsumed.map((e) => ({
        userId: user._id,
        productName: e.productName,
        category: e.category,
        eventType: 'consumed',
        quantity: e.quantity,
        unit: e.unit,
        estimatedValue: e.estimatedValue,
        eventDate: parseCalendarDateToUTC(addDaysToDateString(today, -e.daysAgo)),
      }))
    );
    console.log('[SEED:DEMO] Inserted 4 demo consumption history entries.');
  }

  await Notification.deleteMany({ userId: user._id, dedupeKey: /^demo:/ });
  console.log('[SEED:DEMO] Demo credentials ready -> Email:', demoEmail, '| Password:', demoPassword);
}

async function main() {
  const isDemo = process.argv.includes('--demo');
  try {
    await connectDB();
    await seedCatalog();
    if (isDemo) {
      await seedDemoAccount();
    } else {
      console.log('[SEED] Tip: run with --demo to also create a labeled demo account & sample pantry.');
    }
    console.log('[SEED] Done!');
  } catch (err) {
    console.error('[SEED] Error:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

main();
