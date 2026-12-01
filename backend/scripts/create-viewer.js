
import "dotenv/config";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";

const { DATABASE_URL, VIEWER_EMAIL, VIEWER_PASSWORD } = process.env;

if (!DATABASE_URL || !VIEWER_EMAIL || !VIEWER_PASSWORD) {
  console.error("Faltan variables para crear el usuario viewer");
  process.exit(1);
}

if (VIEWER_PASSWORD.length < 12) {
  console.error("La contraseña debe tener al menos 12 caracteres");
  process.exit(1);
}

try {
  const sql = neon(DATABASE_URL);

  const email = VIEWER_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(VIEWER_PASSWORD, 12);

  const users = await sql`
    INSERT INTO users (email, password_hash, role)
    VALUES (${email}, ${passwordHash}, 'viewer')
    ON CONFLICT (email) DO NOTHING
    RETURNING id, email, role
  `;

  if (users.length === 0) {
    console.log("Ya existe un usuario con ese correo");
  } else {
    console.log("Usuario viewer creado:", users[0]);
  }
} catch (error) {
  console.error("Error al crear viewer:", error.message);
  process.exitCode = 1;
}
