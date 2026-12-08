const http = require('http');
const { Duplex } = require('stream');
const assert = require('assert').strict;

// Default to isolated in-memory SQLite and test JWT secret for standalone/CI runs
if (!process.env.TEST_USE_HTTP) {
  process.env.VERCEL = '1';
  if (!process.env.DB_STORAGE && !process.env.DATABASE_URL) {
    process.env.DB_STORAGE = ':memory:';
  }
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'test-jwt-secret-for-ci';
  }
}

// Simple logger for structured test output
const logger = {
  info: (msg) => console.log(`\x1b[36mℹ ${msg}\x1b[0m`),
  success: (msg) => console.log(`\x1b[32m✔ ${msg}\x1b[0m`),
  error: (msg) => console.log(`\x1b[31m✖ ${msg}\x1b[0m`),
  header: (msg) => console.log(`\n\x1b[1m\x1b[35m=== ${msg} ===\x1b[0m\n`),
  test: (msg) => console.log(`\x1b[33m▶ ${msg}\x1b[0m`)
};

const app = process.env.TEST_USE_HTTP ? null : require('./server');
const sequelize = process.env.TEST_USE_HTTP ? null : require('./config/db');
const { Product } = process.env.TEST_USE_HTTP ? {} : require('./models');

const createMockSocket = () => {
  const socket = new Duplex({
    read() {},
    write(chunk, encoding, callback) {
      callback();
    }
  });
  socket.remoteAddress = '127.0.0.1';
  return socket;
};

const inProcessRequest = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    const socket = createMockSocket();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    req.headers = {
      'content-type': 'application/json',
      host: 'localhost'
    };

    if (token) req.headers['authorization'] = `Bearer ${token}`;
    if (body) req.headers['content-length'] = String(Buffer.byteLength(postData));

    const res = new http.ServerResponse(req);
    const chunks = [];

    res.write = (chunk, encoding, callback) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      if (typeof callback === 'function') callback();
      return true;
    };

    res.end = (chunk, encoding, callback) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      if (typeof callback === 'function') callback();
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed = {};
      try {
        parsed = raw ? JSON.parse(raw) : {};
      } catch {
        parsed = raw;
      }
      resolve({ statusCode: res.statusCode, body: parsed, headers: res.getHeaders() });
      return res;
    };

    res.on('error', reject);
    app.handle(req, res, (err) => {
      if (err) reject(err);
      else if (!res.writableEnded) {
        res.statusCode = 404;
        res.end(JSON.stringify({ message: 'Not Found' }));
      }
    });

    if (postData) {
      req.push(postData);
    }
    req.push(null);
  });
};

const httpRequest = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    const options = {
      hostname: process.env.TEST_HOST || '127.0.0.1',
      port: Number(process.env.TEST_PORT || 5000),
      path,
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) options.headers['Authorization'] = `Bearer ${token}`;
    if (body) options.headers['Content-Length'] = Buffer.byteLength(postData);

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, body: data ? JSON.parse(data) : {}, headers: res.headers });
        } catch {
          resolve({ statusCode: res.statusCode, body: data, headers: res.headers });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(postData);
    req.end();
  });
};

const request = process.env.TEST_USE_HTTP ? httpRequest : inProcessRequest;

const unwrap = (body) => (body && body.data !== undefined ? body.data : body);

