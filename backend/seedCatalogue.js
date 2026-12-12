require("dotenv").config({
  path: require("path").join(__dirname, ".env")
});

const mysql = require("mysql2/promise");
const catalogue = require("./catalogue.json");

async function seedCatalogue() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log("Database connected");

    await connection.beginTransaction();

    let inserted = 0;
    let skipped = 0;

    for (const product of catalogue) {
      const [result] = await connection.execute(
        `INSERT INTO catalog_products (
          product_id,
          name,
          sport_slug,
          garment_type,
          price,
          is_active,
          product_data
        )
        VALUES (?, ?, ?, ?, ?, TRUE, ?)
        ON DUPLICATE KEY UPDATE
          product_id = catalog_products.product_id`,
        [
          product.id,
          product.name,
          product.sportSlug,
          product.garmentType,
          product.price,
          JSON.stringify(product)
        ]
      );

      if (result.affectedRows === 1) {
        inserted++;
      } else {
        skipped++;
      }
    }

    await connection.commit();

    const [rows] = await connection.execute(
      "SELECT COUNT(*) AS total FROM catalog_products"
    );

    console.log("Catalogue import completed");
    console.log("Source products:", catalogue.length);
    console.log("Inserted:", inserted);
    console.log("Skipped:", skipped);
    console.log("Database products:", rows[0].total);

  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error("Import failed:", error.message);
    process.exitCode = 1;

  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedCatalogue();