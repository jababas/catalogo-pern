import { PgDialect } from "drizzle-orm/pg-core";
import { jest, beforeEach, describe, test, expect } from "@jest/globals";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";

// Entorno de pruebas: no se utiliza la base de datos real de Neon
process.env.NODE_ENV = "test";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.JWT_SECRET = "clave-exclusiva-para-pruebas-automatizadas";
process.env.DATABASE_URL = "postgresql://fake:fake@localhost/pruebas";

const ORIGIN = process.env.CLIENT_ORIGIN;

let products = [];
let users = [];
let sessions = [];
let nextId = 3;

// Simulación de las consultas SQL
const sqlMock = jest.fn(async (parts, ...values) => {
  const query = parts
    .join("?")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();

  // Consultar productos
  if (query.startsWith("SELECT ID, NAME, PRICE, IMAGE FROM PRODUCTS")) {
    return [...products].sort((a, b) => b.id - a.id);
  }

  // Registrar producto
  if (query.startsWith("INSERT INTO PRODUCTS")) {
    const [name, price, image] = values;

    const product = {
      id: nextId++,
      name,
      price: Number(price).toFixed(2),
      image
    };

    products.push(product);
    return [product];
  }

  // Actualizar producto
  if (query.startsWith("UPDATE PRODUCTS")) {
    const [name, price, image, id] = values;

    const product = products.find(
      (p) => p.id === Number(id)
    );

    if (!product) return [];

    Object.assign(product, {
      name,
      price: Number(price).toFixed(2),
      image
    });

    return [{ ...product }];
  }

  // Eliminar producto
  if (query.startsWith("DELETE FROM PRODUCTS")) {
    const index = products.findIndex(
      (p) => p.id === Number(values[0])
    );

    if (index === -1) return [];

    return [{ id: products.splice(index, 1)[0].id }];
  }

  // Consultar usuario por correo
  if (
    query.includes("FROM USERS") &&
    query.includes("WHERE EMAIL")
  ) {
    return users
      .filter((u) => u.email === values[0])
      .map((u) => ({ ...u }));
  }

  // Consultar usuario por ID
  if (
    query.includes("FROM USERS") &&
    query.includes("WHERE ID")
  ) {
    return users
      .filter((u) => u.id === Number(values[0]))
      .map(({ id, email, role }) => ({
        id,
        email,
        role
      }));
  }

  // Crear sesión
  if (query.includes("INSERT INTO USER_SESSIONS")) {
    const [id, userId] = values;

    sessions.push({
      id,
      user_id: Number(userId),
      revoked: false,
      expires_at: Date.now() + 60 * 60 * 1000
    });

    return [];
  }

  // Consultar sesión activa
  if (
    query.includes("FROM USER_SESSIONS") &&
    query.startsWith("SELECT")
  ) {
    const [id, userId] = values;

    return sessions
      .filter(
        (s) =>
          s.id === id &&
          s.user_id === Number(userId) &&
          !s.revoked &&
          s.expires_at > Date.now()
      )
      .map((s) => ({ id: s.id }));
  }

  // Revocar sesión
  if (query.includes("UPDATE USER_SESSIONS")) {
    const [id, userId] = values;

    const session = sessions.find(
      (s) =>
        s.id === id &&
        s.user_id === Number(userId) &&
        !s.revoked
    );

    if (!session) return [];

    session.revoked = true;

    return [{ id: session.id }];
  }

  throw new Error(`Consulta no simulada: ${query}`);
});


// Simulación de la consulta SELECT de Drizzle
const dbSelectMock = jest.fn(() => ({
  from: () => ({
    orderBy: async () =>
      [...products].sort((a, b) => b.id - a.id)
  })
}));


// Simulación de INSERT utilizando Drizzle ORM
const dbInsertMock = jest.fn(() => ({
  values: ({ name, price, image }) => ({
    returning: async () => {
      const product = {
        id: nextId++,
        name,
        price: Number(price).toFixed(2),
        image
      };

      products.push(product);

      return [{ ...product }];
    }
  })
}));


