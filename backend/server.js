const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ================= DATABASE =================

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "kitchen_dev",
  password: "Curcubeu13!",
  port: 5432,
});

// ================= UPLOAD CONFIG =================

const recipesUploadDir = path.join(__dirname, "uploads", "recipes");
const ingredientsUploadDir = path.join(__dirname, "uploads", "ingredients");

if (!fs.existsSync(recipesUploadDir)) {
  fs.mkdirSync(recipesUploadDir, { recursive: true });
}

if (!fs.existsSync(ingredientsUploadDir)) {
  fs.mkdirSync(ingredientsUploadDir, { recursive: true });
}

function normalizeFileName(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ă/g, "a")
    .replace(/â/g, "a")
    .replace(/î/g, "i")
    .replace(/ș/g, "s")
    .replace(/ţ/g, "t")
    .replace(/ț/g, "t")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const recipeStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, recipesUploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const extension = path.extname(file.originalname);
    cb(null, uniqueName + extension);
  },
});

const ingredientStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, ingredientsUploadDir);
  },
  filename: function (req, file, cb) {
    const baseName =
      normalizeFileName(req.body?.name) ||
      normalizeFileName(
        path.basename(file.originalname, path.extname(file.originalname))
      ) ||
      "ingredient";

    const extension = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `${baseName}${extension}`);
  },
});

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

const recipeUpload = multer({
  storage: recipeStorage,
  fileFilter: function (req, file, cb) {
    if (!allowedImageTypes.includes(file.mimetype)) {
      return cb(new Error("Sunt acceptate doar imagini JPG, PNG sau WEBP."));
    }

    cb(null, true);
  },
});

const ingredientUpload = multer({
  storage: ingredientStorage,
  fileFilter: function (req, file, cb) {
    if (!allowedImageTypes.includes(file.mimetype)) {
      return cb(new Error("Sunt acceptate doar imagini JPG, PNG sau WEBP."));
    }

    cb(null, true);
  },
});

// ================= HELPERS =================

function generateInviteCode(prefix) {
  return `${prefix}-${Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase()}`;
}

function getAvailableActions(row) {
  const actions = [];

  const batchStatus = String(row.status || "").toUpperCase();
  const expiryStatus = String(row.expiry_status || "").toUpperCase();

  if (batchStatus === "EXPIRED" || expiryStatus === "EXPIRAT") {
    return [
      {
        code: "REGISTER_WASTE",
        label: "Elimină stoc",
      },
    ];
  }

  if (
    expiryStatus === "EXPIRĂ CURÂND" ||
    expiryStatus === "EXPIRA CURAND"
  ) {
    actions.push({
      code: "USE_SOON",
      label: "Gătește și salvează",
    });
  }

  actions.push({
    code: "CORRECT_STOCK",
    label: "Corectează stoc",
  });

  if (!row.is_opened) {
    actions.push({
      code: "OPEN_BATCH",
      label: "Marchează ca deschis",
    });
  }

  return actions;
}

// ================= ROOT =================

app.get("/", (req, res) => {
  res.send("Smart Kitchen backend is running.");
});

// ================= INGREDIENTS =================

app.get("/ingredients", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        category_id,
        default_uom_id,
        is_purchasable,
        default_shelf_life_days,
        image_url
      FROM kitchen.ingredients
      ORDER BY name
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare /ingredients:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca ingredientele.",
      details: error.message,
    });
  }
});

app.post("/ingredients", ingredientUpload.single("image"), async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      tenantId,
      name,
      categoryId,
      defaultUomId,
      isPurchasable,
      purchaseUomId,
      lastPrice,
      currency,
      preferredPackageQty,
      preferredPackageLabel,
      defaultShelfLifeDays,
      customShelfLifeDays,
      imageUrl,
      image_url,
    } = req.body;

    if (!tenantId || !name || !defaultUomId) {
      return res.status(400).json({
        error: "Tenant, nume ingredient și UM implicită sunt obligatorii.",
      });
    }

    const finalImageUrl = req.file
      ? `/uploads/ingredients/${req.file.filename}`
      : imageUrl || image_url || null;

    await client.query("BEGIN");

    const existingIngredient = await client.query(
      `
      SELECT id, name
      FROM kitchen.ingredients
      WHERE LOWER(name) = LOWER($1)
      LIMIT 1
      `,
      [name.trim()]
    );

    let ingredientId;

    if (existingIngredient.rows.length > 0) {
      ingredientId = existingIngredient.rows[0].id;

      await client.query(
        `
        UPDATE kitchen.ingredients
        SET
          category_id = COALESCE($2, category_id),
          default_uom_id = COALESCE($3, default_uom_id),
          is_purchasable = $4,
          default_shelf_life_days = COALESCE($5, default_shelf_life_days),
          image_url = COALESCE($6, image_url)
        WHERE id = $1
        `,
        [
          ingredientId,
          categoryId || null,
          defaultUomId,
          isPurchasable !== false && isPurchasable !== "false",
          defaultShelfLifeDays ? Number(defaultShelfLifeDays) : null,
          finalImageUrl,
        ]
      );
    } else {
      const insertIngredient = await client.query(
        `
        INSERT INTO kitchen.ingredients (
          name,
          category_id,
          default_uom_id,
          is_purchasable,
          default_shelf_life_days,
          image_url
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
        `,
        [
          name.trim(),
          categoryId || null,
          defaultUomId,
          isPurchasable !== false && isPurchasable !== "false",
          defaultShelfLifeDays ? Number(defaultShelfLifeDays) : null,
          finalImageUrl,
        ]
      );

      ingredientId = insertIngredient.rows[0].id;
    }

    await client.query(
      `
      INSERT INTO kitchen.tenant_ingredients (
        tenant_id,
        ingredient_id,
        purchase_uom_id,
        last_price,
        currency,
        preferred_package_qty,
        preferred_package_label,
        custom_shelf_life_days
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT DO NOTHING
      `,
      [
        tenantId,
        ingredientId,
        purchaseUomId || null,
        lastPrice ? Number(lastPrice) : null,
        currency || "RON",
        preferredPackageQty ? Number(preferredPackageQty) : null,
        preferredPackageLabel || null,
        customShelfLifeDays ? Number(customShelfLifeDays) : null,
      ]
    );

    await client.query("COMMIT");

    const finalIngredient = await pool.query(
      `
      SELECT id, name, image_url
      FROM kitchen.ingredients
      WHERE id = $1
      `,
      [ingredientId]
    );

    res.status(201).json({
      message: "Ingredientul a fost salvat cu succes.",
      ingredient: finalIngredient.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /ingredients:", error);

    res.status(500).json({
      error: "Nu s-a putut salva ingredientul.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// ================= UOM =================

app.get("/uom", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, code, name
      FROM kitchen.uom
      ORDER BY code
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare /uom:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca unitățile de măsură.",
      details: error.message,
    });
  }
});

// ================= INGREDIENT CATEGORIES =================

app.get("/ingredient-categories", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name
      FROM kitchen.ingredient_categories
      ORDER BY name
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare /ingredient-categories:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca categoriile de ingrediente.",
      details: error.message,
    });
  }
});

// ================= TAGS =================

app.get("/tags", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, code, name, type
      FROM kitchen.tags
      ORDER BY type, name
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare /tags:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca tagurile.",
      details: error.message,
    });
  }
});

// ================= RECIPES =================

