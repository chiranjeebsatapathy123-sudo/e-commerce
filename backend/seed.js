const sequelize = require('./config/db');
const { User, Product, Review, Order, OrderItem, ProductEmbedding } = require('./models');
const { getProductEmbedding } = require('./services/search/semanticSearch');

const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

const CATALOG_PRODUCTS = [
  // Original 6 flagship products (enriched with SKUs and bulkPricing)
  {
    name: 'Acoustic Pro Wireless Headphones',
    sku: 'SPK-EL-101',
    price: 129.99,
    category: 'Electronics',
    stock: 15,
    description:
      'Immerse yourself in premium sound. Featuring active hybrid noise-cancellation (ANC), 40-hour battery life, plush memory foam earcups, and high-fidelity 40mm dynamic drivers for crisp highs and deep, rich bass. Includes travel case and backup auxiliary cable.',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
    images:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600,https://images.unsplash.com/photo-1484704849700-f032a568e944?w=600',
    rating: 4.8,
    reviewsCount: 2,
    isB2B: true,
    bulkPricing: [
      { minQty: 5, discountPct: 8 },
      { minQty: 15, discountPct: 15 },
    ],
    createdAt: hoursAgo(720),
  },
  {
    name: 'Chrono-Sport Smartwatch V2',
    sku: 'SPK-WR-102',
    price: 199.5,
    category: 'Wearables',
    stock: 20,
    description:
      'Track your health, workouts, and sleep in real-time. Features an always-on AMOLED touchscreen display, built-in dual-band GPS, blood oxygen tracking, readiness scoring, and up to 10 days of battery life. Swim-proof up to 50 meters.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
    images:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600,https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600',
    rating: 4.5,
    reviewsCount: 1,
    createdAt: hoursAgo(680),
  },
  {
    name: 'Aero-Strider Premium Sneakers',
    sku: 'SPK-FA-103',
    price: 89.99,
    category: 'Fashion',
    stock: 35,
    description:
      'Step into lightweight comfort. Engineered with breathable knit mesh, dynamic arch support, responsive foam midsoles, and high-traction rubber outsoles. Designed for daily running, gym sessions, and streetwear appeal.',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
    images:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600,https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600',
    rating: 4.4,
    reviewsCount: 2,
    createdAt: hoursAgo(620),
  },
  {
    name: 'Classic Vintage Leather Backpack',
    sku: 'SPK-FA-104',
    price: 110.0,
    category: 'Fashion',
    stock: 8,
    description:
      'Handcrafted from full-grain vegetable-tanned leather. Features a padded laptop sleeve fitting up to 16-inch devices, brass magnetic buckles, adjustable padded shoulder straps, and quick-access side pockets.',
    image: 'https://images.unsplash.com/photo-1547949003-9792a18a2601?w=600',
    images:
      'https://images.unsplash.com/photo-1547949003-9792a18a2601?w=600,https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=600',
    rating: 4.7,
    reviewsCount: 1,
    createdAt: hoursAgo(580),
  },
  {
    name: 'Ergonomic Mesh Office Chair',
    sku: 'SPK-HM-105',
    price: 249.99,
    category: 'Home',
    stock: 12,
    description:
      'Reclaim physical wellness at work. Features adjustable 3D armrests, dynamic lumbar support, tilt-lock mechanics, and high-density breathable mesh backrest. Sturdy five-star wheelbase supporting up to 300 lbs.',
    image: 'https://images.unsplash.com/photo-1580481072645-022f9a6dbf27?w=600',
    images:
      'https://images.unsplash.com/photo-1580481072645-022f9a6dbf27?w=600,https://images.unsplash.com/photo-1505797149-43b0069ec26b?w=600',
    rating: 4.6,
    reviewsCount: 2,
    isB2B: true,
    bulkPricing: [
      { minQty: 4, discountPct: 10 },
      { minQty: 10, discountPct: 18 },
    ],
    createdAt: hoursAgo(500),
  },
  {
    name: 'Modern Nordic Desk Lamp',
    sku: 'SPK-HM-106',
    price: 45.0,
    category: 'Home',
    stock: 5,
    description:
      'Minimalist industrial lighting. Formed with a matte-coated steel hood, warm oak-wood arm support, and circular heavy metal base. Perfect for study tables, nightstands, and accent lighting. Includes dimmable warm LED bulb.',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600',
    images:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600,https://images.unsplash.com/photo-1534073828943-f801091bb18c?w=600',
    rating: 4.3,
    reviewsCount: 1,
    createdAt: hoursAgo(450),
  },

  // Expanded Catalog + Fresh Arrivals
  {
    name: 'NovaBook Pro 16" AI Workstation',
    sku: 'SPK-EL-201',
    price: 1499.0,
    category: 'Electronics',
    stock: 7,
    description:
      'Built for creators and local AI workloads. Features a 12-core neural NPU processor, 32GB unified memory, 1TB Gen4 NVMe SSD, and a 120Hz Mini-LED Liquid XDR display calibrated to P3 color accuracy.',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600',
    images:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600,https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600',
    rating: 4.9,
    reviewsCount: 4,
    isB2B: true,
    createdAt: hoursAgo(4),
  },
  {
    name: 'Lumina 4K OLED Studio Monitor 32"',
    sku: 'SPK-EL-202',
    price: 799.0,
    category: 'Electronics',
    stock: 9,
    description:
      'True infinite contrast for editing and gaming. 32-inch QD-OLED panel with 240Hz refresh rate, 0.03ms response time, single-cable 96W USB-C power delivery, and factory-calibrated Delta-E < 1 color precision.',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600',
    images:
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600,https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=600',
    rating: 4.8,
    reviewsCount: 3,
    createdAt: hoursAgo(12),
  },
  {
    name: 'PulseTab Ultra M4 Tablet 11"',
    sku: 'SPK-EL-203',
    price: 649.0,
    category: 'Electronics',
    stock: 18,
    description:
      'Ultra-thin 5.1mm anodized aluminum tablet with tandem OLED display, magnetic stylus support, quad-speaker Spatial Audio, and desktop-class multitasking for sketch artists and travelers.',
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600',
    images:
      'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600,https://images.unsplash.com/photo-1561154464-82e9adf32764?w=600',
    rating: 4.7,
    reviewsCount: 2,
    createdAt: hoursAgo(36),
  },
  {
    name: 'Thunderbolt 5 MagDock 12-in-1 Hub',
    sku: 'SPK-EL-204',
    price: 159.0,
    category: 'Electronics',
    stock: 28,
    description:
      'Turn any laptop into a dual-6K workstation with one magnetic braided cable. Offers 120Gbps bandwidth, dual DisplayPort 2.1, 2.5Gb Ethernet, UHS-II SD reader, and 140W GaN host pass-through charging.',
    image: 'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600',
    images:
      'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600',
    rating: 4.6,
    reviewsCount: 2,
    isB2B: true,
    createdAt: hoursAgo(18),
  },
  {
    name: 'VibePods Pro Max ANC Earbuds',
    sku: 'SPK-AU-301',
    price: 179.0,
    category: 'Audio',
    stock: 25,
    description:
      'Studio lossless audio in your pocket. Features adaptive transparency, personalized spatial head-tracking, 36-hour wireless MagSafe case, IP54 sweat resistance, and crystal-clear AI voice isolation calls.',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600',
    images:
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600,https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=600',
    rating: 4.8,
    reviewsCount: 3,
    createdAt: hoursAgo(6),
  },
  {
    name: 'Sonix Studio Spatial Soundbar',
    sku: 'SPK-AU-302',
    price: 349.0,
    category: 'Audio',
    stock: 11,
    description:
      'Cinematographic Dolby Atmos acoustic bar with dual up-firing drivers, room-calibrating microphone array, eARC HDMI 2.1 passthrough, and lossless Wi-Fi AirPlay 2 streaming.',
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=600',
    images:
      'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=600',
    rating: 4.7,
    reviewsCount: 2,
    createdAt: hoursAgo(72),
  },
  {
    name: 'VinylWave Direct-Drive Turntable',
    sku: 'SPK-AU-303',
    price: 279.0,
    category: 'Audio',
    stock: 6,
    description:
      'Modern audiophile precision meets warm analog soul. Cast-aluminum platter, carbon-fiber tonearm with elliptical diamond cartridge, built-in phono preamp, and aptX HD Bluetooth output.',
    image: 'https://images.unsplash.com/photo-1539375665275-f9de415ef9ac?w=600',
    images:
      'https://images.unsplash.com/photo-1539375665275-f9de415ef9ac?w=600',
    rating: 4.9,
    reviewsCount: 2,
    createdAt: hoursAgo(96),
  },
  {
    name: 'TitanBlade OLED Mechanical Keyboard',
    sku: 'SPK-GM-401',
    price: 169.0,
    category: 'Gaming',
    stock: 14,
    description:
      'Gasket-mounted 75% CNC aluminum mechanical keyboard with hot-swappable rapid-trigger magnetic switches, customizable corner mini-OLED telemetry screen, per-key RGB, and tri-mode 4000Hz wireless.',
    image: 'https://images.unsplash.com/photo-1595225476474-87563907a212?w=600',
    images:
      'https://images.unsplash.com/photo-1595225476474-87563907a212?w=600,https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600',
    rating: 4.9,
    reviewsCount: 3,
    createdAt: hoursAgo(2),
  },
  {
    name: 'AeroGhost 8K Carbon Gaming Mouse',
    sku: 'SPK-GM-402',
    price: 94.99,
    category: 'Gaming',
    stock: 22,
    description:
      'Featherweight 42-gram forged carbon shell engineered for esports accuracy. Features 30,000 DPI optical sensor, optical zero-debounce microswitches, virgin PTFE skates, and native 8000Hz wireless polling dongle.',
    image: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=600',
    images:
      'https://images.unsplash.com/photo-1527814050087-3793815479db?w=600',
    rating: 4.7,
    reviewsCount: 2,
    createdAt: hoursAgo(10),
  },
  {
    name: 'NovaPlay Spatial Mixed-Reality Headset',
    sku: 'SPK-GM-403',
    price: 499.0,
    category: 'Gaming',
    stock: 4,
    description:
      'Step inside dual micro-OLED 4K-per-eye worlds with ultra-crisp full-color passthrough, pancake lenses, inside-out 6DoF hand tracking, and haptic force-trigger controllers.',
    image: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=600',
    images:
      'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=600',
    rating: 4.8,
    reviewsCount: 2,
    createdAt: hoursAgo(20),
  },
  {
    name: 'HaloRing Titanium Biometric Tracker',
    sku: 'SPK-WR-501',
    price: 299.0,
    category: 'Wearables',
    stock: 16,
    description:
      'Grade-5 PVD titanium smart ring weighing just 2.8g. Continuously captures HRV, resting heart rate, skin temperature variations, sleep stages, and recovery readiness with 7-day waterproof battery life.',
    image: 'https://images.unsplash.com/photo-1617043786394-f977fa12eddf?w=600',
    images:
      'https://images.unsplash.com/photo-1617043786394-f977fa12eddf?w=600',
    rating: 4.6,
    reviewsCount: 2,
    createdAt: hoursAgo(8),
  },
  {
    name: 'Apex Gore-Tex All-Weather Shell Jacket',
    sku: 'SPK-FA-601',
    price: 185.0,
    category: 'Fashion',
    stock: 13,
    description:
      '3-layer stormproof technical outerwear featuring taped seams, AquaGuard matte zippers, articulated underarm vents, and recycled ripstop nylon shell that packs neatly into its own chest pocket.',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600',
    images:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600',
    rating: 4.7,
    reviewsCount: 2,
    createdAt: hoursAgo(16),
  },
  {
    name: 'Obsidian Polarized Titanium Sunglasses',
    sku: 'SPK-FA-602',
    price: 135.0,
    category: 'Fashion',
    stock: 19,
    description:
      'Featherlight Japanese beta-titanium frames paired with Carl Zeiss polarized nylon lenses offering 100% UVA/UVB filtration, anti-reflective interior coating, and oleophobic smudge guard.',
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600',
    images:
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600',
    rating: 4.5,
    reviewsCount: 1,
    createdAt: hoursAgo(42),
  },
  {
    name: 'BaristaBot AI Espresso Station',
    sku: 'SPK-HM-701',
    price: 429.0,
    category: 'Home',
    stock: 7,
    description:
      'Dual-thermoblock espresso powerhouse with PID thermal stability, integrated 38-step conical burr grinder, pressure profiling, and micro-foam steam wand for cafe-grade lattes in 45 seconds.',
    image: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=600',
    images:
      'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=600',
    rating: 4.9,
    reviewsCount: 3,
    createdAt: hoursAgo(5),
  },
  {
    name: 'PureAir HEPA-14 Smart Purifier',
    sku: 'SPK-HM-702',
    price: 219.0,
    category: 'Home',
    stock: 14,
    description:
      'Captures 99.995% of airborne ultrafine particles, allergens, and VOCs across rooms up to 650 sq ft. Whisper-quiet 21dB sleep mode with live laser AQI telemetry and auto-adjusting brushless motor.',
    image: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600',
    images:
      'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600',
    rating: 4.7,
    reviewsCount: 2,
    createdAt: hoursAgo(30),
  },
  {
    name: 'KeyLight Pro Minimal Monitor Bar',
    sku: 'SPK-HM-703',
    price: 68.0,
    category: 'Home',
    stock: 30,
    description:
      'Asymmetric zero-glare desk illumination bar with wireless brass dimmer puck, CRI 97+ true-color rendering, stepless color temperature (2700K-6500K), and weighted silicone clamp for curved or flat screens.',
    image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600',
    images:
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600',
    rating: 4.8,
    reviewsCount: 2,
    createdAt: hoursAgo(14),
  },
  {
    name: 'LumiSkin LED & Cryo Facial Wand',
    sku: 'SPK-BT-801',
    price: 149.0,
    category: 'Beauty',
    stock: 17,
    description:
      'Clinical 633nm red + near-infrared light therapy combined with instant 4°C cryo-firming plate and microcurrent pulse modes to boost radiance, calm puffiness, and enhance serum absorption.',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600',
    images:
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600',
    rating: 4.7,
    reviewsCount: 2,
    createdAt: hoursAgo(3),
  },
  {
    name: 'Botanica Noir Oud Extrait 100ml',
    sku: 'SPK-BT-802',
    price: 124.0,
    category: 'Beauty',
    stock: 21,
    description:
      'Small-batch botanical extrait de parfum crafted with smoked cedarwood, Calabrian bergamot, black cardamom, and velvety saffron resin in a UV-shielded architectural glass flacon.',
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=600',
    images:
      'https://images.unsplash.com/photo-1541643600914-78b084683601?w=600',
    rating: 4.8,
    reviewsCount: 2,
    createdAt: hoursAgo(9),
  },
];