// Simulación de UPDATE con Drizzle
const pgDialect = new PgDialect();

const dbUpdateMock = jest.fn(() => ({
  set: ({ name, price, image }) => ({
    where: (condition) => ({
      returning: async () => {

        // Obtener el ID de la condición WHERE
        const query = pgDialect.sqlToQuery(condition);
        const id = Number(query.params[0]);

        // Buscar el producto simulado
        const product = products.find(
          (p) => p.id === id
        );

        // Si no existe, devolver arreglo vacío
        if (!product) return [];

        // Actualizar los datos simulados
        Object.assign(product, {
          name,
          price: Number(price).toFixed(2),
          image
        });

        // Simular RETURNING
        return [{ ...product }];
      }
    })
  })
}));


// Simulación de DELETE con Drizzle ORM
const dbDeleteMock = jest.fn(() => ({
  where: (condition) => ({
    returning: async () => {
      // Recuperar el ID de la condición WHERE
      const query = pgDialect.sqlToQuery(condition);
      const id = Number(query.params[0]);

      // Buscar el producto en los datos simulados
      const index = products.findIndex(
        (p) => p.id === id
      );

      // Si no existe, devolver un arreglo vacío
      if (index === -1) return [];

      // Eliminar el producto del arreglo simulado
      const [deletedProduct] = products.splice(index, 1);

      // Simular RETURNING id
      return [{ id: deletedProduct.id }];
    }
  })
}));





// Registrar mocks antes de importar Express
jest.unstable_mockModule("../src/db.js", () => ({
  sql: sqlMock,
  db: {
    select: dbSelectMock,
    insert: dbInsertMock,
    update: dbUpdateMock,
    delete: dbDeleteMock
  }
}));

jest.unstable_mockModule("@neondatabase/serverless", () => ({
  neon: () => sqlMock
}));

const { default: app } = await import("../src/app.js");

// Datos ficticios
const productData = {
  name: "Mouse",
  price: 250,
  image: "https://example.com/mouse.jpg"
};

// Crear una cookie con una sesión simulada
const cookieFor = (role, id) => {
  const sessionId = randomUUID();

  sessions.push({
    id: sessionId,
    user_id: id,
    revoked: false,
    expires_at: Date.now() + 60 * 60 * 1000
  });

  const token = jwt.sign(
    {
      id,
      role,
      sid: sessionId
    },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: "1h"
    }
  );

  return `auth_token=${token}`;
};

const admin = () => cookieFor("admin", 10);
const viewer = () => cookieFor("viewer", 11);

// Reiniciar los datos antes de cada prueba
beforeEach(() => {
  nextId = 3;

  products = [
    {
      id: 1,
      name: "Teclado",
      price: "499.00",
      image: "https://example.com/teclado.jpg"
    },
    {
      id: 2,
      name: "Monitor",
      price: "1999.00",
      image: "https://example.com/monitor.jpg"
    }
  ];

  users = [
    {
      id: 10,
      email: "admin@example.com",
      password_hash: bcrypt.hashSync("ClaveAdmin123!", 4),
      role: "admin"
    },
    {
      id: 11,
      email: "viewer@example.com",
      password_hash: bcrypt.hashSync("ClaveViewer123!", 4),
      role: "viewer"
    }
  ];

  sessions = [];
  sqlMock.mockClear();
  dbSelectMock.mockClear();
  dbInsertMock.mockClear();
  dbUpdateMock.mockClear();
  dbDeleteMock.mockClear();
});

