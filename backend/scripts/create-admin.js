import "dotenv/config";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Faltan variables para crear el administrador");
  process.exit(1);
}

if (ADMIN_PASSWORD.length < 12) {
  console.error("La contraseña debe tener al menos 12 caracteres");
  process.exit(1);
}

try {
  const sql = neon(DATABASE_URL);

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

  const users = await sql`
    INSERT INTO users (email, password_hash, role)
    VALUES (${email}, ${passwordHash}, 'admin')
    ON CONFLICT (email) DO NOTHING
    RETURNING id, email, role
  `;

  if (users.length === 0) {
    console.log("Ya existe un usuario con ese correo");
  } else {
    console.log("Administrador creado:", users[0]);
  }
} catch (error) {
  console.error("No se pudo crear el administrador:", error.message);
  process.exitCode = 1;
}