const runTestSuite = async () => {
  logger.header('API Integration Test Suite');

  if (!process.env.TEST_USE_HTTP && sequelize) {
    await sequelize.authenticate();
    await sequelize.sync();
  }

  let passed = 0;
  let failed = 0;
  let authToken = null;
  const testEmail = `test.user.${Date.now()}@example.com`;
  const testPassword = 'SecurePassword123!';

  const runTest = async (name, testFn) => {
    logger.test(`Running: ${name}`);
    try {
      await testFn();
      logger.success(`Passed: ${name}\n`);
      passed++;
    } catch (error) {
      logger.error(`Failed: ${name}`);
      logger.error(`Reason: ${error.message}\n`);
      failed++;
    }
  };

  await runTest('Server Health Check (GET /api/health)', async () => {
    const res = await request('GET', '/api/health');
    const data = unwrap(res.body);
    assert.strictEqual(res.statusCode, 200, `Expected status 200, got ${res.statusCode}`);
    assert.ok(data.message, 'Expected health message in response body');
  });

  await runTest('Fetch Products List (GET /api/products)', async () => {
    const res = await request('GET', '/api/products');
    const data = unwrap(res.body);
    assert.strictEqual(res.statusCode, 200, `Expected status 200, got ${res.statusCode}`);
    assert.ok(Array.isArray(data.products), 'Expected products array');
  });

  await runTest('User Registration (POST /api/auth/register)', async () => {
    const res = await request('POST', '/api/auth/register', {
      name: 'Automated Tester',
      email: testEmail,
      password: testPassword
    });
    const data = unwrap(res.body);
    assert.strictEqual(res.statusCode, 201, `Expected status 201, got ${res.statusCode}`);
    assert.ok(data.token, 'Expected JWT token in response');
    authToken = data.token;
  });

  await runTest('User Profile Fetch with JWT (GET /api/auth/profile)', async () => {
    assert.ok(authToken, 'Auth token is required for this test (did registration fail?)');
    const res = await request('GET', '/api/auth/profile', null, authToken);
    const data = unwrap(res.body);
    assert.strictEqual(res.statusCode, 200, `Expected status 200, got ${res.statusCode}`);
    assert.strictEqual(data.email, testEmail, 'Email mismatch in profile');
  });

  await runTest('User Login (POST /api/auth/login)', async () => {
    const res = await request('POST', '/api/auth/login', {
      email: testEmail,
      password: testPassword
    });
    const data = unwrap(res.body);
    assert.strictEqual(res.statusCode, 200, `Expected status 200, got ${res.statusCode}`);
    assert.ok(data.token, 'Expected JWT token on login');
  });

  await runTest('Gamification Status Fetch (GET /api/gamification/status)', async () => {
    assert.ok(authToken, 'Auth token is required for this test');
    const res = await request('GET', '/api/gamification/status', null, authToken);
    const data = unwrap(res.body);
    assert.strictEqual(res.statusCode, 200, `Expected status 200, got ${res.statusCode}`);
    assert.strictEqual(typeof data.points, 'number', 'Expected numeric points');
    assert.ok(data.tier, 'Expected loyalty tier');
  });

  let seededProductId = null;
  if (!process.env.TEST_USE_HTTP && Product) {
    const prod = await Product.create({
      name: 'Test Wireless Headphones',
      description: 'Studio quality test product',
      price: 199.99,
      category: 'Electronics',
      stock: 10,
      rating: 4.8,
      sku: 'TEST-EL-001',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'
    });
    seededProductId = prod.id;
  }

  await runTest('Cart Sync & Fetch (POST /api/users/cart/sync & GET /api/users/cart)', async () => {
    assert.ok(authToken, 'Auth token is required for this test');
    const syncPayload = seededProductId
      ? [{ id: seededProductId, quantity: 2 }, { id: 999999, quantity: 1 }]
      : [{ id: 999999, quantity: 1 }];

    const syncRes = await request('POST', '/api/users/cart/sync', { cart: syncPayload }, authToken);
    assert.strictEqual(syncRes.statusCode, 200, `Expected status 200, got ${syncRes.statusCode}`);

    const getRes = await request('GET', '/api/users/cart', null, authToken);
    const data = unwrap(getRes.body);
    assert.strictEqual(getRes.statusCode, 200, `Expected status 200, got ${getRes.statusCode}`);
    assert.ok(Array.isArray(data), 'Expected cart array');
    if (seededProductId) {
      assert.strictEqual(data.length, 1, 'Expected 1 valid DB cart item');
      assert.strictEqual(data[0].quantity, 2, 'Expected synced quantity 2');
    }
  });

  await runTest('Wishlist Sync & Fetch (POST /api/users/wishlist/sync & GET /api/users/wishlist)', async () => {
    assert.ok(authToken, 'Auth token is required for this test');
    const wishlistPayload = seededProductId ? [{ id: seededProductId }] : [];
    const syncRes = await request('POST', '/api/users/wishlist/sync', { wishlist: wishlistPayload }, authToken);
    assert.strictEqual(syncRes.statusCode, 200, `Expected status 200, got ${syncRes.statusCode}`);

    const getRes = await request('GET', '/api/users/wishlist', null, authToken);
    const data = unwrap(getRes.body);
    assert.strictEqual(getRes.statusCode, 200, `Expected status 200, got ${getRes.statusCode}`);
    assert.ok(Array.isArray(data), 'Expected wishlist array');
    if (seededProductId) {
      assert.strictEqual(data.length, 1, 'Expected 1 synced wishlist item');
    }
  });

  await runTest('Shopping Radar Add & Fetch (POST/GET /api/commerce-brain/radar)', async () => {
    assert.ok(authToken, 'Auth token is required for this test');
    if (!seededProductId) return;
    const addRes = await request('POST', '/api/commerce-brain/radar', {
      productId: seededProductId,
      targetPrice: 150,
      notifyOnPriceDrop: true,
      notifyOnRestock: true
    }, authToken);
    assert.strictEqual(addRes.statusCode, 201, `Expected status 201, got ${addRes.statusCode}`);

    const getRes = await request('GET', '/api/commerce-brain/radar', null, authToken);
    const data = unwrap(getRes.body);
    assert.strictEqual(getRes.statusCode, 200, `Expected status 200, got ${getRes.statusCode}`);
    assert.ok(Array.isArray(data) && data.length >= 1, 'Expected radar items');
  });

  await runTest('Search Autocomplete & Filtered Arrivals (GET /api/search/suggestions & /api/products)', async () => {
    const sugRes = await request('GET', '/api/search/suggestions?q=Wireless');
    const sugData = unwrap(sugRes.body);
    assert.strictEqual(sugRes.statusCode, 200, `Expected status 200, got ${sugRes.statusCode}`);
    assert.ok(Array.isArray(sugData.suggestions), 'Expected suggestions array');

    const prodRes = await request('GET', '/api/products?sort=latest&inStock=true&maxPrice=300&minRating=4');
    const prodData = unwrap(prodRes.body);
    assert.strictEqual(prodRes.statusCode, 200, `Expected status 200, got ${prodRes.statusCode}`);
    assert.ok(Array.isArray(prodData.products), 'Expected filtered products array');
  });

  await runTest('AI Smart Bundle Builder (POST /api/ai/bundle-builder)', async () => {
    const res = await request('POST', '/api/ai/bundle-builder', {
      goal: 'Wireless electronics desk setup',
      maxBudget: 500
    });
    const data = unwrap(res.body);
    assert.strictEqual(res.statusCode, 200, `Expected status 200, got ${res.statusCode}`);
    assert.strictEqual(data.success, true, 'Expected success=true from bundle builder');
    assert.ok(Array.isArray(data.products), 'Expected bundle products array');
    assert.ok(typeof data.bundlePrice === 'number', 'Expected numeric bundlePrice');
  });

  if (!process.env.TEST_USE_HTTP && sequelize) {
    await sequelize.close();
  }

  logger.header('Test Execution Summary');
  logger.info(`Total Tests : ${passed + failed}`);
  if (failed === 0) {
    logger.success(`All ${passed} tests passed successfully!`);
    process.exit(0);
  } else {
    logger.error(`${failed} out of ${passed + failed} tests failed.`);
    process.exit(1);
  }
};

runTestSuite();
