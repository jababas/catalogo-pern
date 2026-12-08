import { db } from "../db.js";
import { desc, eq } from "drizzle-orm";
import { products as productsTable } from "../db/schema.js";

import {
  createProductSchema,
  updateProductSchema
} from "../schemas/products.schema.js";


// Obtener todos los productos de la base de datos

export const getProducts = async (req, res) => {
  try {
    // HU01: consultar productos utilizando Drizzle ORM
    const products = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        price: productsTable.price,
        image: productsTable.image
      })
      .from(productsTable)
      .orderBy(desc(productsTable.id));

    return res.status(200).json({
      success: true,
      data: products
    });

  } catch (error) {
    console.error("Error al consultar productos:", error);

    return res.status(500).json({
      success: false,
      message: "Error interno del servidor"
    });
  }
};


// Registrar un producto nuevo
export const createProduct = async (req, res) => {
  try {
    // Validar los datos recibidos
    const result = createProductSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Datos del producto inválidos",
        errors: result.error.flatten()
      });
    }

    // Obtener los datos validados
    const { name, price, image } = result.data;

    // Insertar el producto en PostgreSQL
    
const products = await db
  .insert(productsTable)
  .values({
    name,
    price: String(price),
    image
  })
  .returning({
    id: productsTable.id,
    name: productsTable.name,
    price: productsTable.price,
    image: productsTable.image
  });



    // Responder con el producto registrado
    return res.status(201).json({
      success: true,
      message: "Producto registrado correctamente",
      data: products[0]
    });

  } catch (error) {
    console.error("Error al registrar producto:", error);

    return res.status(500).json({
      success: false,
      message: "Error interno del servidor"
    });
  }
};

// Actualizar un producto existente
export const updateProduct = async (req, res) => {
  try {
    // Obtener el ID desde la URL
    const id = Number(req.params.id);

    // Validar que el ID sea correcto
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID de producto inválido"
      });
    }

    // Validar los nuevos datos
    const result = updateProductSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Datos del producto inválidos",
        errors: result.error.flatten()
      });
    }

    // Obtener datos validados
    const { name, price, image } = result.data;

    // Actualizar producto en PostgreSQL
   
const products = await db
  .update(productsTable)
  .set({
    name,
    price: String(price),
    image
  })
  .where(eq(productsTable.id, id))
  .returning({
    id: productsTable.id,
    name: productsTable.name,
    price: productsTable.price,
    image: productsTable.image
  });


    // Comprobar que el producto exista
    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Producto no encontrado"
      });
    }

    // Responder con el producto actualizado
    return res.status(200).json({
      success: true,
      message: "Producto actualizado correctamente",
      data: products[0]
    });

  } catch (error) {
    console.error("Error al actualizar producto:", error);

    return res.status(500).json({
      success: false,
      message: "Error interno del servidor"
    });
  }
};

// Eliminar un producto existente
export const deleteProduct = async (req, res) => {
  try {
    // Obtener el ID desde la URL
    const id = Number(req.params.id);

    // Validar el identificador
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID de producto inválido"
      });
    }

    // Eliminar el producto de PostgreSQL
    
const products = await db
  .delete(productsTable)
  .where(eq(productsTable.id, id))
  .returning({
    id: productsTable.id
  });


    // Verificar si el producto existía
    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Producto no encontrado"
      });
    }

    // Eliminación exitosa
    return res.status(204).send();

  } catch (error) {
    console.error("Error al eliminar producto:", error);

    return res.status(500).json({
      success: false,
      message: "Error interno del servidor"
    });
  }
};