// PRUEBAS DE REVOCACIÓN
describe("Revocación de sesiones", () => {
  test("Un JWT revocado no puede reutilizarse", async () => {
    const agent = request.agent(app);

    const loginResponse = await agent
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({
        email: "admin@example.com",
        password: "ClaveAdmin123!"
      });

    expect(loginResponse.status).toBe(200);

    const oldCookie = loginResponse.headers["set-cookie"][0]
      .split(";")[0];

    // La sesión inicialmente debe funcionar
    const beforeLogout = await agent.get("/api/auth/me");

    expect(beforeLogout.status).toBe(200);

    // Cerrar sesión
    const logoutResponse = await agent
      .post("/api/auth/logout")
      .set("Origin", ORIGIN);

    expect(logoutResponse.status).toBe(200);

    // Intentar utilizar la cookie anterior
    const afterLogout = await request(app)
      .get("/api/auth/me")
      .set("Cookie", oldCookie);

    expect(afterLogout.status).toBe(401);
  });
});

// PRUEBAS DEL SERVIDOR
describe("Servidor y consulta pública", () => {
  test("GET / devuelve 200", async () => {
    const r = await request(app).get("/");

    expect(r.status).toBe(200);
    expect(r.body.message).toBe(
      "Servidor del catálogo PERN funcionando"
    );
  });

  test("GET /api/products devuelve los productos", async () => {
    const r = await request(app).get("/api/products");

    expect(r.status).toBe(200);
    expect(r.body.data).toHaveLength(2);
  });

  test("GET /api/products permite catálogo vacío", async () => {
    products = [];

    const r = await request(app).get("/api/products");

    expect(r.status).toBe(200);
    expect(r.body.data).toEqual([]);
  });
});

// PRUEBAS DE AUTENTICACIÓN
describe("Autenticación", () => {
  test("Login válido responde 200 y cookie HttpOnly", async () => {
    const r = await request(app)
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({
        email: "admin@example.com",
        password: "ClaveAdmin123!"
      });

    expect(r.status).toBe(200);
    expect(r.body.user.role).toBe("admin");
    expect(r.headers["set-cookie"]?.[0]).toMatch(/HttpOnly/i);
  });

  test("Contraseña incorrecta responde 401", async () => {
    const r = await request(app)
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({
        email: "admin@example.com",
        password: "incorrecta"
      });

    expect(r.status).toBe(401);
    expect(r.body.message).toBe("Credenciales incorrectas");
  });

  test("Login sin contraseña responde 400", async () => {
    const r = await request(app)
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({
        email: "admin@example.com"
      });

    expect(r.status).toBe(400);
  });

  test("GET /auth/me con sesión devuelve usuario", async () => {
    const r = await request(app)
      .get("/api/auth/me")
      .set("Cookie", admin());

    expect(r.status).toBe(200);
    expect(r.body.user.email).toBe("admin@example.com");
  });

  test("GET /auth/me sin sesión devuelve 401", async () => {
    const r = await request(app).get("/api/auth/me");

    expect(r.status).toBe(401);
  });

  test("Logout elimina cookie y devuelve 200", async () => {
    const r = await request(app)
      .post("/api/auth/logout")
      .set("Origin", ORIGIN)
      .set("Cookie", admin());

    expect(r.status).toBe(200);
    expect(r.headers["set-cookie"]?.[0]).toMatch(/auth_token=;/);
  });
});

// PRUEBAS DE PERMISOS
describe("Permisos", () => {
  test("POST sin sesión devuelve 401", async () => {
    const r = await request(app)
      .post("/api/products")
      .set("Origin", ORIGIN)
      .send(productData);

    expect(r.status).toBe(401);
  });

  test("POST como viewer devuelve 403", async () => {
    const r = await request(app)
      .post("/api/products")
      .set("Origin", ORIGIN)
      .set("Cookie", viewer())
      .send(productData);

    expect(r.status).toBe(403);
  });

  test("El rol vigente en Neon prevalece sobre el JWT", async () => {
    const tokenDesactualizado = cookieFor("admin", 11);

    const r = await request(app)
      .post("/api/products")
      .set("Origin", ORIGIN)
      .set("Cookie", tokenDesactualizado)
      .send(productData);

    expect(r.status).toBe(403);
  });

  test("PUT y DELETE sin sesión devuelven 401", async () => {
    const put = await request(app)
      .put("/api/products/1")
      .set("Origin", ORIGIN)
      .send(productData);

    const del = await request(app)
      .delete("/api/products/1")
      .set("Origin", ORIGIN);

    expect(put.status).toBe(401);
    expect(del.status).toBe(401);
  });
});

