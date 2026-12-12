function registerProductRoutes(
  app,
  db,
  requireAuth,
  requireAdmin
) {
  // Public catalogue
  app.get("/api/products", async (req, res) => {
    try {
      const [rows] = await db.execute(
        `SELECT product_id, price, product_data
         FROM catalog_products
         WHERE is_active = TRUE
         ORDER BY sport_slug, name`
      );

      const products = rows.map((row) => ({
        ...(typeof row.product_data === "string"
          ? JSON.parse(row.product_data)
          : row.product_data),
        id: row.product_id,
        price: Number(row.price)
      }));

      res.json({ products });

    } catch (error) {
      console.error("Catalogue error:", error.code);
      res.status(500).json({
        message: "Unable to load products."
      });
    }
  });

  // Admin product list
  app.get(
    "/api/admin/products",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const [rows] = await db.execute(
          `SELECT
             product_id,
             name,
             sport_slug,
             garment_type,
             price,
             is_active,
             updated_at
           FROM catalog_products
           ORDER BY sport_slug, name`
        );

        res.json({
          products: rows.map((row) => ({
            id: row.product_id,
            name: row.name,
            sportSlug: row.sport_slug,
            garmentType: row.garment_type,
            price: Number(row.price),
            isActive: Boolean(row.is_active),
            updatedAt: row.updated_at
          }))
        });

      } catch (error) {
        console.error("Admin products:", error.code);
        res.status(500).json({
          message: "Unable to load admin products."
        });
      }
    }
  );

  // Update product price and availability
  app.patch(
    "/api/admin/products/:productId",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const { productId } = req.params;
        const { price, isActive } = req.body || {};

        if (
          typeof price !== "number" ||
          !Number.isFinite(price) ||
          price < 0 ||
          price > 1000000 ||
          Math.abs(price * 100 - Math.round(price * 100)) > 0.000001
        ) {
          return res.status(400).json({
            message: "Invalid product price."
          });
        }

        if (typeof isActive !== "boolean") {
          return res.status(400).json({
            message: "Invalid availability status."
          });
        }

        const [result] = await db.execute(
          `UPDATE catalog_products
           SET price = ?, is_active = ?
           WHERE product_id = ?`,
          [price, isActive ? 1 : 0, productId]
        );

        if (result.affectedRows === 0) {
          return res.status(404).json({
            message: "Product not found."
          });
        }

        res.json({
          message: "Product updated successfully.",
          product: {
            id: productId,
            price,
            isActive
          }
        });

      } catch (error) {
        console.error("Product update:", error.code);
        res.status(500).json({
          message: "Unable to update product."
        });
      }
    }
  );
}

module.exports = { registerProductRoutes };