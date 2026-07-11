-- ============================================================
-- CardCraft Pro — Migration v2
-- Run this ONLY if you already have the v1 database installed.
--
-- Command:
--   mysql -u your_user -p your_database_name < database/migration-v2.sql
-- ============================================================

-- 1. Add theme_preset column (safe — won't fail if already exists)
SET @exist := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'business_cards'
  AND COLUMN_NAME = 'theme_preset'
);
SET @sql := IF(@exist = 0,
  'ALTER TABLE business_cards ADD COLUMN theme_preset VARCHAR(50) DEFAULT ''midnight-indigo'' AFTER accent_color',
  'SELECT ''theme_preset already exists'' AS info'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2. Add img_type column to card_gallery
SET @exist := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'card_gallery'
  AND COLUMN_NAME = 'img_type'
);
SET @sql := IF(@exist = 0,
  'ALTER TABLE card_gallery ADD COLUMN img_type ENUM(''gallery'',''background'') DEFAULT ''gallery'' AFTER image_path',
  'SELECT ''img_type already exists'' AS info'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 3. Set all existing gallery images as type gallery
UPDATE card_gallery SET img_type = 'gallery' WHERE img_type IS NULL;

-- 4. Set theme_preset from existing theme_color values
UPDATE business_cards SET theme_preset = 'forest-green'     WHERE theme_color IN ('#2d7a1f','#22c55e','#16a34a') AND theme_preset = 'midnight-indigo';
UPDATE business_cards SET theme_preset = 'midnight-indigo'   WHERE theme_color IN ('#6366f1') AND theme_preset = 'midnight-indigo';
UPDATE business_cards SET theme_preset = 'rose-gold'         WHERE theme_color IN ('#be185d','#f43f5e','#e11d48') AND theme_preset = 'midnight-indigo';
UPDATE business_cards SET theme_preset = 'royal-purple'      WHERE theme_color IN ('#7c3aed','#9333ea') AND theme_preset = 'midnight-indigo';
UPDATE business_cards SET theme_preset = 'ocean-blue'        WHERE theme_color IN ('#0ea5e9','#0284c7') AND theme_preset = 'midnight-indigo';

-- 5. Add performance index for analytics
CREATE INDEX IF NOT EXISTS idx_card_views_card ON card_views(card_id, viewed_at);

SELECT 'Migration v2 complete!' AS status;