// PRUEBAS CRUD ADMINISTRATIVO
describe("CRUD administrativo", () => {
  test("POST válido devuelve 201", async () => {
    const r = await request(app)
      .post("/api/products")
      .set("Origin", ORIGIN)
      .set("Cookie", admin())
      .send(productData);

    expect(r.status).toBe(201);
    expect(r.body.data.name).toBe("Mouse");
    expect(products).toHaveLength(3);
    expect(dbInsertMock).toHaveBeenCalledTimes(1);
  });

  test("POST con precio inválido devuelve 400", async () => {
    const r = await request(app)
      .post("/api/products")
      .set("Origin", ORIGIN)
      .set("Cookie", admin())
      .send({
        ...productData,
        price: -5
      });

    expect(r.status).toBe(400);
    expect(products).toHaveLength(2);
    expect(dbInsertMock).not.toHaveBeenCalled();
  });

  test("PUT válido devuelve 200", async () => {
    const r = await request(app)
      .put("/api/products/1")
      .set("Origin", ORIGIN)
      .set("Cookie", admin())
      .send({
        ...productData,
        name: "Mouse actualizado"
      });

    expect(r.status).toBe(200);
    expect(dbUpdateMock).toHaveBeenCalledTimes(1);
    expect(products.find((p) => p.id === 1).name)
      .toBe("Mouse actualizado");
  });

  test("PUT inexistente devuelve 404", async () => {
    const r = await request(app)
      .put("/api/products/9999")
      .set("Origin", ORIGIN)
      .set("Cookie", admin())
      .send(productData);

    expect(r.status).toBe(404);
    expect(dbUpdateMock).toHaveBeenCalledTimes(1);
  });

  test("DELETE válido devuelve 204 sin cuerpo", async () => {
    const r = await request(app)
      .delete("/api/products/1")
      .set("Origin", ORIGIN)
      .set("Cookie", admin());

    expect(r.status).toBe(204);
    expect(r.text).toBe("");
    expect(dbDeleteMock).toHaveBeenCalledTimes(1);

    expect(products.map((p) => p.id)).not.toContain(1);
  });

  test("DELETE inexistente devuelve 404", async () => {
    const r = await request(app)
      .delete("/api/products/9999")
      .set("Origin", ORIGIN)
      .set("Cookie", admin());

    expect(r.status).toBe(404);
    expect(dbDeleteMock).toHaveBeenCalledTimes(1);
  });

  test("DELETE con ID inválido devuelve 400", async () => {
    const r = await request(app)
      .delete("/api/products/abc")
      .set("Origin", ORIGIN)
      .set("Cookie", admin());

    expect(r.status).toBe(400);
    expect(dbDeleteMock).not.toHaveBeenCalled();

  });
});

// PRUEBAS DE PROTECCIÓN DEL ORIGEN
describe("Protección del origen", () => {
  test("POST desde otro origen devuelve 403", async () => {
    const r = await request(app)
      .post("/api/products")
      .set("Origin", "https://otro-sitio.example")
      .set("Cookie", admin())
      .send(productData);

    expect(r.status).toBe(403);
    expect(products).toHaveLength(2);
  });

  test("POST sin Origin devuelve 403", async () => {
    const r = await request(app)
      .post("/api/products")
      .set("Cookie", admin())
      .send(productData);

    expect(r.status).toBe(403);
  });
});
