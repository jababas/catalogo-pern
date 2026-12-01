import { jest, beforeEach, describe, test, expect } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Todos los datos de estas pruebas viven en memoria, no en Neon.
process.env.NODE_ENV = 'test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.JWT_SECRET = 'clave-exclusiva-para-pruebas-automatizadas';
process.env.DATABASE_URL = 'postgresql://fake:fake@localhost/pruebas';

const ORIGIN = process.env.CLIENT_ORIGIN;
let products = [];
let users = [];
let nextId = 3;

const sqlMock = jest.fn(async (parts, ...values) => {
  const query = parts.join('?').replace(/\s+/g, ' ').trim().toUpperCase();
  if (query.startsWith('SELECT ID, NAME, PRICE, IMAGE FROM PRODUCTS')) {
    return [...products].sort((a, b) => b.id - a.id);
  }
  if (query.startsWith('INSERT INTO PRODUCTS')) {
    const [name, price, image] = values;
    const product = { id: nextId++, name, price: Number(price).toFixed(2), image };
    products.push(product);
    return [product];
  }
  if (query.startsWith('UPDATE PRODUCTS')) {
    const [name, price, image, id] = values;
    const product = products.find(p => p.id === Number(id));
    if (!product) return [];
    Object.assign(product, { name, price: Number(price).toFixed(2), image });
    return [{ ...product }];
  }
  if (query.startsWith('DELETE FROM PRODUCTS')) {
    const index = products.findIndex(p => p.id === Number(values[0]));
    if (index === -1) return [];
    return [{ id: products.splice(index, 1)[0].id }];
  }
  if (query.includes('FROM USERS') && query.includes('WHERE EMAIL')) {
    return users.filter(u => u.email === values[0]).map(u => ({ ...u }));
  }
  if (query.includes('FROM USERS') && query.includes('WHERE ID')) {
    return users.filter(u => u.id === Number(values[0]))
      .map(({ id, email, role }) => ({ id, email, role }));
  }
  throw new Error(`Consulta no simulada: ${query}`);
});

// En ESM debemos registrar los mocks ANTES de importar app.js.
jest.unstable_mockModule('../src/db.js', () => ({ sql: sqlMock }));
jest.unstable_mockModule('@neondatabase/serverless', () => ({ neon: () => sqlMock }));
const { default: app } = await import('../src/app.js');

const productData = { name: 'Mouse', price: 250, image: 'https://example.com/mouse.jpg' };
const cookie = (id, role) => `auth_token=${jwt.sign({ id, role }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' })}`;
const admin = () => cookie(10, 'admin');
const viewer = () => cookie(11, 'viewer');

beforeEach(() => {
  nextId = 3;
  products = [
    { id: 1, name: 'Teclado', price: '499.00', image: 'https://example.com/teclado.jpg' },
    { id: 2, name: 'Monitor', price: '1999.00', image: 'https://example.com/monitor.jpg' }
  ];
  users = [
    { id: 10, email: 'admin@example.com', password_hash: bcrypt.hashSync('ClaveAdmin123!', 4), role: 'admin' },
    { id: 11, email: 'viewer@example.com', password_hash: bcrypt.hashSync('ClaveViewer123!', 4), role: 'viewer' }
  ];
  sqlMock.mockClear();
});

describe('Servidor y consulta pública', () => {
  test('GET / devuelve 200', async () => {
    const r = await request(app).get('/');
    expect(r.status).toBe(200);
    expect(r.body.message).toBe('Servidor del catálogo PERN funcionando');
  });
  test('GET /api/products devuelve los productos', async () => {
    const r = await request(app).get('/api/products');
    expect(r.status).toBe(200);
    expect(r.body.data).toHaveLength(2);
  });
  test('GET /api/products permite catálogo vacío', async () => {
    products = [];
    const r = await request(app).get('/api/products');
    expect(r.status).toBe(200);
    expect(r.body.data).toEqual([]);
  });
});

