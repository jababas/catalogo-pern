import { jest, test, expect } from '@jest/globals';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.JWT_SECRET = 'clave-exclusiva-para-pruebas-automatizadas';
process.env.DATABASE_URL = 'postgresql://fake:fake@localhost/pruebas';

const fakeSql = jest.fn(async () => []);

jest.unstable_mockModule('../src/db.js', () => ({
  sql: fakeSql,

  // Simulación de Drizzle ORM
  
db: {
  select: () => ({
    from: () => ({
      where: () => ({
        limit: async () => []
      })
    })
  })
}

}));

jest.unstable_mockModule('@neondatabase/serverless', () => ({ neon: () => fakeSql }));
const { default: app } = await import('../src/app.js');

test('el sexto intento de login devuelve 429', async () => {
  for (let intento = 1; intento <= 6; intento++) {
    const r = await request(app).post('/api/auth/login')
      .set('Origin', process.env.CLIENT_ORIGIN)
      .send({ email: 'noexiste@example.com', password: 'incorrecta' });
    if (intento <= 5) expect(r.status).toBe(401);
    else {
      expect(r.status).toBe(429);
      expect(r.body.message).toMatch(/Demasiados intentos/i);
    }
  }
});