const syncCatalogProducts = async () => {
  await sequelize.authenticate();
  await sequelize.sync();

  let added = 0;
  let updated = 0;

  for (const item of CATALOG_PRODUCTS) {
    const existing = await Product.findOne({ where: { name: item.name } });
    let productRecord;
    if (existing) {
      await existing.update({
        sku: item.sku,
        category: item.category,
        description: item.description,
        image: item.image,
        images: item.images,
        bulkPricing: item.bulkPricing || existing.bulkPricing,
        isB2B: item.isB2B ?? existing.isB2B,
      });
      productRecord = existing;
      updated++;
    } else {
      productRecord = await Product.create(item);
      added++;
    }

    // Ensure semantic embedding exists & is fresh
    const existingEmb = await ProductEmbedding.findOne({ where: { ProductId: productRecord.id } });
    if (!existingEmb) {
      await getProductEmbedding(productRecord.id);
    }
  }

  return { total: CATALOG_PRODUCTS.length, added, updated };
};

const seedData = async () => {
  try {
    console.log('Syncing database...');
    await sequelize.sync({ force: true });
    console.log('Database synced. Seeding tables...');

    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123',
      role: 'admin',
    });

    const user = await User.create({
      name: 'John Doe',
      email: 'user@example.com',
      password: 'user123',
      role: 'user',
    });

    console.log('Users seeded.');

    const products = await Product.bulkCreate(CATALOG_PRODUCTS);
    console.log(`Products seeded: ${products.length} items.`);

    for (const product of products) {
      await getProductEmbedding(product.id);
    }

    await Review.bulkCreate([
      {
        rating: 5,
        comment: 'Absolutely love these! The bass is incredible and they cancel out train noise perfectly during my commute.',
        UserId: user.id,
        ProductId: products[0].id,
      },
      {
        rating: 4,
        comment: 'Very comfortable but the travel case is a bit bulky. Sound is crystal clear.',
        UserId: admin.id,
        ProductId: products[0].id,
      },
      {
        rating: 5,
        comment: 'Best fitness smartwatch I have owned. GPS is highly accurate.',
        UserId: user.id,
        ProductId: products[1].id,
      },
      {
        rating: 4,
        comment: 'Very nice shoes. A little tight at first but they stretch to fit comfortably.',
        UserId: user.id,
        ProductId: products[2].id,
      },
      {
        rating: 5,
        comment: 'Premium leather look, smells great and holds my 16-inch MacBook perfectly. Worth the price.',
        UserId: user.id,
        ProductId: products[3].id,
      },
      {
        rating: 5,
        comment: 'My lower back pain vanished after using this for a week. Excellent ergonomics.',
        UserId: user.id,
        ProductId: products[4].id,
      },
      {
        rating: 5,
        comment: 'Handles heavy compilation and local LLM inference effortlessly with whisper-quiet fans.',
        UserId: user.id,
        ProductId: products[6].id,
      },
      {
        rating: 5,
        comment: 'Gasket mount feel and rapid trigger switches make typing and competitive shooters feel unreal.',
        UserId: user.id,
        ProductId: products[13].id,
      },
    ]);

    const seedOrder = await Order.create({
      UserId: user.id,
      total: 329.49,
      name: 'John Doe',
      address: '123 Maple Street',
      city: 'Boston',
      postalCode: '02108',
      country: 'USA',
      paymentMethod: 'Card',
      paymentStatus: 'Paid',
      status: 'Processing',
    });

    await OrderItem.create({
      OrderId: seedOrder.id,
      ProductId: products[0].id,
      quantity: 1,
      price: 129.99,
    });

    await OrderItem.create({
      OrderId: seedOrder.id,
      ProductId: products[1].id,
      quantity: 1,
      price: 199.5,
    });

    console.log('Seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  const mode = process.argv[2];
  if (mode === '--sync-catalog') {
    syncCatalogProducts()
      .then((res) => {
        console.log('Catalog sync result:', res);
        process.exit(0);
      })
      .catch((err) => {
        console.error('Catalog sync failed:', err);
        process.exit(1);
      });
  } else {
    seedData();
  }
}

module.exports = {
  CATALOG_PRODUCTS,
  syncCatalogProducts,
  seedData,
};
