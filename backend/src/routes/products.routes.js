import { Router } from "express";

import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from "../controllers/products.controller.js";

import {
  requireAuth,
  requireRole,
} from "../middlewares/auth.middleware.js";

const router = Router();

// Consultar productos
router.get("/", getProducts);

// Registrar producto
router.post("/", requireAuth, requireRole("admin"), createProduct);

// Editar producto
router.put("/:id", requireAuth, requireRole("admin"), updateProduct);

// Eliminar producto
router.delete("/:id", requireAuth, requireRole("admin"), deleteProduct);

export default router;