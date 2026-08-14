-- =====================================================================
--  Giftyra catalogue schema
--
--  Two tables so a product can carry more than one photo: `products`
--  holds the record, `product_images` holds an ordered list of image
--  paths pointing at files under site/public/products/.
--
--  Every column except `id` and `name` is nullable — an empty cell in the
--  source data stays empty here, and the API turns it into '' / null so
--  the UI can simply skip rendering that element.
-- =====================================================================

CREATE TABLE IF NOT EXISTS products (
    -- Kept as TEXT rather than an INTEGER rowid: the Airtable import
    -- reuses the original record id ("recXXXXXXXXXXXXXX"), so re-running
    -- it updates products in place instead of duplicating them.
    id               TEXT PRIMARY KEY,
    name             TEXT NOT NULL,
    description      TEXT,
    price            REAL,
    -- Price before the discount; struck through beside the live price.
    compare_at_price REAL,
    -- Explicit percentage. Left NULL to let the API derive it from the
    -- two prices.
    discount_percent REAL,
    category         TEXT,
    maker            TEXT,
    rating           REAL,
    -- Units on hand. NULL means "the shop doesn't track a count".
    stock            INTEGER,
    -- Free text, e.g. "In Stock" / "Sold Out". Wins over `stock` when set.
    stock_status     TEXT,
    featured         INTEGER NOT NULL DEFAULT 0,
    -- Site-relative path to this row's Background attachment, e.g.
    -- "/backgrounds/black-crochet-crop-top.png". Most rows leave it NULL; the
    -- first row that carries one supplies the hero backdrop.
    background_image TEXT,
    -- Row order in the source export. The hero picks the FIRST background in
    -- table order, and neither the id (a slug) nor the display sort (featured,
    -- then name) can answer "which row came first", so it is recorded here
    -- rather than inferred from rowid — VACUUM is allowed to renumber those.
    position         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_images (
    product_id TEXT    NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    -- Site-relative path, e.g. "/products/rose-bouquet-1.jpg". Never a
    -- signed airtable.com URL: those expire within hours.
    url        TEXT    NOT NULL,
    -- 0-based display order. Position 0 is the card thumbnail, position 1
    -- is the hover image on the card.
    position   INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, position)
);

CREATE INDEX IF NOT EXISTS idx_product_images_product
    ON product_images(product_id, position);
