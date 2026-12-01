
import jwt from "jsonwebtoken";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

export async function requireAuth(req, res, next) {
  const token = req.cookies?.auth_token;

  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({
      message: "Debes iniciar sesión para continuar",
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    if (
      !decoded ||
      typeof decoded !== "object" ||
      !Number.isInteger(decoded.id)
    ) {
      return res.status(401).json({
        message: "Tu sesión no es válida",
      });
    }

    // Consultar los permisos actuales desde Neon
    const users = await sql`
      SELECT id, email, role
      FROM users
      WHERE id = ${decoded.id}
      LIMIT 1
    `;

    if (users.length === 0) {
      return res.status(401).json({
        message: "Tu sesión ya no es válida. Inicia sesión nuevamente",
      });
    }

    req.user = users[0];

    next();
  } catch (error) {
    // Distinguir errores de la base de datos y errores del token
    if (error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError" ||
        error.name === "NotBeforeError") {
      return res.status(401).json({
        message: "Tu sesión expiró o no es válida. Inicia sesión nuevamente",
      });
    }

    console.error("Error al verificar sesión:", error.message);

    return res.status(500).json({
      message: "No fue posible verificar tu sesión",
    });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Debes iniciar sesión para continuar",
      });
    }

    if (req.user.role !== role) {
      return res.status(403).json({
        message: "No tienes permisos para realizar esta operación",
      });
    }

    next();
  };
}
