import { db } from "../db.js";
import {
  eq,
  and,
  isNull,
  gt,
  sql as drizzleSql
} from "drizzle-orm";
import {
  users as usersTable,
  userSessions as userSessionsTable
} from "../db/schema.js";
import jwt from "jsonwebtoken";

export async function requireAuth(req, res, next) {
  const token = req.cookies?.auth_token;

  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({
      message: "Debes iniciar sesión para continuar"
    });
  }

  let decoded;

  // Primero verificar el JWT
  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    if (
      !decoded ||
      typeof decoded !== "object" ||
      !Number.isSafeInteger(decoded.id) ||
      decoded.id <= 0 ||
      typeof decoded.sid !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(decoded.sid)
    ) {
      return res.status(401).json({
        message: "Tu sesión no es válida. Inicia sesión nuevamente"
      });
    }
  } catch {
    return res.status(401).json({
      message: "Tu sesión expiró o no es válida. Inicia sesión nuevamente"
    });
  }

  // Después comprobar usuario y sesión en Neon
  try {
    
const users = await db
  .select({
    id: usersTable.id,
    email: usersTable.email,
    role: usersTable.role
  })
  .from(usersTable)
  .where(eq(usersTable.id, decoded.id))
  .limit(1);


    if (users.length === 0) {
      return res.status(401).json({
        message: "Tu cuenta ya no está disponible. Inicia sesión nuevamente"
      });
    }

    
const sessions = await db
  .select({
    id: userSessionsTable.id
  })
  .from(userSessionsTable)
  .where(
    and(
      eq(userSessionsTable.id, decoded.sid),
      eq(userSessionsTable.userId, decoded.id),
      isNull(userSessionsTable.revokedAt),
      gt(
        userSessionsTable.expiresAt,
        drizzleSql`NOW()`
      )
    )
  )
  .limit(1);


    if (sessions.length === 0) {
      return res.status(401).json({
        message: "Tu sesión ha terminado. Inicia sesión nuevamente"
      });
    }

    req.user = {
      ...users[0],
      sessionId: decoded.sid
    };

    next();
  } catch (error) {
    console.error("Error al verificar sesión:", error.message);

    return res.status(500).json({
      message: "No fue posible verificar tu sesión"
    });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Debes iniciar sesión para continuar"
      });
    }

    if (req.user.role !== role) {
      return res.status(403).json({
        message: "No tienes permisos para realizar esta operación"
      });
    }

    next();
  };
}
