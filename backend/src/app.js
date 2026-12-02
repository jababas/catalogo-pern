
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { requireTrustedOrigin } from "./middlewares/csrf.middleware.js";
import productsRoutes from "./routes/products.routes.js";
import authRoutes from "./routes/auth.routes.js";

const app = express();

// Configuración del proxy inverso de Render
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Middlewares
app.use(express.json());
app.use(cookieParser());

app.use(cors({
  origin: process.env.CLIENT_ORIGIN,
  credentials: true
}));

app.use(helmet());
app.use(morgan("dev"));

// Ruta de prueba
app.get("/", (req, res) => {
  res.json({
    message: "Servidor del catálogo PERN funcionando"
  });
});

// Protección de solicitudes que modifican información
app.use(requireTrustedOrigin);

// Rutas del catálogo
app.use("/api/products", productsRoutes);

// Rutas de autenticación
app.use("/api/auth", authRoutes);

export default app;
