
import { Router } from "express";

import {
  login,
  logout,
  getCurrentUser
} from "../controllers/auth.controller.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { loginLimiter } from "../middlewares/loginLimiter.middleware.js";

const router = Router();

router.post("/login", loginLimiter, login);
router.get("/me", requireAuth, getCurrentUser);
router.post("/logout", requireAuth, logout);

export default router;


