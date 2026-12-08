
import { db } from "../src/db.js";
import { products } from "../src/db/schema.js";
import { desc } from "drizzle-orm";

// Construir consulta con Drizzle
const query = db
  .select({
    id: products.id,
    name: products.name,
    price: products.price,
    image: products.image
  })
  .from(products)
  .orderBy(desc(products.id));

// Mostrar el SQL generado automáticamente
console.log("SQL generado por Drizzle:");
console.log(query.toSQL().sql);

try {
  // Ejecutar SELECT contra Neon
  const result = await query;

  console.log("Conexión y consulta exitosas.");
  console.log("Productos encontrados:", result.length);
} catch (error) {
  console.error("Error al consultar Neon:", error.message);
  process.exitCode = 1;
}
