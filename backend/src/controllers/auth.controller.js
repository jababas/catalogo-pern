
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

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

    const users = await sql`
      SELECT id, email, password_hash, role
      FROM users
      WHERE email = ${normalizedEmail}
      LIMIT 1
    `;

    const user = users[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        message: "Credenciales incorrectas",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET no está configurado");
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h", algorithm: "HS256" }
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
    const users = await sql`
      SELECT id, email, role
      FROM users
      WHERE id = ${req.user.id}
      LIMIT 1
    `;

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

export function logout(req, res) {
  const isProduction = process.env.NODE_ENV === "production";

  res.clearCookie("auth_token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  });

  return res.status(200).json({
    message: "Sesión cerrada correctamente",
  });
}



