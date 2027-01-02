/**
 * Persistent coins, daily reward streak, outfits (dresses), protection shields,
 * and stealth gadgets (smoke bomb, speed boost, bonus heart).
 */

const STORAGE_KEY = 'g0329_shop_v1';

export const OUTFITS = Object.freeze([
  Object.freeze({
    id: 'default',
    name: 'Stealth Scout',
    price: 0,
    jacket: '#0f3d3e',
    sleeve: '#134e4a',
    trim: '#34d399',
    pack: '#0f172a',
    hair: '#1c1917',
    desc: 'Classic dark-teal woodland stealth suit.',
  }),
  Object.freeze({
    id: 'ranger',
    name: 'Forest Ranger',
    price: 120,
    jacket: '#2d4a22',
    sleeve: '#3f6212',
    trim: '#a3e635',
    pack: '#422006',
    hair: '#3b2314',
    desc: 'Camouflage olive tunic tailored for pine groves.',
  }),
  Object.freeze({
    id: 'shadow',
    name: 'Shadow Cloak',
    price: 220,
    jacket: '#1e1b4b',
    sleeve: '#312e81',
    trim: '#a78bfa',
    pack: '#09090b',
    hair: '#0f172a',
    desc: 'Midnight-violet ninja attire for low-profile runs.',
  }),
  Object.freeze({
    id: 'golden',
    name: 'Golden Explorer',
    price: 350,
    jacket: '#78350f',
    sleeve: '#92400e',
    trim: '#fde047',
    pack: '#451a03',
    hair: '#292524',
    desc: 'Embroidered amber-gold coat with royal trim.',
  }),
]);

export const GADGETS = Object.freeze([
  Object.freeze({
    id: 'shields',
    name: 'Protection Shield',
    price: 100,
    icon: 'SHD',
    key: 'AUTO',
    accent: '#38bdf8',
    desc: 'Automatically blocks 1 guard capture and breaks lock.',
  }),
  Object.freeze({
    id: 'smokeBombs',
    name: 'Smoke Bomb',
    price: 120,
    icon: 'SMK',
    key: 'E',
    accent: '#a3e635',
    desc: 'Press E to deploy a thick fog cloud that hides you for 4.5s.',
  }),
  Object.freeze({
    id: 'speedBoosts',
    name: 'Sprint Boots',
    price: 150,
    icon: 'SPD',
    key: 'Q',
    accent: '#f59e0b',
    desc: 'Press Q for a 3.5s speed burst to cross wide guard lanes.',
  }),
  Object.freeze({
    id: 'extraLives',
    name: 'Extra Heart',
    price: 180,
    icon: 'HP+',
    key: 'AUTO',
    accent: '#f43f5e',
    desc: 'Adds +1 backup life when starting your next mission.',
  }),
]);

export const DAILY_REWARDS = Object.freeze([
  { day: 1, coins: 100, bonusLabel: '' },
  { day: 2, coins: 150, bonusLabel: '' },
  { day: 3, coins: 200, bonusLabel: '+1 Shield' },
  { day: 4, coins: 250, bonusLabel: '' },
  { day: 5, coins: 300, bonusLabel: '+1 Smoke' },
  { day: 6, coins: 400, bonusLabel: '' },
  { day: 7, coins: 600, bonusLabel: '+1 Shield & Boost' },
]);

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createDefaultShopData() {
  return {
    coins: 200,
    ownedOutfits: ['default'],
    equippedOutfit: 'default',
    inventory: {
      shields: 1,
      smokeBombs: 1,
      speedBoosts: 0,
      extraLives: 0,
    },
    lastDailyClaim: null,
    dailyStreak: 0,
  };
}

export function loadShopData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultShopData();
    const parsed = JSON.parse(raw);
    const inv = parsed.inventory || {};

    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, parsed.coins) : 200,
      ownedOutfits: Array.isArray(parsed.ownedOutfits)
        ? [...new Set(['default', ...parsed.ownedOutfits])]
        : ['default'],
      equippedOutfit: parsed.equippedOutfit || 'default',
      inventory: {
        shields: Math.max(0, inv.shields || 0),
        smokeBombs: Math.max(0, inv.smokeBombs || 0),
        speedBoosts: Math.max(0, inv.speedBoosts || 0),
        extraLives: Math.max(0, inv.extraLives || 0),
      },
      lastDailyClaim: parsed.lastDailyClaim || null,
      dailyStreak: Math.max(0, Math.min(7, parsed.dailyStreak || 0)),
    };
  } catch {
    return createDefaultShopData();
  }
}

export function saveShopData(shop) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shop));
  } catch {
    // ignore storage errors
  }
}

export function getEquippedOutfit(shop) {
  return OUTFITS.find((o) => o.id === shop.equippedOutfit) || OUTFITS[0];
}

export function canClaimDailyReward(shop) {
  return shop.lastDailyClaim !== getTodayKey();
}

export function getNextDailyDay(shop) {
  if (!canClaimDailyReward(shop)) {
    return shop.dailyStreak || 1;
  }
  return (shop.dailyStreak % 7) + 1;
}

export function claimDailyReward(shop) {
  if (!canClaimDailyReward(shop)) return null;

  const day = (shop.dailyStreak % 7) + 1;
  const reward = DAILY_REWARDS[day - 1];

  shop.coins += reward.coins;
  shop.dailyStreak = day;
  shop.lastDailyClaim = getTodayKey();

  if (day === 3) shop.inventory.shields += 1;
  if (day === 5) shop.inventory.smokeBombs += 1;
  if (day === 7) {
    shop.inventory.shields += 1;
    shop.inventory.speedBoosts += 1;
  }

  saveShopData(shop);
  return reward;
}

export function addCoins(shop, amount) {
  if (amount <= 0) return;
  shop.coins += amount;
  saveShopData(shop);
}

export function buyOrEquipOutfit(shop, outfitId) {
  const outfit = OUTFITS.find((o) => o.id === outfitId);
  if (!outfit) return { ok: false, message: 'Outfit not found' };

  if (shop.ownedOutfits.includes(outfitId)) {
    shop.equippedOutfit = outfitId;
    saveShopData(shop);
    return { ok: true, equipped: true, message: `Equipped ${outfit.name}` };
  }

  if (shop.coins < outfit.price) {
    return { ok: false, message: 'Not enough coins' };
  }

  shop.coins -= outfit.price;
  shop.ownedOutfits.push(outfitId);
  shop.equippedOutfit = outfitId;
  saveShopData(shop);
  return { ok: true, purchased: true, message: `Purchased & equipped ${outfit.name}` };
}

export function buyGadget(shop, gadgetId) {
  const gadget = GADGETS.find((g) => g.id === gadgetId);
  if (!gadget) return { ok: false, message: 'Item not found' };
  if (shop.coins < gadget.price) {
    return { ok: false, message: 'Not enough coins' };
  }

  shop.coins -= gadget.price;
  shop.inventory[gadgetId] = (shop.inventory[gadgetId] || 0) + 1;
  saveShopData(shop);
  return { ok: true, message: `Bought ${gadget.name}` };
}