describe('Autenticación', () => {
  test('login válido responde 200 y cookie HttpOnly', async () => {
    const r = await request(app).post('/api/auth/login').set('Origin', ORIGIN)
      .send({ email: 'admin@example.com', password: 'ClaveAdmin123!' });
    expect(r.status).toBe(200);
    expect(r.body.user.role).toBe('admin');
    expect(r.headers['set-cookie']?.[0]).toMatch(/HttpOnly/i);
  });
  test('contraseña incorrecta responde 401', async () => {
    const r = await request(app).post('/api/auth/login').set('Origin', ORIGIN)
      .send({ email: 'admin@example.com', password: 'incorrecta' });
    expect(r.status).toBe(401);
    expect(r.body.message).toBe('Credenciales incorrectas');
  });
  test('login sin contraseña responde 400', async () => {
    const r = await request(app).post('/api/auth/login').set('Origin', ORIGIN)
      .send({ email: 'admin@example.com' });
    expect(r.status).toBe(400);
  });
  test('GET /auth/me con sesión devuelve usuario', async () => {
    const r = await request(app).get('/api/auth/me').set('Cookie', admin());
    expect(r.status).toBe(200);
    expect(r.body.user.email).toBe('admin@example.com');
  });
  test('GET /auth/me sin sesión devuelve 401', async () => {
    const r = await request(app).get('/api/auth/me');
    expect(r.status).toBe(401);
  });
  test('logout elimina cookie y devuelve 200', async () => {
    const r = await request(app).post('/api/auth/logout').set('Origin', ORIGIN).set('Cookie', admin());
    expect(r.status).toBe(200);
    expect(r.headers['set-cookie']?.[0]).toMatch(/auth_token=;/);
  });
});

describe('Permisos', () => {
  test('POST sin sesión devuelve 401', async () => {
    const r = await request(app).post('/api/products').set('Origin', ORIGIN).send(productData);
    expect(r.status).toBe(401);
  });
  test('POST como viewer devuelve 403', async () => {
    const r = await request(app).post('/api/products').set('Origin', ORIGIN)
      .set('Cookie', viewer()).send(productData);
    expect(r.status).toBe(403);
  });
  test('el rol vigente en Neon prevalece sobre el rol del JWT', async () => {
    const tokenConRolDesactualizado = cookie(11, 'admin');
    const r = await request(app).post('/api/products').set('Origin', ORIGIN)
      .set('Cookie', tokenConRolDesactualizado).send(productData);
    expect(r.status).toBe(403);
  });
  test('PUT y DELETE sin sesión devuelven 401', async () => {
    const put = await request(app).put('/api/products/1').set('Origin', ORIGIN).send(productData);
    const del = await request(app).delete('/api/products/1').set('Origin', ORIGIN);
    expect(put.status).toBe(401);
    expect(del.status).toBe(401);
  });
});

describe('CRUD administrativo', () => {
  test('POST válido devuelve 201', async () => {
    const r = await request(app).post('/api/products').set('Origin', ORIGIN)
      .set('Cookie', admin()).send(productData);
    expect(r.status).toBe(201);
    expect(r.body.data.name).toBe('Mouse');
    expect(products).toHaveLength(3);
  });
  test('POST con precio inválido devuelve 400', async () => {
    const r = await request(app).post('/api/products').set('Origin', ORIGIN)
      .set('Cookie', admin()).send({ ...productData, price: -5 });
    expect(r.status).toBe(400);
    expect(products).toHaveLength(2);
  });
  test('PUT válido devuelve 200', async () => {
    const r = await request(app).put('/api/products/1').set('Origin', ORIGIN)
      .set('Cookie', admin()).send({ ...productData, name: 'Mouse actualizado' });
    expect(r.status).toBe(200);
    expect(products.find(p => p.id === 1).name).toBe('Mouse actualizado');
  });
  test('PUT inexistente devuelve 404', async () => {
    const r = await request(app).put('/api/products/9999').set('Origin', ORIGIN)
      .set('Cookie', admin()).send(productData);
    expect(r.status).toBe(404);
  });
  test('DELETE válido devuelve 204 sin cuerpo', async () => {
    const r = await request(app).delete('/api/products/1').set('Origin', ORIGIN).set('Cookie', admin());
    expect(r.status).toBe(204);
    expect(r.text).toBe('');
    expect(products.map(p => p.id)).not.toContain(1);
  });
  test('DELETE inexistente devuelve 404', async () => {
    const r = await request(app).delete('/api/products/9999').set('Origin', ORIGIN).set('Cookie', admin());
    expect(r.status).toBe(404);
  });
  test('DELETE con ID inválido devuelve 400', async () => {
    const r = await request(app).delete('/api/products/abc').set('Origin', ORIGIN).set('Cookie', admin());
    expect(r.status).toBe(400);
  });
});

describe('Protección del origen', () => {
  test('POST desde otro origen devuelve 403', async () => {
    const r = await request(app).post('/api/products').set('Origin', 'https://otro-sitio.example')
      .set('Cookie', admin()).send(productData);
    expect(r.status).toBe(403);
    expect(products).toHaveLength(2);
  });
  test('POST sin Origin devuelve 403', async () => {
    const r = await request(app).post('/api/products').set('Cookie', admin()).send(productData);
    expect(r.status).toBe(403);
  });
});
