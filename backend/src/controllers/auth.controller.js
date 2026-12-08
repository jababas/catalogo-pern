
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { db } from "../db.js";
import { eq, and, isNull } from "drizzle-orm";
import {
  users as usersTable,
  userSessions as userSessionsTable
} from "../db/schema.js";



export async function login(req, res) {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Correo y contraseña son obligatorios",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    
const users = await db
  .select({
    id: usersTable.id,
    email: usersTable.email,
    password_hash: usersTable.passwordHash,
    role: usersTable.role
  })
  .from(usersTable)
  .where(eq(usersTable.email, normalizedEmail))
  .limit(1);


    const user = users[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        message: "Credenciales incorrectas",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET no está configurado");
    }

    
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET no está configurado");
}

// Crear un identificador único para la sesión

const sessionId = randomUUID();

// La sesión tendrá una duración de una hora
const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

// Registrar sesión mediante Drizzle ORM
await db
  .insert(userSessionsTable)
  .values({
    id: sessionId,
    userId: user.id,
    expiresAt
  })
  .returning({
    id: userSessionsTable.id
  });


// Crear JWT vinculado a la sesión
const token = jwt.sign(
  {
    id: user.id,
    sid: sessionId,
    role: user.role
  },
  process.env.JWT_SECRET,
  {
    expiresIn: "1h",
    algorithm: "HS256"
  }
);


    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 60 * 60 * 1000,
      path: "/",
    });

    return res.status(200).json({
      message: "Inicio de sesión exitoso",
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error al iniciar sesión:", error.message);

    return res.status(500).json({
      message: "Error interno del servidor",
    });
  }
}

export async function getCurrentUser(req, res) {
  try {
    
const users = await db
  .select({
    id: usersTable.id,
    email: usersTable.email,
    role: usersTable.role
  })
  .from(usersTable)
  .where(eq(usersTable.id, req.user.id))
  .limit(1);


    if (users.length === 0) {
      return res.status(401).json({
        message: "Tu sesión ya no es válida",
      });
    }

    return res.status(200).json({
      user: users[0],
    });
  } catch (error) {
    console.error("Error al consultar sesión:", error.message);

    return res.status(500).json({
      message: "No se pudo consultar la sesión",
    });
  }
}


export async function logout(req, res) {
  try {
    // Revocar la sesión actual en Neon
    
await db
  .update(userSessionsTable)
  .set({
    revokedAt: new Date()
  })
  .where(
    and(
      eq(userSessionsTable.id, req.user.sessionId),
      eq(userSessionsTable.userId, req.user.id),
      isNull(userSessionsTable.revokedAt)
    )
  )
  .returning({
    id: userSessionsTable.id
  });


    const isProduction = process.env.NODE_ENV === "production";

    res.clearCookie("auth_token", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/"
    });

    return res.status(200).json({
      message: "Sesión cerrada correctamente"
    });
  } catch (error) {
    console.error("Error al cerrar sesión:", error.message);

    return res.status(500).json({
      message: "No se pudo cerrar la sesión. Inténtalo nuevamente."
    });
  }
}