app.get("/recipes", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        r.id,
        r.name,
        r.description,
        r.origin_country,
        r.image_url,

        rv.id AS recipe_version_id,
        rv.prep_time_min,
        rv.cook_time_min,
        rv.servings_base,
        rv.difficulty,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', t.id,
                'code', t.code,
                'name', t.name,
                'type', t.type
              )
              ORDER BY t.name
            )
            FROM kitchen.recipe_version_tags rvt
            JOIN kitchen.tags t
              ON t.id = rvt.tag_id
            WHERE rvt.recipe_version_id = rv.id
          ),
          '[]'::json
        ) AS categories,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
  'ingredient_id', i.id,
  'name', i.name,
  'displayName', i.name,
  'quantity', ri.qty,
  'uom_id', u.id,
  'unit', u.code,
  'image_url', i.image_url,
  'imageUrl', i.image_url,
  'image', i.image_url
)
              ORDER BY ri.sort_order
            )
            FROM kitchen.recipe_ingredients ri
            JOIN kitchen.ingredients i
              ON i.id = ri.ingredient_id
            JOIN kitchen.uom u
              ON u.id = ri.uom_id
            WHERE ri.recipe_version_id = rv.id
          ),
          '[]'::json
        ) AS ingredients,

        COALESCE(
          (
            SELECT json_agg(rs.instruction ORDER BY rs.step_no)
            FROM kitchen.recipe_steps rs
            WHERE rs.recipe_version_id = rv.id
          ),
          '[]'::json
        ) AS steps

      FROM kitchen.recipes r
      JOIN kitchen.recipe_versions rv
        ON rv.recipe_id = r.id
       AND rv.is_current = true
      WHERE COALESCE(r.is_active, true) = true
      ORDER BY r.id DESC
    `);

    const recipes = result.rows.map((row) => {
      const categoryNames = row.categories.map((cat) => cat.name);
      const categoryCodes = row.categories.map((cat) => cat.code);

      let displayDifficulty = "Ușor";

      if (Number(row.difficulty) === 2) {
        displayDifficulty = "Mediu";
      }

      if (Number(row.difficulty) >= 3) {
        displayDifficulty = "Greu";
      }

      const finalImageUrl = row.image_url
        ? `http://localhost:${PORT}/${row.image_url}`
        : null;

      return {
        id: row.id,
        recipeVersionId: row.recipe_version_id,
        name: row.name,
        displayName: row.name,
        description: row.description,
        originCountry: row.origin_country,
        image: finalImageUrl,
        imageUrl: finalImageUrl,
        image_url: finalImageUrl,
        prepTime: row.prep_time_min,
        cookTime: row.cook_time_min,
        timeMinutes:
          Number(row.prep_time_min || 0) + Number(row.cook_time_min || 0),
        servings: row.servings_base,
        difficulty: row.difficulty,
        displayDifficulty,
        categories: categoryNames,
        categoryCodes,
        displayCategories: categoryNames,
        ingredients: row.ingredients,
        steps: row.steps,
      };
    });

    res.json(recipes);
  } catch (error) {
    console.error("Eroare /recipes:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca rețetele.",
      details: error.message,
    });
  }
});

app.post("/recipes", recipeUpload.single("image"), async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      name,
      description,
      originCountry,
      prepTime,
      cookTime,
      servings,
      difficulty,
      categories,
      tagCodes,
      ingredients,
      steps,
    } = req.body;

    const imageUrl = req.file ? `uploads/recipes/${req.file.filename}` : null;

    const parsedCategories = JSON.parse(tagCodes || categories || "[]");
    const parsedIngredients = JSON.parse(ingredients || "[]");
    const parsedSteps = JSON.parse(steps || "[]");

    await client.query("BEGIN");

    const recipeResult = await client.query(
      `
      INSERT INTO kitchen.recipes (
        scope,
        tenant_id,
        name,
        description,
        origin_country,
        image_url,
        is_active
      )
      VALUES ('GLOBAL', NULL, $1, $2, $3, $4, true)
      RETURNING id
      `,
      [name, description || null, originCountry || null, imageUrl]
    );

    const recipeId = recipeResult.rows[0].id;

    const versionResult = await client.query(
      `
      INSERT INTO kitchen.recipe_versions (
        recipe_id,
        version_no,
        servings_base,
        prep_time_min,
        cook_time_min,
        difficulty,
        is_current
      )
      VALUES ($1, 1, $2, $3, $4, $5, true)
      RETURNING id
      `,
      [
        recipeId,
        Number(servings),
        Number(prepTime),
        Number(cookTime),
        Number(difficulty),
      ]
    );

    const recipeVersionId = versionResult.rows[0].id;

    for (const categoryCode of parsedCategories) {
      const tagResult = await client.query(
        `
        SELECT id
        FROM kitchen.tags
        WHERE code = $1
        LIMIT 1
        `,
        [categoryCode]
      );

      if (tagResult.rows.length > 0) {
        await client.query(
          `
          INSERT INTO kitchen.recipe_version_tags (
            recipe_version_id,
            tag_id
          )
          VALUES ($1, $2)
          ON CONFLICT DO NOTHING
          `,
          [recipeVersionId, tagResult.rows[0].id]
        );
      }
    }

    for (let i = 0; i < parsedIngredients.length; i++) {
      const ing = parsedIngredients[i];

      await client.query(
        `
        INSERT INTO kitchen.recipe_ingredients (
          recipe_version_id,
          ingredient_id,
          qty,
          uom_id,
          sort_order
        )
        VALUES ($1, $2, $3, $4, $5)
        `,
        [
          recipeVersionId,
          ing.ingredient_id,
          Number(ing.quantity),
          ing.uom_id,
          i + 1,
        ]
      );
    }

    for (let i = 0; i < parsedSteps.length; i++) {
      await client.query(
        `
        INSERT INTO kitchen.recipe_steps (
          recipe_version_id,
          step_no,
          instruction
        )
        VALUES ($1, $2, $3)
        `,
        [recipeVersionId, i + 1, parsedSteps[i]]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Rețeta a fost salvată cu succes.",
      recipeId,
      recipeVersionId,
      imageUrl,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /recipes:", error);

    res.status(500).json({
      error: "Nu s-a putut salva rețeta.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// ================= FAVORITES =================

app.get("/favorites/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `
      SELECT recipe_id
      FROM kitchen.recipe_favorites
      WHERE user_id = $1
      `,
      [userId]
    );

    const favorites = result.rows.map((row) => row.recipe_id);

    res.json(favorites);
  } catch (error) {
    console.error("Eroare GET /favorites:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca favoritele.",
      details: error.message,
    });
  }
});

app.post("/favorites", async (req, res) => {
  try {
    const { userId, recipeId } = req.body;

    await pool.query(
      `
      INSERT INTO kitchen.recipe_favorites (
        user_id,
        recipe_id
      )
      VALUES ($1, $2)
      ON CONFLICT (user_id, recipe_id)
      DO NOTHING
      `,
      [userId, recipeId]
    );

    res.json({
      message: "Rețeta a fost adăugată la favorite.",
    });
  } catch (error) {
    console.error("Eroare POST /favorites:", error);

    res.status(500).json({
      error: "Nu s-a putut adăuga la favorite.",
      details: error.message,
    });
  }
});

app.delete("/favorites", async (req, res) => {
  try {
    const { userId, recipeId } = req.body;

    await pool.query(
      `
      DELETE FROM kitchen.recipe_favorites
      WHERE user_id = $1
        AND recipe_id = $2
      `,
      [userId, recipeId]
    );

    res.json({
      message: "Rețeta a fost eliminată din favorite.",
    });
  } catch (error) {
    console.error("Eroare DELETE /favorites:", error);

    res.status(500).json({
      error: "Nu s-a putut elimina favorita.",
      details: error.message,
    });
  }
});

// ================= REGISTER MAIN ACCOUNT =================

app.post("/register", async (req, res) => {
  const client = await pool.connect();

  try {
    const { tenantName, fullName, email, password, userType } = req.body;

    if (!tenantName || !fullName || !email || !password || !userType) {
      return res.status(400).json({
        error: "Toate câmpurile sunt obligatorii.",
      });
    }

    const existingUser = await client.query(
      `
      SELECT id
      FROM kitchen.users
      WHERE LOWER(email) = LOWER($1)
      `,
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        error: "Există deja un cont cu acest email.",
      });
    }

    await client.query("BEGIN");

    const tenantType = userType === "horeca" ? "HORECA" : "HOUSEHOLD";
    const invitePrefix = tenantType === "HORECA" ? "HORECA" : "FAMILY";
    const inviteCode = generateInviteCode(invitePrefix);

    const tenantResult = await client.query(
      `
      INSERT INTO kitchen.tenants (
        name,
        type,
        default_currency,
        default_locale,
        timezone,
        invite_code
      )
      VALUES (
        $1,
        $2,
        'RON',
        'ro-RO',
        'Europe/Bucharest',
        $3
      )
      RETURNING id, invite_code
      `,
      [tenantName, tenantType, inviteCode]
    );

    const tenantId = tenantResult.rows[0].id;

    const passwordHash = await bcrypt.hash(password, 10);

    const userResult = await client.query(
      `
      INSERT INTO kitchen.users (
        tenant_id,
        email,
        password_hash,
        full_name,
        is_active
      )
      VALUES ($1, LOWER($2), $3, $4, true)
      RETURNING id
      `,
      [tenantId, email, passwordHash, fullName]
    );

    const userId = userResult.rows[0].id;

    const roleCode =
      tenantType === "HORECA" ? "horeca_admin" : "household_admin";

    const roleResult = await client.query(
      `
      SELECT id
      FROM kitchen.roles
      WHERE code = $1
      LIMIT 1
      `,
      [roleCode]
    );

    if (roleResult.rows.length === 0) {
      throw new Error(`Rolul ${roleCode} nu există.`);
    }

    await client.query(
      `
      INSERT INTO kitchen.user_roles (
        user_id,
        role_id
      )
      VALUES ($1, $2)
      `,
      [userId, roleResult.rows[0].id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Cont creat cu succes.",
      userId,
      tenantId,
      inviteCode: tenantResult.rows[0].invite_code,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /register:", error);

    res.status(500).json({
      error: "Nu s-a putut crea contul.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// ================= JOIN FAMILY =================

app.post("/join-family", async (req, res) => {
  const client = await pool.connect();

  try {
    const { inviteCode, fullName, email, password } = req.body;

    if (!inviteCode || !fullName || !email || !password) {
      return res.status(400).json({
        error: "Toate câmpurile sunt obligatorii.",
      });
    }

    const normalizedInviteCode = inviteCode.trim();
    const normalizedEmail = email.trim().toLowerCase();

    const tenantResult = await client.query(
      `
      SELECT id, name, type
      FROM kitchen.tenants
      WHERE UPPER(invitation_code) = UPPER($1)
        AND type = 'HOUSEHOLD'
      LIMIT 1
      `,
      [normalizedInviteCode]
    );

    if (tenantResult.rows.length === 0) {
      return res.status(404).json({
        error: "Codul de invitație nu este valid.",
      });
    }

    const tenant = tenantResult.rows[0];

    const existingUser = await client.query(
      `
      SELECT id
      FROM kitchen.users
      WHERE LOWER(email) = LOWER($1)
      `,
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        error: "Există deja un cont cu acest email.",
      });
    }

    await client.query("BEGIN");

    const passwordHash = await bcrypt.hash(password, 10);

    const userResult = await client.query(
      `
      INSERT INTO kitchen.users (
        tenant_id,
        email,
        password_hash,
        full_name,
        is_active
      )
      VALUES ($1, $2, $3, $4, true)
      RETURNING id
      `,
      [tenant.id, normalizedEmail, passwordHash, fullName.trim()]
    );

    const userId = userResult.rows[0].id;

    const roleResult = await client.query(
      `
      SELECT id
      FROM kitchen.roles
      WHERE code = 'household_member'
      LIMIT 1
      `
    );

    if (roleResult.rows.length === 0) {
      throw new Error("Rolul household_member nu există.");
    }

    await client.query(
      `
      INSERT INTO kitchen.user_roles (
        user_id,
        role_id
      )
      VALUES ($1, $2)
      `,
      [userId, roleResult.rows[0].id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Ai fost adăugat în familie cu succes.",
      userId,
      tenantId: tenant.id,
      tenantName: tenant.name,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /join-family:", error);

    res.status(500).json({
      error: "Nu s-a putut face înscrierea în familie.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// ================= LOGIN =================

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Emailul și parola sunt obligatorii.",
      });
    }

    const userResult = await pool.query(
      `
      SELECT
        u.id,
        u.tenant_id,
        u.email,
        u.password_hash,
        u.full_name,
        u.is_active,
        t.type AS tenant_type,
        t.name AS tenant_name,
        t.invite_code,
        r.code AS role_code,
        r.name AS role_name
      FROM kitchen.users u
      JOIN kitchen.tenants t
        ON t.id = u.tenant_id
      JOIN kitchen.user_roles ur
        ON ur.user_id = u.id
      JOIN kitchen.roles r
        ON r.id = ur.role_id
      WHERE LOWER(u.email) = LOWER($1)
      LIMIT 1
      `,
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        error: "Email sau parolă incorectă.",
      });
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        error: "Contul este inactiv.",
      });
    }

    const passwordIsValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordIsValid) {
      return res.status(401).json({
        error: "Email sau parolă incorectă.",
      });
    }

    res.json({
      message: "Autentificare reușită.",
      user: {
        id: user.id,
        tenantId: user.tenant_id,
        fullName: user.full_name,
        email: user.email,
        tenantName: user.tenant_name,
        tenantType: user.tenant_type,
        inviteCode: user.invite_code,
        roleCode: user.role_code,
        roleName: user.role_name,
      },
    });
  } catch (error) {
    console.error("Eroare POST /login:", error);

    res.status(500).json({
      error: "Nu s-a putut face autentificarea.",
      details: error.message,
    });
  }
});

// ================= TENANT MEMBERS =================

app.get("/tenant-members/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.full_name,
        u.email,
        u.is_active,
        u.created_at,
        r.code AS role_code,
        r.name AS role_name
      FROM kitchen.users u
      LEFT JOIN kitchen.user_roles ur
        ON ur.user_id = u.id
      LEFT JOIN kitchen.roles r
        ON r.id = ur.role_id
      WHERE u.tenant_id = $1
      ORDER BY u.full_name
      `,
      [tenantId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare GET /tenant-members:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca membrii familiei.",
      details: error.message,
    });
  }
});

app.get("/tenant-invite-code/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const result = await pool.query(
      `
      SELECT invitation_code
      FROM kitchen.tenants
      WHERE id = $1
      LIMIT 1
      `,
      [tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Familia nu a fost găsită.",
      });
    }

    res.json({
      invitationCode: result.rows[0].invitation_code,
    });
  } catch (error) {
    console.error("Eroare GET /tenant-invite-code:", error);

    res.status(500).json({
      error: "Nu s-a putut încărca codul de invitație.",
      details: error.message,
    });
  }
});

