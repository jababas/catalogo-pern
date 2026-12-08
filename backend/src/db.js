
import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

// Cliente original de Neon
export const sql = neon(process.env.DATABASE_URL);

// Nueva instancia del ORM Drizzle
export const db = drizzle({ client: sql });
