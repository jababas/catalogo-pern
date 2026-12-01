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


//Ruta para soliciturs que modifican info
app.use(requireTrustedOrigin);

// Rutas del catálogo
app.use("/api/products", productsRoutes);

//Ruta para el login
app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`API funcionando en http://localhost:${PORT}`);
});