// ================= EXPIRED INGREDIENTS ALERTS =================

app.get("/alerts/expired-ingredients/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const result = await pool.query(
      `
      SELECT
        tenant_id,
        batch_id,
        ingredient_id,
        ingredient_name,
        batch_code,
        supplier_name,
        received_date,
        expiry_date,
        quantity,
        uom_id,
        uom_code,
        status,
        days_expired
      FROM kitchen.vw_expired_ingredients
      WHERE tenant_id = $1
      ORDER BY expiry_date ASC, ingredient_name ASC
      `,
      [tenantId]
    );

    res.json({
      count: result.rows.length,
      items: result.rows,
    });
  } catch (error) {
    console.error("Eroare GET /alerts/expired-ingredients:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca ingredientele expirate.",
      details: error.message,
    });
  }
});

// ================= INVENTORY STOCK =================

app.get("/inventory-stock", async (req, res) => {
  try {
    const tenantId = req.query.tenantId;

    if (!tenantId) {
      return res.status(400).json({
        error: "tenantId este obligatoriu.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        v.*,
        i.image_url
      FROM kitchen.vw_inventory_stock v
      JOIN kitchen.ingredients i
        ON i.id = v.ingredient_id
      WHERE v.tenant_id = $1
      ORDER BY v.expiry_date NULLS LAST, v.ingredient_name
      `,
      [tenantId]
    );

    const enrichedRows = result.rows.map((row) => ({
      ...row,
      available_actions: getAvailableActions(row),
      availableActions: getAvailableActions(row),
    }));

    res.json(enrichedRows);
  } catch (err) {
    console.error("Eroare la citirea stocurilor:", err);

    res.status(500).json({
      error: "Eroare la citirea stocurilor.",
      details: err.message,
    });
  }
});

app.post("/inventory-batches", async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      tenantId,
      ingredientId,
      quantity,
      uomId,
      batchCode,
      supplierName,
      purchaseDate,
      receivedDate,
      expiryDate,
      location,
      isOpened,
      unitPrice,
      notes,
    } = req.body;

    if (!tenantId || !ingredientId || !quantity || !uomId) {
      return res.status(400).json({
        error: "tenantId, ingredientId, quantity și uomId sunt obligatorii.",
      });
    }

    await client.query("BEGIN");

    let finalExpiryDate = expiryDate || null;

    if (!finalExpiryDate && purchaseDate) {
      const shelfLifeResult = await client.query(
        `
        SELECT
          COALESCE(
            ti.custom_shelf_life_days,
            i.default_shelf_life_days
          ) AS shelf_life_days
        FROM kitchen.ingredients i
        LEFT JOIN kitchen.tenant_ingredients ti
          ON ti.ingredient_id = i.id
         AND ti.tenant_id = $1
        WHERE i.id = $2
        LIMIT 1
        `,
        [tenantId, ingredientId]
      );

      const shelfLifeDays = shelfLifeResult.rows[0]?.shelf_life_days;

      if (shelfLifeDays !== null && shelfLifeDays !== undefined) {
        const purchase = new Date(purchaseDate);
        purchase.setDate(purchase.getDate() + Number(shelfLifeDays));
        finalExpiryDate = purchase.toISOString().slice(0, 10);
      }
    }

    const batchResult = await client.query(
      `
      INSERT INTO kitchen.inventory_batches (
        tenant_id,
        ingredient_id,
        batch_code,
        supplier_name,
        purchase_date,
        received_date,
        expiry_date,
        quantity,
        uom_id,
        location,
        is_opened,
        opened_at,
        unit_price,
        notes,
        status
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        $9,
        $10,
        $11,
        CASE
          WHEN $11 = true THEN NOW()
          ELSE NULL
        END,
        $12,
        $13,
        'ACTIVE'
      )
      RETURNING id
      `,
      [
        tenantId,
        ingredientId,
        batchCode || null,
        supplierName || null,
        purchaseDate || null,
        receivedDate || purchaseDate || null,
        finalExpiryDate,
        Number(quantity),
        uomId,
        location || null,
        isOpened === true,
        unitPrice ? Number(unitPrice) : null,
        notes || null,
      ]
    );

    const batchId = batchResult.rows[0].id;

    const existingInventory = await client.query(
      `
      SELECT id, quantity
      FROM kitchen.inventory_items
      WHERE tenant_id = $1
        AND ingredient_id = $2
        AND uom_id = $3
      LIMIT 1
      `,
      [tenantId, ingredientId, uomId]
    );

    if (existingInventory.rows.length > 0) {
      await client.query(
        `
        UPDATE kitchen.inventory_items
        SET
          quantity = quantity + $2,
          updated_at = NOW()
        WHERE id = $1
        `,
        [existingInventory.rows[0].id, Number(quantity)]
      );
    } else {
      await client.query(
        `
        INSERT INTO kitchen.inventory_items (
          tenant_id,
          ingredient_id,
          quantity,
          uom_id,
          created_at,
          updated_at
        )
        VALUES ($1, $2, $3, $4, NOW(), NOW())
        `,
        [tenantId, ingredientId, Number(quantity), uomId]
      );
    }

    await client.query(
      `
      INSERT INTO kitchen.stock_transactions (
        tenant_id,
        ingredient_id,
        quantity,
        uom_id,
        tx_type,
        reference,
        created_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        'PURCHASE',
        $5,
        NOW()
      )
      `,
      [
        tenantId,
        ingredientId,
        Number(quantity),
        uomId,
        batchCode || "Manual stock entry",
      ]
    );

    await client.query(
      `
      INSERT INTO kitchen.batch_transactions (
        batch_id,
        tx_type,
        quantity,
        uom_id,
        reference,
        created_at
      )
      VALUES (
        $1,
        'IN',
        $2,
        $3,
        $4,
        NOW()
      )
      `,
      [batchId, Number(quantity), uomId, batchCode || "Manual stock entry"]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Produsul a fost adăugat în stoc.",
      batchId,
      expiryDate: finalExpiryDate,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /inventory-batches:", error);

    res.status(500).json({
      error: "Nu s-a putut adăuga produsul în stoc.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// ================= WASTE =================

app.post("/inventory-batches/:batchId/waste", async (req, res) => {
  const { batchId } = req.params;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const batchResult = await client.query(
      `
      SELECT
        b.*,
        ti.last_price,
        ti.currency
      FROM kitchen.inventory_batches b
      LEFT JOIN kitchen.tenant_ingredients ti
        ON ti.tenant_id = b.tenant_id
       AND ti.ingredient_id = b.ingredient_id
      WHERE b.id = $1
      `,
      [batchId]
    );

    if (batchResult.rows.length === 0) {
      throw new Error("Batch inexistent.");
    }

    const batch = batchResult.rows[0];
    const unitPrice = batch.unit_price || batch.last_price || 0;
    const totalLoss = Number(batch.quantity || 0) * Number(unitPrice || 0);

    await client.query(
      `
      INSERT INTO kitchen.inventory_waste (
        tenant_id,
        ingredient_id,
        batch_id,
        quantity,
        uom_id,
        unit_price,
        total_loss_value,
        waste_reason,
        waste_date
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,CURRENT_DATE
      )
      `,
      [
        batch.tenant_id,
        batch.ingredient_id,
        batch.id,
        batch.quantity,
        batch.uom_id,
        unitPrice,
        totalLoss,
        "EXPIRED",
      ]
    );

    await client.query(
      `
      INSERT INTO kitchen.stock_transactions (
        id,
        tenant_id,
        ingredient_id,
        quantity,
        uom_id,
        tx_type,
        reference,
        created_at
      )
      VALUES (
        gen_random_uuid(),
        $1,$2,$3,$4,'WASTE',$5,NOW()
      )
      `,
      [
        batch.tenant_id,
        batch.ingredient_id,
        batch.quantity,
        batch.uom_id,
        `Waste batch ${batch.batch_code || batch.id}`,
      ]
    );

    await client.query(
      `
      INSERT INTO kitchen.batch_transactions (
        id,
        batch_id,
        tx_type,
        quantity,
        uom_id,
        reference,
        created_at
      )
      VALUES (
        gen_random_uuid(),
        $1,
        'WASTE',
        $2,
        $3,
        $4,
        NOW()
      )
      `,
      [
        batch.id,
        batch.quantity,
        batch.uom_id,
        `Waste batch ${batch.batch_code || batch.id}`,
      ]
    );

    await client.query(
      `
      UPDATE kitchen.inventory_items
      SET quantity = GREATEST(quantity - $1, 0),
          updated_at = NOW()
      WHERE tenant_id = $2
        AND ingredient_id = $3
        AND uom_id = $4
      `,
      [batch.quantity, batch.tenant_id, batch.ingredient_id, batch.uom_id]
    );

    await client.query(
      `
    UPDATE kitchen.inventory_batches
SET
  quantity = GREATEST($1::numeric, 0::numeric),
  status = CASE
    WHEN GREATEST($1::numeric, 0::numeric) <= 0 THEN 'CONSUMED'
    ELSE status
  END,
  updated_at = NOW()
WHERE id = $2
      `,
      [batch.id]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Batch mutat la pierderi.",
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message,
    });
  } finally {
    client.release();
  }
});

// ================= INVENTORY ADJUSTMENT =================

app.post("/inventory-adjustment", async (req, res) => {
  const client = await pool.connect();

  try {
    const { tenantId, ingredientId, uomId, realQuantity, reason, notes } =
      req.body;

    if (!tenantId || !ingredientId || !uomId || realQuantity === undefined) {
      return res.status(400).json({
        error: "tenantId, ingredientId, uomId și realQuantity sunt obligatorii.",
      });
    }

    const targetQuantity = Number(realQuantity);

    if (Number.isNaN(targetQuantity) || targetQuantity < 0) {
      return res.status(400).json({
        error: "Cantitatea reală trebuie să fie un număr pozitiv sau 0.",
      });
    }

    await client.query("BEGIN");

    const currentResult = await client.query(
      `
      SELECT COALESCE(SUM(quantity), 0) AS current_quantity
      FROM kitchen.inventory_batches
      WHERE tenant_id = $1
        AND ingredient_id = $2
        AND uom_id = $3
        AND status = 'ACTIVE'
      `,
      [tenantId, ingredientId, uomId]
    );

    const currentQuantity = Number(currentResult.rows[0].current_quantity || 0);
    const delta = targetQuantity - currentQuantity;

    if (delta === 0) {
      await client.query("ROLLBACK");

      return res.json({
        success: true,
        message: "Stocul real este identic cu stocul din aplicație.",
        currentQuantity,
        targetQuantity,
        delta,
      });
    }

    const reference = `Stock adjustment - ${reason || "Inventar fizic"}`;

    if (delta < 0) {
      let quantityToRemove = Math.abs(delta);

      const batchesResult = await client.query(
        `
        SELECT *
        FROM kitchen.inventory_batches
        WHERE tenant_id = $1
          AND ingredient_id = $2
          AND uom_id = $3
          AND status = 'ACTIVE'
          AND quantity > 0
        ORDER BY
          is_opened DESC,
          expiry_date ASC NULLS LAST,
          purchase_date ASC NULLS LAST,
          received_date ASC NULLS LAST,
          created_at ASC
        `,
        [tenantId, ingredientId, uomId]
      );

      for (const batch of batchesResult.rows) {
        if (quantityToRemove <= 0) break;

        const batchQuantity = Number(batch.quantity || 0);
        const removedFromBatch = Math.min(batchQuantity, quantityToRemove);
        const newBatchQuantity = batchQuantity - removedFromBatch;

        await client.query(
          `
          UPDATE kitchen.inventory_batches
          SET
            quantity = $1,
            status = CASE
              WHEN $1 <= 0 THEN 'ADJUSTED_OUT'
              ELSE status
            END,
            updated_at = NOW()
          WHERE id = $2
          `,
          [newBatchQuantity, batch.id]
        );

        await client.query(
          `
          INSERT INTO kitchen.batch_transactions (
            id,
            batch_id,
            tx_type,
            quantity,
            uom_id,
            reference,
            created_at
          )
          VALUES (
            gen_random_uuid(),
            $1,
            'ADJUSTMENT',
            $2,
            $3,
            $4,
            NOW()
          )
          `,
          [batch.id, -removedFromBatch, batch.uom_id, reference]
        );

        quantityToRemove -= removedFromBatch;
      }
    }

    if (delta > 0) {
      let finalExpiryDate = null;

      const shelfLifeResult = await client.query(
        `
        SELECT
          COALESCE(
            ti.custom_shelf_life_days,
            i.default_shelf_life_days
          ) AS shelf_life_days
        FROM kitchen.ingredients i
        LEFT JOIN kitchen.tenant_ingredients ti
          ON ti.ingredient_id = i.id
         AND ti.tenant_id = $1
        WHERE i.id = $2
        LIMIT 1
        `,
        [tenantId, ingredientId]
      );

      const shelfLifeDays = shelfLifeResult.rows[0]?.shelf_life_days;

      if (shelfLifeDays !== null && shelfLifeDays !== undefined) {
        const today = new Date();
        today.setDate(today.getDate() + Number(shelfLifeDays));
        finalExpiryDate = today.toISOString().slice(0, 10);
      }

      const latestBatchResult = await client.query(
        `
       SELECT location, supplier_name
FROM kitchen.inventory_batches
WHERE tenant_id = $1
  AND ingredient_id = $2
  AND uom_id = $3
  AND status = 'ACTIVE'
  AND location IS NOT NULL
ORDER BY created_at DESC
LIMIT 1
        `,
        [tenantId, ingredientId, uomId]
      );

      const inheritedLocation = latestBatchResult.rows[0]?.location || null;
      const inheritedSupplier =
        latestBatchResult.rows[0]?.supplier_name || "Ajustare inventar";

      const batchCode = `ADJ-${Date.now()}`;

      const insertedBatch = await client.query(
        `
        INSERT INTO kitchen.inventory_batches (
          tenant_id,
          ingredient_id,
          batch_code,
          supplier_name,
          purchase_date,
          received_date,
          expiry_date,
          quantity,
          uom_id,
          location,
          is_opened,
          opened_at,
          unit_price,
          notes,
          status
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          CURRENT_DATE,
          CURRENT_DATE,
          $5,
          $6,
          $7,
          $8,
          false,
          NULL,
          NULL,
          $9,
          'ACTIVE'
        )
        RETURNING id
        `,
        [
          tenantId,
          ingredientId,
          batchCode,
          inheritedSupplier,
          finalExpiryDate,
          delta,
          uomId,
          inheritedLocation,
          notes || "Batch creat automat din ajustare pozitivă de stoc.",
        ]
      );

      const newBatchId = insertedBatch.rows[0].id;

      await client.query(
        `
        INSERT INTO kitchen.batch_transactions (
          id,
          batch_id,
          tx_type,
          quantity,
          uom_id,
          reference,
          created_at
        )
        VALUES (
          gen_random_uuid(),
          $1,
          'ADJUSTMENT',
          $2,
          $3,
          $4,
          NOW()
        )
        `,
        [newBatchId, delta, uomId, reference]
      );
    }

    const existingInventory = await client.query(
      `
      SELECT id
      FROM kitchen.inventory_items
      WHERE tenant_id = $1
        AND ingredient_id = $2
        AND uom_id = $3
      LIMIT 1
      `,
      [tenantId, ingredientId, uomId]
    );

    if (existingInventory.rows.length > 0) {
      await client.query(
        `
        UPDATE kitchen.inventory_items
        SET quantity = $2,
            updated_at = NOW()
        WHERE id = $1
        `,
        [existingInventory.rows[0].id, targetQuantity]
      );
    } else {
      await client.query(
        `
        INSERT INTO kitchen.inventory_items (
          tenant_id,
          ingredient_id,
          quantity,
          uom_id,
          created_at,
          updated_at
        )
        VALUES ($1, $2, $3, $4, NOW(), NOW())
        `,
        [tenantId, ingredientId, targetQuantity, uomId]
      );
    }

    await client.query(
      `
      INSERT INTO kitchen.stock_transactions (
        id,
        tenant_id,
        ingredient_id,
        quantity,
        uom_id,
        tx_type,
        reference,
        created_at
      )
      VALUES (
        gen_random_uuid(),
        $1,
        $2,
        $3,
        $4,
        'ADJUSTMENT',
        $5,
        NOW()
      )
      `,
      [tenantId, ingredientId, delta, uomId, reference]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Stocul a fost ajustat cu succes.",
      currentQuantity,
      targetQuantity,
      delta,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /inventory-adjustment:", error);

    res.status(500).json({
      success: false,
      error: "Nu s-a putut ajusta stocul.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

app.get("/dashboard-summary", async (req, res) => {
  try {
    const { tenantId } = req.query;

    if (!tenantId) {
      return res.status(400).json({
        error: "tenantId este obligatoriu.",
      });
    }

    const inventoryResult = await pool.query(
      `
      SELECT *
      FROM kitchen.vw_inventory_stock
      WHERE tenant_id = $1
      `,
      [tenantId]
    );

    const inventory = inventoryResult.rows;

    const expiringSoonCount = inventory.filter(
      (item) => item.expiry_status === "Expiră curând"
    ).length;

    const expiredCount = inventory.filter(
      (item) => item.expiry_status === "Expirat"
    ).length;

    const lowStockCount = inventory.filter(
      (item) => Number(item.quantity || 0) > 0 &&
                Number(item.quantity || 0) <= 1
    ).length;

    const zeroStockCount = inventory.filter(
      (item) => Number(item.quantity || 0) <= 0
    ).length;

    const recipesResult = await pool.query(`
      SELECT *
      FROM kitchen.vw_recipe_ingredients_flat
    `);

    const recipes = recipesResult.rows;

    const groupedRecipes = {};

    recipes.forEach((row) => {
      if (!groupedRecipes[row.recipe_id]) {
        groupedRecipes[row.recipe_id] = [];
      }

      groupedRecipes[row.recipe_id].push(row);
    });

    function normalizeUnit(unit = "") {
      const value = String(unit).toLowerCase();

      if (value === "kg") return "kg";
      if (value === "g") return "g";
      if (value === "l") return "l";
      if (value === "ml") return "ml";

      return value;
    }

    function convertToBase(quantity, unit) {
      const q = Number(quantity || 0);
      const u = normalizeUnit(unit);

      if (u === "kg") return q * 1000;
      if (u === "l") return q * 1000;

      return q;
    }

    const stockMap = {};

    inventory.forEach((item) => {
      const key = item.ingredient_name.toLowerCase();

      stockMap[key] = {
        quantity: convertToBase(item.quantity, item.uom_code),
        unit: item.uom_code,
      };
    });

    let possibleRecipesCount = 0;

    Object.values(groupedRecipes).forEach((ingredients) => {
      const allAvailable = ingredients.every((ingredient) => {
        const key = ingredient.ingredient_name.toLowerCase();

        const stock = stockMap[key];

        if (!stock) return false;

        const needed = convertToBase(
          ingredient.qty,
          ingredient.uom_code
        );

        return stock.quantity >= needed;
      });

      if (allAvailable) {
        possibleRecipesCount++;
      }
    });

    res.json({
      possibleRecipesCount,
      expiringSoonCount,
      expiredCount,
      lowStockCount,
      zeroStockCount,
      shoppingListCount: 0,
      estimatedCost: 0,
    });
  } catch (error) {
    console.error("Eroare dashboard-summary:", error);

    res.status(500).json({
      error: "Eroare server dashboard-summary.",
    });
  }
});

app.post("/meal-plans", async (req, res) => {
  const client = await pool.connect();

  try {
    const { tenantId, planName, startDate, endDate, meals } = req.body;

    if (!tenantId) {
      return res.status(400).json({ error: "tenantId lipsă." });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({ error: "startDate sau endDate lipsă." });
    }

    if (!Array.isArray(meals)) {
  return res.status(400).json({ error: "Format invalid pentru mese." });
}

    await client.query("BEGIN");

    const planResult = await client.query(
      `
      INSERT INTO kitchen.meal_plans (
        id,
        tenant_id,
        plan_name,
        start_date,
        end_date,
        iso_year,
        iso_week,
        created_at,
        updated_at
      )
      VALUES (
        gen_random_uuid(),
        $1,
        $2,
        $3,
        $4,
        EXTRACT(ISOYEAR FROM $3::date),
        EXTRACT(WEEK FROM $3::date),
        NOW(),
        NOW()
      )
     ON CONFLICT (tenant_id, iso_year, iso_week)
DO UPDATE SET
    plan_name = EXCLUDED.plan_name,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = NOW()
RETURNING id
      `,
      [tenantId, planName || "Plan săptămânal", startDate, endDate]
    );

    const mealPlanId = planResult.rows[0].id;

    await client.query(
      `
      DELETE FROM kitchen.meal_plan_recipes
      WHERE meal_plan_day_id IN (
        SELECT id
        FROM kitchen.meal_plan_days
        WHERE meal_plan_id = $1
      )
      `,
      [mealPlanId]
    );

    await client.query(
      `
      DELETE FROM kitchen.meal_plan_days
      WHERE meal_plan_id = $1
      `,
      [mealPlanId]
    );

    for (const meal of meals) {
      const mealDayResult = await client.query(
        `
        INSERT INTO kitchen.meal_plan_days (
          id,
          meal_plan_id,
          plan_date,
          meal_type,
          created_at
        )
        VALUES (
          gen_random_uuid(),
          $1,
          $2,
          $3,
          NOW()
        )
        RETURNING id
        `,
        [mealPlanId, meal.date, meal.mealType]
      );

      const mealPlanDayId = mealDayResult.rows[0].id;

      await client.query(
        `
        INSERT INTO kitchen.meal_plan_recipes (
          id,
          meal_plan_day_id,
          recipe_version_id,
          servings_needed,
          created_at
        )
        VALUES (
          gen_random_uuid(),
          $1,
          $2,
          $3,
          NOW()
        )
        `,
        [mealPlanDayId, meal.recipeVersionId, meal.servingsNeeded || 1]
      );
    }

    await client.query("COMMIT");

    res.json({
      success: true,
      mealPlanId,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare salvare meal plan:", error);

    res.status(500).json({
      error: "Eroare salvare meal plan.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

app.get("/meal-plans/latest/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const latestPlanResult = await pool.query(
      `
      SELECT id
      FROM kitchen.meal_plans
      WHERE tenant_id = $1
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [tenantId]
    );

    if (latestPlanResult.rows.length === 0) {
      return res.json({ meals: [] });
    }

    const mealPlanId = latestPlanResult.rows[0].id;

    const mealsResult = await pool.query(
      `
      SELECT
        mpd.plan_date::text AS plan_date,
        mpd.meal_type,
        mpr.servings_needed,
        rv.id AS recipe_version_id,
        r.id AS recipe_id,
        r.name AS title,
        rv.prep_time_min AS prep_time_minutes,
        rv.cook_time_min AS cook_time_minutes,
        COALESCE(rv.prep_time_min, 0) + COALESCE(rv.cook_time_min, 0) AS total_time_minutes,
        rv.difficulty
      FROM kitchen.meal_plan_days mpd
      JOIN kitchen.meal_plan_recipes mpr
        ON mpr.meal_plan_day_id = mpd.id
      JOIN kitchen.recipe_versions rv
        ON rv.id = mpr.recipe_version_id
      JOIN kitchen.recipes r
        ON r.id = rv.recipe_id
      WHERE mpd.meal_plan_id = $1
      ORDER BY mpd.plan_date, mpd.meal_type
      `,
      [mealPlanId]
    );

    res.json({
      mealPlanId,
      meals: mealsResult.rows,
    });
  } catch (error) {
    console.error("Eroare încărcare meal plan:", error);

    res.status(500).json({
      error: "Eroare încărcare meal plan.",
      details: error.message,
    });
  }
});

app.get("/meal-plans/window/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { startDate, endDate } = req.query;

    if (!tenantId || !startDate || !endDate) {
      return res.status(400).json({
        error: "tenantId, startDate sau endDate lipsă.",
      });
    }

    const mealsResult = await pool.query(
      `
      SELECT
        mp.id AS meal_plan_id,
        mpd.plan_date::text AS plan_date,
        mpd.meal_type,
        mpr.servings_needed,
        rv.id AS recipe_version_id,
        r.id AS recipe_id,
        r.name AS title,
        r.image_url,
        rv.prep_time_min AS prep_time_minutes,
        rv.cook_time_min AS cook_time_minutes,
        COALESCE(rv.prep_time_min, 0) + COALESCE(rv.cook_time_min, 0) AS total_time_minutes,
        rv.difficulty
      FROM kitchen.meal_plans mp
      JOIN kitchen.meal_plan_days mpd
        ON mpd.meal_plan_id = mp.id
      JOIN kitchen.meal_plan_recipes mpr
        ON mpr.meal_plan_day_id = mpd.id
      JOIN kitchen.recipe_versions rv
        ON rv.id = mpr.recipe_version_id
      JOIN kitchen.recipes r
        ON r.id = rv.recipe_id
      WHERE mp.tenant_id = $1
        AND mpd.plan_date BETWEEN $2::date AND $3::date
      ORDER BY mpd.plan_date, mpd.meal_type
      `,
      [tenantId, startDate, endDate]
    );

    res.json({
      meals: mealsResult.rows,
    });
  } catch (error) {
    console.error("Eroare încărcare meal plan window:", error);

    res.status(500).json({
      error: "Eroare încărcare meal plan window.",
      details: error.message,
    });
  }
});

