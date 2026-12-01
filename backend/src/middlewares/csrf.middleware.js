
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function requireTrustedOrigin(req, res, next) {
  // Las solicitudes de consulta no modifican información.
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const allowedOrigin = process.env.CLIENT_ORIGIN;
  const requestOrigin = req.get("Origin");

  if (!allowedOrigin) {
    console.error("CLIENT_ORIGIN no está configurado");

    return res.status(500).json({
      message: "La seguridad del servidor no está configurada"
    });
  }

  // Rechazar solicitudes sin origen o desde sitios no autorizados.
  if (!requestOrigin || requestOrigin !== allowedOrigin) {
    return res.status(403).json({
      message: "La solicitud proviene de un origen no autorizado"
    });
  }

  next();
}
