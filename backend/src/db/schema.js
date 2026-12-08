
import { sql } from "drizzle-orm";

import {
  pgTable,
  serial,
  varchar,
  numeric,
  text,
  timestamp,
  uuid,
  integer,
  index,
  check
} from "drizzle-orm/pg-core";

// HU01-HU04: Tabla de productos
export const products = pgTable("products", {
  id: serial("id").primaryKey(),

  name: varchar("name", { length: 255 }).notNull(),

  price: numeric("price", {
    precision: 10,
    scale: 2
  }).notNull(),

  image: text("image").notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true
  }).defaultNow()

}, (table) => [
  check("products_price_check", sql`${table.price} > 0`)
]);

// INV01: Tabla de usuarios
export const users = pgTable("users", {
  id: serial("id").primaryKey(),

  email: varchar("email", { length: 255 })
    .notNull()
    .unique("users_email_key"),

  passwordHash: text("password_hash").notNull(),

  role: varchar("role", { length: 20 })
    .notNull()
    .default("viewer"),

  createdAt: timestamp("created_at", {
    withTimezone: true
  }).defaultNow()

}, (table) => [
  check(
    "users_role_check",
    sql`${table.role} IN ('admin', 'viewer')`
  )
]);

// INV01: Tabla de sesiones
export const userSessions = pgTable("user_sessions", {
  id: uuid("id").primaryKey(),

  userId: integer("user_id")
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade"
    }),

  createdAt: timestamp("created_at", {
    withTimezone: true
  }).notNull().defaultNow(),

  expiresAt: timestamp("expires_at", {
    withTimezone: true
  }).notNull(),

  revokedAt: timestamp("revoked_at", {
    withTimezone: true
  })

}, (table) => [
  index("idx_user_sessions_user_id").on(table.userId)
]);
