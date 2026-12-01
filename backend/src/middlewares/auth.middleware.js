
import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const token = req.cookies?.auth_token;

  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({
      message: "Debes iniciar sesión",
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
      !Number.isInteger(decoded.id) ||
      typeof decoded.role !== "string"
    ) {
      return res.status(401).json({
        message: "Sesión no válida",
      });
    }

    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({
      message: "Sesión inválida o expirada",
    });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Debes iniciar sesión",
      });
    }

    if (req.user.role !== role) {
      return res.status(403).json({
        message: "No tienes permisos para esta operación",
      });
    }
    next();
  };
}
