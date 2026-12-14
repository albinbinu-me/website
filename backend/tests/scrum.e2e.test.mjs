import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

const TEST_DB_REL = '.local-test-db.json';
const TEST_DB_ABS = path.resolve(process.cwd(), TEST_DB_REL);

process.env.NODE_ENV = 'development';
process.env.MONGO_URI = 'local';
process.env.LOCAL_DB_PATH = TEST_DB_REL;
process.env.JWT_SECRET = 'scrum_test_secret_key';
process.env.PAYPAL_CLIENT_ID = 'sb';
process.env.PAGINATION_LIMIT = '4';

const { default: connectDB } = await import('../config/db.js');
const { default: createApp } = await import('../app.js');
const { resetLocalStoreCache } = await import('../utils/localDb.js');

let server;
let baseUrl = '';

async function request(pathname, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  const setCookie = res.headers.get('set-cookie') || '';
  const jwtMatch = setCookie.match(/jwt=[^;]+/);
  return {
    status: res.status,
    json,
    text,
    cookie: jwtMatch ? jwtMatch[0] : '',
    setCookie,
  };
}

describe('Agile Scrum E2E Acceptance Suite — ProShop v2', () => {
  before(async () => {
    if (fs.existsSync(TEST_DB_ABS)) fs.unlinkSync(TEST_DB_ABS);
    resetLocalStoreCache();
    await connectDB();

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (fs.existsSync(TEST_DB_ABS)) {
      fs.unlinkSync(TEST_DB_ABS);
    }
  });

  it('US-01: Visitor can browse paginated catalog, search, view top items, and inspect details', async () => {
    const page1 = await request('/api/products?pageNumber=1');
    assert.equal(page1.status, 200);
    assert.equal(page1.json.products.length, 4);
    assert.ok(page1.json.pages > 10);

    const searchRes = await request('/api/products?keyword=Solar');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.json.products.length >= 1);
    assert.match(searchRes.json.products[0].name, /Solar/i);

    const categoryRes = await request('/api/products?category=clocks');
    assert.equal(categoryRes.status, 200);
    assert.ok(categoryRes.json.products.length >= 1);
    assert.ok(categoryRes.json.products.every((p) => p.categorySlug === 'clocks'));

    const topRes = await request('/api/products/top');
    assert.equal(topRes.status, 200);
    assert.equal(topRes.json.length, 3);

    const productId = page1.json.products[0]._id;
    const detail = await request(`/api/products/${productId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.json._id, productId);

    const badId = await request('/api/products/not-an-object-id');
    assert.equal(badId.status, 404);
  });

  it('US-02: Visitor cannot checkout unauthenticated, and customer orders recalculate real DB prices', async () => {
    const unauthOrder = await request('/api/orders', {
      method: 'POST',
      body: { orderItems: [] },
    });
    assert.equal(unauthOrder.status, 401);

    const login = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'JOHN@EMAIL.COM', password: '123456' },
    });
    assert.equal(login.status, 200);
    assert.ok(login.cookie.startsWith('jwt='));

    const catalog = await request('/api/products?keyword=Solar');
    const clock = catalog.json.products.find((p) => p.price > 0);
    assert.ok(clock);

    // Send a tampered ₹1 price from the client; server must enforce DB price
    const qty = 2;
    const expectedItems = Math.round(clock.price * 100 * qty) / 100;
    const expectedShipping = expectedItems > 100 ? 0 : 10;
    const expectedTax = Math.round(0.15 * expectedItems * 100) / 100;
    const expectedTotal = Math.round((expectedItems + expectedShipping + expectedTax) * 100) / 100;

    const created = await request('/api/orders', {
      method: 'POST',
      cookie: login.cookie,
      body: {
        orderItems: [{ _id: clock._id, name: clock.name, image: clock.image, price: 1, qty }],
        shippingAddress: {
          address: '123 Mavoor Road',
          city: 'Kozhikode',
          postalCode: '673001',
          country: 'India',
        },
        paymentMethod: 'PayPal',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(Number(created.json.itemsPrice), expectedItems);
    assert.equal(Number(created.json.shippingPrice), expectedShipping);
    assert.equal(Number(created.json.taxPrice), expectedTax);
    assert.equal(Number(created.json.totalPrice), expectedTotal);

    const myOrders = await request('/api/orders/mine', { cookie: login.cookie });
    assert.equal(myOrders.status, 200);
    assert.ok(myOrders.json.some((o) => o._id === created.json._id));

    const emptyOrder = await request('/api/orders', {
      method: 'POST',
      cookie: login.cookie,
      body: {
        orderItems: [],
        shippingAddress: { address: '1', city: 'c', postalCode: '1', country: 'IN' },
        paymentMethod: 'PayPal',
      },
    });
    assert.equal(emptyOrder.status, 400);
  });

  it('US-03: Customer signup, validation, duplicate check, profile update & logout work cleanly', async () => {
    const missingFields = await request('/api/users', {
      method: 'POST',
      body: { name: 'Incomplete' },
    });
    assert.equal(missingFields.status, 400);

    const signup = await request('/api/users', {
      method: 'POST',
      body: { name: 'Agile Tester', email: 'agile@student.edu', password: 'password123' },
    });
    assert.equal(signup.status, 201);
    assert.equal(signup.json.isAdmin, false);
    assert.ok(signup.cookie.startsWith('jwt='));

    const duplicate = await request('/api/users', {
      method: 'POST',
      body: { name: 'Agile Dup', email: 'AGILE@STUDENT.EDU', password: 'password123' },
    });
    assert.equal(duplicate.status, 400);

    const profileUpdate = await request('/api/users/profile', {
      method: 'PUT',
      cookie: signup.cookie,
      body: { name: 'Agile Tester Updated', email: 'agile@student.edu', password: '' },
    });
    assert.equal(profileUpdate.status, 200);
    assert.equal(profileUpdate.json.name, 'Agile Tester Updated');

    // Confirm password still works when profile update kept password empty
    const relogin = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'agile@student.edu', password: 'password123' },
    });
    assert.equal(relogin.status, 200);

    const logoutRes = await request('/api/users/logout', { method: 'POST', cookie: relogin.cookie });
    assert.equal(logoutRes.status, 200);
    assert.match(logoutRes.setCookie, /jwt=;/);
  });

  it('US-04: Customers cannot view other users orders (IDOR guard), while Admin can view & deliver', async () => {
    const johnLogin = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'john@email.com', password: '123456' },
    });
    const janeLogin = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'jane@email.com', password: '123456' },
    });
    const adminLogin = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'admin@email.com', password: '123456' },
    });

    const johnOrders = await request('/api/orders/mine', { cookie: johnLogin.cookie });
    const orderId = johnOrders.json[0]._id;

    const johnReadsOwn = await request(`/api/orders/${orderId}`, { cookie: johnLogin.cookie });
    assert.equal(johnReadsOwn.status, 200);

    const janeReadsJohn = await request(`/api/orders/${orderId}`, { cookie: janeLogin.cookie });
    assert.equal(janeReadsJohn.status, 401);

    const adminReadsJohn = await request(`/api/orders/${orderId}`, { cookie: adminLogin.cookie });
    assert.equal(adminReadsJohn.status, 200);
  });

  it('US-05: Product reviews require auth, update rating & numReviews, and reject duplicates', async () => {
    const catalog = await request('/api/products');
    const product = catalog.json.products[0];

    const unauthReview = await request(`/api/products/${product._id}/reviews`, {
      method: 'POST',
      body: { rating: 5, comment: 'Guest attempt' },
    });
    assert.equal(unauthReview.status, 401);

    const janeLogin = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'jane@email.com', password: '123456' },
    });

    const reviewRes = await request(`/api/products/${product._id}/reviews`, {
      method: 'POST',
      cookie: janeLogin.cookie,
      body: { rating: 5, comment: 'Great build quality for student demo!' },
    });
    assert.equal(reviewRes.status, 201);

    const dupReview = await request(`/api/products/${product._id}/reviews`, {
      method: 'POST',
      cookie: janeLogin.cookie,
      body: { rating: 4, comment: 'Duplicate review' },
    });
    assert.equal(dupReview.status, 400);

    const updated = await request(`/api/products/${product._id}`);
    assert.equal(updated.json.reviews.length, 1);
    assert.equal(updated.json.numReviews, 1);
    assert.equal(updated.json.rating, 5);
  });

  it('US-06: Admin RBAC blocks customers and supports product CRUD, order delivery & user listing without passwords', async () => {
    const johnLogin = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'john@email.com', password: '123456' },
    });
    const adminLogin = await request('/api/users/auth', {
      method: 'POST',
      body: { email: 'admin@email.com', password: '123456' },
    });

    assert.equal((await request('/api/users', { cookie: johnLogin.cookie })).status, 401);
    assert.equal((await request('/api/orders', { cookie: johnLogin.cookie })).status, 401);
    assert.equal((await request('/api/products', { method: 'POST', cookie: johnLogin.cookie })).status, 401);
    assert.equal((await request('/api/upload', { method: 'POST', cookie: johnLogin.cookie })).status, 401);

    const usersList = await request('/api/users', { cookie: adminLogin.cookie });
    assert.equal(usersList.status, 200);
    assert.ok(usersList.json.length >= 3);
    assert.ok(usersList.json.every((u) => u.password === undefined));

    const createdProd = await request('/api/products', {
      method: 'POST',
      cookie: adminLogin.cookie,
    });
    assert.equal(createdProd.status, 201);

    const updatedProd = await request(`/api/products/${createdProd.json._id}`, {
      method: 'PUT',
      cookie: adminLogin.cookie,
      body: {
        name: 'Scrum Test Lamp',
        price: 49.5,
        description: 'Automated test item',
        image: '/images/sample.jpg',
        brand: 'ProShop',
        category: 'Electronics',
        countInStock: 5,
      },
    });
    assert.equal(updatedProd.status, 200);
    assert.equal(updatedProd.json.name, 'Scrum Test Lamp');

    const deletedProd = await request(`/api/products/${createdProd.json._id}`, {
      method: 'DELETE',
      cookie: adminLogin.cookie,
    });
    assert.equal(deletedProd.status, 200);

    const allOrders = await request('/api/orders', { cookie: adminLogin.cookie });
    assert.equal(allOrders.status, 200);
    assert.ok(allOrders.json.length >= 1);

    const delivered = await request(`/api/orders/${allOrders.json[0]._id}/deliver`, {
      method: 'PUT',
      cookie: adminLogin.cookie,
    });
    assert.equal(delivered.status, 200);
    assert.equal(delivered.json.isDelivered, true);
  });
});