app.get("/shopping-list/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    if (!tenantId) {
      return res.status(400).json({
        error: "tenantId lipsă.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        meal_plan_id,
        plan_name,
        start_date::text AS start_date,
        end_date::text AS end_date,
        tenant_id,
        tenant_name,
        ingredient_id,
        ingredient_name,
        required_uom_code,
        COALESCE(required_qty, 0) AS required_qty,
        COALESCE(current_stock, 0) AS current_stock,
        COALESCE(missing_qty, 0) AS missing_qty,
        COALESCE(order_multiple, 1) AS order_multiple,
        COALESCE(purchase_qty_rounded, 0) AS purchase_qty_rounded,
        COALESCE(unit_price, 0) AS unit_price,
        currency,
        COALESCE(estimated_line_cost_missing_only, 0) AS estimated_line_cost_missing_only,
        COALESCE(estimated_line_cost_rounded, 0) AS estimated_line_cost_rounded
      FROM kitchen.vw_meal_plan_shopping_list
      WHERE tenant_id = $1
      ORDER BY ingredient_name
      `,
      [tenantId]
    );

    res.json({
      items: result.rows,
    });
  } catch (error) {
    console.error("Eroare shopping list:", error);

    res.status(500).json({
      error: "Eroare la încărcarea listei de cumpărături.",
      details: error.message,
    });
  }
});

// ================= EVENTS =================

// GET EVENTS BY TENANT
app.get("/events/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const result = await pool.query(
      `
     SELECT
  e.id,
  e.tenant_id,
  e.name,
  e.event_date,
  e.location,
  e.notes,
  e.status,
  e.created_at,
  e.event_code,
  e.priority,
  e.confirmed_at,
  e.prep_start_date,
  e.completed_at,
  COALESCE(e.guest_count,0) AS guest_count
FROM kitchen.events e
WHERE e.tenant_id = $1
ORDER BY e.event_date ASC, e.created_at DESC
      `,
      [tenantId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare GET /events:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca evenimentele.",
      details: error.message,
    });
  }
});

// CREATE EVENT
app.post("/events", async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      tenantId,
      name,
      eventDate,
      location,
      notes,
      prepStartDate,
      guestCount,
    } = req.body;

    if (!tenantId || !name || !eventDate) {
      return res.status(400).json({
        error: "tenantId, name și eventDate sunt obligatorii.",
      });
    }

    await client.query("BEGIN");

    const eventCode =
      "EV-" +
      new Date().getFullYear() +
      "-" +
      Math.floor(Math.random() * 100000);

    const eventResult = await client.query(
      `
     INSERT INTO kitchen.events (
  id,
  tenant_id,
  name,
  event_date,
  location,
  notes,
  status,
  created_at,
  event_code,
  priority,
  prep_start_date,
  guest_count
)
     VALUES (
  gen_random_uuid(),
  $1,
  $2,
  $3,
  $4,
  $5,
  'PLANNED',
  NOW(),
  $6,
  1,
  $7,
  $8
)
      RETURNING *
      `,
     [
  tenantId,
  name,
  eventDate,
  location || null,
  notes || null,
  eventCode,
  prepStartDate || null,
  Number(guestCount || 0),
]
    );

    const event = eventResult.rows[0];    

    await client.query("COMMIT");

    res.status(201).json(event);
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /events:", error);

    res.status(500).json({
      error: "Nu s-a putut salva evenimentul.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

// DELETE EVENT
app.delete("/events/:eventId", async (req, res) => {
  try {
    const { eventId } = req.params;

    await pool.query(
      `
      DELETE FROM kitchen.events
      WHERE id = $1
      `,
      [eventId]
    );

    res.json({
      success: true,
      message: "Eveniment șters.",
    });
  } catch (error) {
    console.error("Eroare DELETE /events:", error);

    res.status(500).json({
      error: "Nu s-a putut șterge evenimentul.",
      details: error.message,
    });
  }
});

app.get("/event-groups/:eventId", async (req, res) => {
  try {
    const { eventId } = req.params;

    const result = await pool.query(
      `
      SELECT
        id,
        event_id,
        group_name,
        headcount,
        portion_factor,
        age_category,
        is_vegetarian,
        is_vegan,
        no_pork,
        no_gluten,
        no_lactose,
        allergies,
        dietary_notes
      FROM kitchen.event_groups
      WHERE event_id = $1
      ORDER BY group_name
      `,
      [eventId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare GET /event-groups:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca grupurile.",
      details: error.message,
    });
  }
});
app.post("/event-groups", async (req, res) => {
  try {
  const {
  eventId,
  groupName,
  headcount,
  portionFactor,
  ageCategory,
  isVegetarian,
  isVegan,
  noPork,
  noGluten,
  noLactose,
  allergies,
  dietaryNotes,
} = req.body;

    const result = await pool.query(
      `
      INSERT INTO kitchen.event_groups (
  id,
  event_id,
  group_name,
  headcount,
  portion_factor,
  age_category,
  is_vegetarian,
  is_vegan,
  no_pork,
  no_gluten,
  no_lactose,
  allergies,
  dietary_notes
)
VALUES (
  gen_random_uuid(),
  $1,
  $2,
  $3,
  $4,
  $5,
  $6,
  $7,
  $8,
  $9,
  $10,
  $11,
  $12
)
RETURNING *
      `,
       [
    eventId,
    groupName,
    headcount,
    portionFactor || 1,
    ageCategory || "ADULT",
    isVegetarian || false,
    isVegan || false,
    noPork || false,
    noGluten || false,
    noLactose || false,
    allergies || null,
    dietaryNotes || null,
  ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Eroare POST /event-groups:", error);

    res.status(500).json({
      error: "Nu s-a putut salva grupul.",
      details: error.message,
    });
  }
});

app.delete("/event-groups/:groupId", async (req, res) => {
  try {
    const { groupId } = req.params;

    await pool.query(
      `
      DELETE FROM kitchen.event_groups
      WHERE id = $1
      `,
      [groupId]
    );

    res.json({
      success: true,
      message: "Grup șters.",
    });
  } catch (error) {
    console.error("Eroare DELETE /event-groups:", error);

    res.status(500).json({
      error: "Nu s-a putut șterge grupul.",
      details: error.message,
    });
  }
});

app.get("/event-menu/:eventId", async (req, res) => {
  try {
    const { eventId } = req.params;

    const result = await pool.query(
      `
      SELECT
        emi.id,
        emi.event_group_id,
        emi.recipe_version_id,
        emi.servings_needed,
        emi.notes,

        eg.group_name,
        eg.headcount,

        r.id AS recipe_id,
        r.name AS recipe_name,
        r.image_url

      FROM kitchen.event_menu_items emi
      JOIN kitchen.event_groups eg
        ON eg.id = emi.event_group_id
      JOIN kitchen.recipe_versions rv
        ON rv.id = emi.recipe_version_id
      JOIN kitchen.recipes r
        ON r.id = rv.recipe_id

      WHERE eg.event_id = $1

      ORDER BY
        eg.group_name,
        r.name
      `,
      [eventId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Eroare GET /event-menu:", error);

    res.status(500).json({
      error: "Nu s-a putut încărca meniul.",
      details: error.message,
    });
  }
});

app.post("/event-menu", async (req, res) => {
  try {
    const {
      eventGroupId,
      recipeVersionId,
      servingsNeeded,
      notes,
    } = req.body;

    const result = await pool.query(
      `
      INSERT INTO kitchen.event_menu_items (
        id,
        event_group_id,
        recipe_version_id,
        servings_needed,
        notes
      )
      VALUES (
        gen_random_uuid(),
        $1,
        $2,
        $3,
        $4
      )
      RETURNING *
      `,
      [
        eventGroupId,
        recipeVersionId,
        servingsNeeded,
        notes || null,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Eroare POST /event-menu:", error);

    res.status(500).json({
      error: "Nu s-a putut salva rețeta în meniu.",
      details: error.message,
    });
  }
});

app.delete("/event-menu/:itemId", async (req, res) => {
  try {
    const { itemId } = req.params;

    await pool.query(
      `
      DELETE FROM kitchen.event_menu_items
      WHERE id = $1
      `,
      [itemId]
    );

    res.json({
      success: true,
      message: "Rețetă eliminată din meniu.",
    });
  } catch (error) {
    console.error("Eroare DELETE /event-menu:", error);

    res.status(500).json({
      error: "Nu s-a putut elimina rețeta.",
      details: error.message,
    });
  }
});

// ================= TODAY MENU =================

app.get("/today-menu/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const today = new Date().toISOString().slice(0, 10);

    const result = await pool.query(
      `
      SELECT
        mpd.meal_type,
        r.name AS recipe_name
      FROM kitchen.meal_plan_days mpd
      JOIN kitchen.meal_plan_recipes mpr
        ON mpr.meal_plan_day_id = mpd.id
      JOIN kitchen.recipe_versions rv
        ON rv.id = mpr.recipe_version_id
      JOIN kitchen.recipes r
        ON r.id = rv.recipe_id
      JOIN kitchen.meal_plans mp
        ON mp.id = mpd.meal_plan_id
      WHERE mp.tenant_id = $1
        AND mpd.plan_date = $2::date
      `,
      [tenantId, today]
    );

    const response = {
      breakfast: null,
      lunch: null,
      dinner: null,
    };

    result.rows.forEach((row) => {
      const type = String(row.meal_type).toUpperCase();

      if (type === "BREAKFAST") {
        response.breakfast = row.recipe_name;
      }

      if (type === "LUNCH") {
        response.lunch = row.recipe_name;
      }

      if (type === "DINNER") {
        response.dinner = row.recipe_name;
      }
    });

    res.json(response);
  } catch (error) {
    console.error("Eroare today-menu:", error);

    res.status(500).json({
      error: "Eroare încărcare meniu zi.",
      details: error.message,
    });
  }
});

// ================= COOKED MEALS =================

app.post("/cooked-meals", async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      tenantId,
      userId,
      recipeId,
      recipeVersionId,
      mealType,
      cookedDate,
    } = req.body;

    if (!tenantId || !recipeId || !mealType) {
      return res.status(400).json({
        error: "tenantId, recipeId și mealType sunt obligatorii.",
      });
    }

    await client.query("BEGIN");

    const targetDate = cookedDate || null;

    const existingCooked = await client.query(
      `
      SELECT id
      FROM kitchen.cooked_meals
      WHERE tenant_id = $1
        AND recipe_id = $2
        AND meal_type = $3
        AND cooked_date = COALESCE($4::date, CURRENT_DATE)
      LIMIT 1
      `,
      [tenantId, recipeId, mealType, targetDate]
    );

    if (existingCooked.rows.length > 0) {
      await client.query("COMMIT");

      return res.json({
        success: true,
        alreadyCooked: true,
        message: "Rețeta era deja marcată ca gătită. Stocul nu a fost scăzut din nou.",
      });
    }

    let finalRecipeVersionId = recipeVersionId || null;

    if (!finalRecipeVersionId) {
      const versionResult = await client.query(
        `
        SELECT id
        FROM kitchen.recipe_versions
        WHERE recipe_id = $1
          AND is_current = true
        LIMIT 1
        `,
        [recipeId]
      );

      if (versionResult.rows.length === 0) {
        throw new Error("Nu s-a găsit versiunea curentă a rețetei.");
      }

      finalRecipeVersionId = versionResult.rows[0].id;
    }

    const ingredientsResult = await client.query(
      `
      SELECT
        ri.ingredient_id,
        ri.qty AS required_qty,
        ri.uom_id AS required_uom_id,
        u.code AS required_uom_code,
        i.name AS ingredient_name
      FROM kitchen.recipe_ingredients ri
      JOIN kitchen.ingredients i
        ON i.id = ri.ingredient_id
      JOIN kitchen.uom u
        ON u.id = ri.uom_id
      WHERE ri.recipe_version_id = $1
      ORDER BY ri.sort_order
      `,
      [finalRecipeVersionId]
    );

    const recipeIngredients = ingredientsResult.rows;

    if (recipeIngredients.length === 0) {
      throw new Error("Rețeta nu are ingrediente definite.");
    }

    function normalizeUom(code = "") {
      const value = String(code).trim().toLowerCase();

      if (value === "kilogram" || value === "kilograms") return "kg";
      if (value === "gram" || value === "grams") return "g";
      if (value === "liter" || value === "litru" || value === "l") return "l";
      if (value === "milliliter" || value === "mililitru") return "ml";
      if (value === "buc" || value === "piece" || value === "pieces") return "buc";

      return value;
    }

    function toBaseQuantity(quantity, uomCode) {
      const qty = Number(quantity || 0);
      const uom = normalizeUom(uomCode);

      if (uom === "kg") return qty * 1000;
      if (uom === "g") return qty;

      if (uom === "l") return qty * 1000;
      if (uom === "ml") return qty;

      return qty;
    }

    function fromBaseQuantity(baseQuantity, uomCode) {
      const qty = Number(baseQuantity || 0);
      const uom = normalizeUom(uomCode);

      if (uom === "kg") return qty / 1000;
      if (uom === "g") return qty;

      if (uom === "l") return qty / 1000;
      if (uom === "ml") return qty;

      return qty;
    }

    function areCompatibleUoms(a, b) {
      const uomA = normalizeUom(a);
      const uomB = normalizeUom(b);

      if (uomA === uomB) return true;

      const weight = ["g", "kg"];
      const volume = ["ml", "l"];

      if (weight.includes(uomA) && weight.includes(uomB)) return true;
      if (volume.includes(uomA) && volume.includes(uomB)) return true;

      return false;
    }

    for (const ingredient of recipeIngredients) {
      const batchesResult = await client.query(
        `
        SELECT
          b.id,
          b.tenant_id,
          b.ingredient_id,
          b.quantity,
          b.uom_id,
          u.code AS uom_code,
          b.batch_code,
          b.expiry_date,
          b.purchase_date,
          b.received_date,
          b.created_at,
          b.is_opened
        FROM kitchen.inventory_batches b
        JOIN kitchen.uom u
          ON u.id = b.uom_id
        WHERE b.tenant_id = $1
          AND b.ingredient_id = $2
          AND b.status = 'ACTIVE'
          AND b.quantity > 0
          AND (
            b.expiry_date IS NULL
            OR b.expiry_date >= COALESCE($3::date, CURRENT_DATE)
          )
        ORDER BY
          b.is_opened DESC,
          b.expiry_date ASC NULLS LAST,
          b.purchase_date ASC NULLS LAST,
          b.received_date ASC NULLS LAST,
          b.created_at ASC
        FOR UPDATE
        `,
        [tenantId, ingredient.ingredient_id, targetDate]
      );

      const compatibleBatches = batchesResult.rows.filter((batch) =>
        areCompatibleUoms(batch.uom_code, ingredient.required_uom_code)
      );

      const requiredBaseQty = toBaseQuantity(
        ingredient.required_qty,
        ingredient.required_uom_code
      );

      const availableBaseQty = compatibleBatches.reduce((total, batch) => {
        return total + toBaseQuantity(batch.quantity, batch.uom_code);
      }, 0);

      if (availableBaseQty < requiredBaseQty) {
        throw new Error(
          `Stoc insuficient pentru ingredientul "${ingredient.ingredient_name}". Necesar: ${ingredient.required_qty} ${ingredient.required_uom_code}.`
        );
      }
    }

    for (const ingredient of recipeIngredients) {
      let remainingBaseQty = toBaseQuantity(
        ingredient.required_qty,
        ingredient.required_uom_code
      );

      const batchesResult = await client.query(
        `
        SELECT
          b.id,
          b.tenant_id,
          b.ingredient_id,
          b.quantity,
          b.uom_id,
          u.code AS uom_code,
          b.batch_code,
          b.expiry_date,
          b.purchase_date,
          b.received_date,
          b.created_at,
          b.is_opened
        FROM kitchen.inventory_batches b
        JOIN kitchen.uom u
          ON u.id = b.uom_id
        WHERE b.tenant_id = $1
          AND b.ingredient_id = $2
          AND b.status = 'ACTIVE'
          AND b.quantity > 0
          AND (
            b.expiry_date IS NULL
            OR b.expiry_date >= COALESCE($3::date, CURRENT_DATE)
          )
        ORDER BY
          b.is_opened DESC,
          b.expiry_date ASC NULLS LAST,
          b.purchase_date ASC NULLS LAST,
          b.received_date ASC NULLS LAST,
          b.created_at ASC
        FOR UPDATE
        `,
        [tenantId, ingredient.ingredient_id, targetDate]
      );

      const compatibleBatches = batchesResult.rows.filter((batch) =>
        areCompatibleUoms(batch.uom_code, ingredient.required_uom_code)
      );

      for (const batch of compatibleBatches) {
        if (remainingBaseQty <= 0) break;

        const batchBaseQty = toBaseQuantity(batch.quantity, batch.uom_code);
        const consumedBaseQty = Math.min(batchBaseQty, remainingBaseQty);
        const consumedInBatchUom = fromBaseQuantity(
          consumedBaseQty,
          batch.uom_code
        );

        const newBatchQty = Number(batch.quantity) - consumedInBatchUom;

        await client.query(
          `
        UPDATE kitchen.inventory_batches
SET
  quantity = GREATEST($1::numeric, 0::numeric),
  status = CASE
    WHEN GREATEST($1::numeric, 0::numeric) <= 0 THEN 'CONSUMED'
    ELSE status
  END,
  updated_at = NOW()
WHERE id = $2
          `,
          [newBatchQty, batch.id]
        );

        await client.query(
          `
          INSERT INTO kitchen.batch_transactions (
            id,
            batch_id,
            tx_type,
            quantity,
            uom_id,
            reference,
            created_at
          )
          VALUES (
            gen_random_uuid(),
            $1,
            'OUT',
            $2,
            $3,
            $4,
            NOW()
          )
          `,
          [
            batch.id,
            consumedInBatchUom,
            batch.uom_id,
            `Cooking recipe ${recipeId} - ${mealType}`,
          ]
        );

        remainingBaseQty -= consumedBaseQty;
      }

      const totalConsumedInRecipeUom = Number(ingredient.required_qty);

      await client.query(
        `
      UPDATE kitchen.inventory_items
SET
  quantity = GREATEST(quantity - $1::numeric, 0::numeric),
  updated_at = NOW()
WHERE tenant_id = $2
  AND ingredient_id = $3
  AND uom_id = $4
        `,
        [
          totalConsumedInRecipeUom,
          tenantId,
          ingredient.ingredient_id,
          ingredient.required_uom_id,
        ]
      );

      await client.query(
        `
        INSERT INTO kitchen.stock_transactions (
          id,
          tenant_id,
          ingredient_id,
          quantity,
          uom_id,
          tx_type,
          reference,
          created_at
        )
        VALUES (
          gen_random_uuid(),
          $1,
          $2,
          $3,
          $4,
          'CONSUMPTION',
          $5,
          NOW()
        )
        `,
        [
          tenantId,
          ingredient.ingredient_id,
          totalConsumedInRecipeUom,
          ingredient.required_uom_id,
          `Cooking recipe ${recipeId} - ${mealType}`,
        ]
      );
    }

    const cookedResult = await client.query(
      `
      INSERT INTO kitchen.cooked_meals (
        tenant_id,
        user_id,
        recipe_id,
        recipe_version_id,
        meal_type,
        cooked_date,
        iso_year,
        iso_week,
        created_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        COALESCE($6::date, CURRENT_DATE),
        EXTRACT(ISOYEAR FROM COALESCE($6::date, CURRENT_DATE)),
        EXTRACT(WEEK FROM COALESCE($6::date, CURRENT_DATE)),
        NOW()
      )
      RETURNING *
      `,
      [
        tenantId,
        userId || null,
        recipeId,
        finalRecipeVersionId,
        mealType,
        targetDate,
      ]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      cookedMeal: cookedResult.rows[0],
      stockConsumed: true,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Eroare POST /cooked-meals:", error);

    res.status(500).json({
      success: false,
      error: "Nu s-a putut finaliza gătirea rețetei.",
      details: error.message,
    });
  } finally {
    client.release();
  }
});

app.get("/cooked-meals/today/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const result = await pool.query(
      `
      SELECT
        recipe_id,
        recipe_version_id,
        meal_type,
        cooked_date::text AS cooked_date
      FROM kitchen.cooked_meals
      WHERE tenant_id = $1
        AND cooked_date = CURRENT_DATE
      `,
      [tenantId]
    );

    res.json({
      items: result.rows,
    });
  } catch (error) {
    console.error("Eroare GET /cooked-meals/today:", error);

    res.status(500).json({
      error: "Nu s-au putut încărca rețetele gătite azi.",
      details: error.message,
    });
  }
});

app.get("/public-stats", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (
          SELECT COUNT(*)::int
          FROM kitchen.recipes
          WHERE COALESCE(is_active, true) = true
        ) AS recipes,

        (
          SELECT COUNT(*)::int
          FROM kitchen.ingredients
        ) AS ingredients,

        (
          SELECT COUNT(DISTINCT origin_country)::int
          FROM kitchen.recipes
          WHERE origin_country IS NOT NULL
            AND TRIM(origin_country) <> ''
        ) AS cuisines,

        (
          SELECT COUNT(*)::int
          FROM kitchen.users
          WHERE COALESCE(is_active, true) = true
        ) AS users
    `);

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Eroare /public-stats:", err);

    res.status(500).json({
      error: "Eroare la citirea statisticilor publice.",
      details: err.message,
    });
  }
});

// ================= START SERVER =================

app.listen(PORT, () => {
  console.log(`Smart Kitchen backend running on http://localhost:${PORT}`);
});