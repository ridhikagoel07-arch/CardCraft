-- ============================================================
-- CardCraft Pro — Complete MySQL Database Schema v2
-- Includes: 10 themes, background slideshow, analytics
--
-- FRESH INSTALL:
--   mysql -u your_user -p your_database < database/schema.sql
--
-- EXISTING INSTALL (upgrade only):
--   mysql -u your_user -p your_database < database/migration-v2.sql
-- ============================================================

-- ── admins ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100)  NOT NULL,
  email      VARCHAR(150)  UNIQUE NOT NULL,
  password   VARCHAR(255)  NOT NULL,
  role       ENUM('super_admin','admin') DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── business_cards ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS business_cards (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  business_name VARCHAR(200) NOT NULL,
  slug          VARCHAR(200) UNIQUE NOT NULL,
  tagline       VARCHAR(300) DEFAULT NULL,
  logo          VARCHAR(500) DEFAULT NULL,
  about         TEXT         DEFAULT NULL,
  phone         VARCHAR(30)  DEFAULT NULL,
  whatsapp      VARCHAR(30)  DEFAULT NULL,
  email         VARCHAR(150) DEFAULT NULL,
  website       VARCHAR(300) DEFAULT NULL,
  address       TEXT         DEFAULT NULL,
  map_embed     TEXT         DEFAULT NULL,
  theme_preset  VARCHAR(50)  DEFAULT 'midnight-indigo',
  theme_color   VARCHAR(7)   DEFAULT '#6366f1',
  accent_color  VARCHAR(7)   DEFAULT '#f59e0b',
  expiry_date   DATE         DEFAULT NULL,
  status        ENUM('active','inactive','expired') DEFAULT 'active',
  views         INT          DEFAULT 0,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── card_gallery ────────────────────────────────────────────
-- img_type gallery   = shown in gallery section on card
-- img_type background = used as hero background slideshow
CREATE TABLE IF NOT EXISTS card_gallery (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  card_id    INT          NOT NULL,
  image_path VARCHAR(500) NOT NULL,
  img_type   ENUM('gallery','background') DEFAULT 'gallery',
  caption    VARCHAR(300) DEFAULT NULL,
  sort_order INT          DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (card_id) REFERENCES business_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── social_links ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS social_links (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  card_id    INT          NOT NULL,
  platform   VARCHAR(50)  NOT NULL,
  url        VARCHAR(500) NOT NULL,
  sort_order INT          DEFAULT 0,
  FOREIGN KEY (card_id) REFERENCES business_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── services ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  card_id     INT          NOT NULL,
  title       VARCHAR(200) NOT NULL,
  description TEXT         DEFAULT NULL,
  icon        VARCHAR(100) DEFAULT 'star',
  price       VARCHAR(100) DEFAULT NULL,
  sort_order  INT          DEFAULT 0,
  FOREIGN KEY (card_id) REFERENCES business_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── qr_codes ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS qr_codes (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  card_id      INT          UNIQUE NOT NULL,
  qr_path      VARCHAR(500) DEFAULT NULL,
  generated_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (card_id) REFERENCES business_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── card_views (analytics) ──────────────────────────────────
CREATE TABLE IF NOT EXISTS card_views (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  card_id    INT         NOT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent TEXT        DEFAULT NULL,
  viewed_at  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (card_id) REFERENCES business_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX IF NOT EXISTS idx_card_views_card ON card_views(card_id, viewed_at);

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- Admin user
-- Default password: password
-- CHANGE THIS BEFORE DEPLOYING TO PRODUCTION.
-- Generate a new hash: node -e "require('bcryptjs').hash('YourPass',12).then(console.log)"
INSERT INTO admins (name, email, password, role) VALUES
('Super Admin', 'admin@digitalcards.com',
 '$2a$12$Ajshk.vO2aCKYeKYut2bsudWr/M4.XrRYqRE0sdZZw3AIOu9zzpES', 'super_admin')
ON DUPLICATE KEY UPDATE name = name;

-- Sample Card 1
INSERT INTO business_cards
  (business_name, slug, tagline, about, phone, whatsapp, email, website, address,
   theme_preset, theme_color, accent_color, expiry_date, status)
VALUES
  ('Orgo Life Plus', 'orgo-life-plus', 'Nature Powered. Life Enhanced.',
   'We are a premium organic wellness brand offering natural health products, herbal supplements, and holistic lifestyle solutions. Our mission is to bring the power of nature to your doorstep.',
   '+91 98765 43210', '919876543210', 'hello@orgolifeplus.com', 'https://orgolifeplus.com',
   '123 Green Valley, Sector 22, Chandigarh, Punjab 160022, India',
   'forest-green', '#16a34a', '#f59e0b',
   DATE_ADD(CURDATE(), INTERVAL 1 YEAR), 'active')
ON DUPLICATE KEY UPDATE business_name = business_name;

-- Sample Card 2
INSERT INTO business_cards
  (business_name, slug, tagline, about, phone, whatsapp, email, website, address,
   theme_preset, theme_color, accent_color, expiry_date, status)
VALUES
  ('NexaTech Solutions', 'nexatech-solutions', 'Innovating Tomorrow, Today.',
   'A full-stack digital agency specializing in web development, mobile apps, UI/UX design, and cloud infrastructure. We transform ideas into powerful digital experiences.',
   '+91 87654 32109', '918765432109', 'info@nexatech.in', 'https://nexatech.in',
   '456 Cyber Hub, Sector 44, Gurugram, Haryana 122003, India',
   'midnight-indigo', '#6366f1', '#f59e0b',
   DATE_ADD(CURDATE(), INTERVAL 6 MONTH), 'active')
ON DUPLICATE KEY UPDATE business_name = business_name;

-- Sample Card 3 (expired demo)
INSERT INTO business_cards
  (business_name, slug, tagline, about, phone, whatsapp, email, address,
   theme_preset, theme_color, accent_color, expiry_date, status)
VALUES
  ('Classic Boutique', 'classic-boutique', 'Fashion That Speaks.',
   'Premium fashion boutique offering curated collections of ethnic and western wear.',
   '+91 76543 21098', '917654321098', 'style@classicboutique.com',
   '789 Fashion Street, Connaught Place, New Delhi 110001, India',
   'rose-gold', '#f43f5e', '#fb923c',
   DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'expired')
ON DUPLICATE KEY UPDATE business_name = business_name;

-- Social links (Card 1)
INSERT INTO social_links (card_id, platform, url, sort_order)
  SELECT id,'facebook','https://facebook.com/orgolifeplus',1 FROM business_cards WHERE slug='orgo-life-plus'
  ON DUPLICATE KEY UPDATE platform=platform;
INSERT INTO social_links (card_id, platform, url, sort_order)
  SELECT id,'instagram','https://instagram.com/orgolifeplus',2 FROM business_cards WHERE slug='orgo-life-plus'
  ON DUPLICATE KEY UPDATE platform=platform;
INSERT INTO social_links (card_id, platform, url, sort_order)
  SELECT id,'youtube','https://youtube.com/@orgolifeplus',3 FROM business_cards WHERE slug='orgo-life-plus'
  ON DUPLICATE KEY UPDATE platform=platform;

-- Social links (Card 2)
INSERT INTO social_links (card_id, platform, url, sort_order)
  SELECT id,'linkedin','https://linkedin.com/company/nexatech',1 FROM business_cards WHERE slug='nexatech-solutions'
  ON DUPLICATE KEY UPDATE platform=platform;
INSERT INTO social_links (card_id, platform, url, sort_order)
  SELECT id,'github','https://github.com/nexatech',2 FROM business_cards WHERE slug='nexatech-solutions'
  ON DUPLICATE KEY UPDATE platform=platform;
INSERT INTO social_links (card_id, platform, url, sort_order)
  SELECT id,'twitter','https://twitter.com/nexatech',3 FROM business_cards WHERE slug='nexatech-solutions'
  ON DUPLICATE KEY UPDATE platform=platform;

-- Services (Card 1)
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'Organic Supplements','Premium herbal supplements for daily wellness','leaf','Rs.499 onwards',1 FROM business_cards WHERE slug='orgo-life-plus'
  ON DUPLICATE KEY UPDATE title=title;
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'Immunity Boosters','Natural immunity boosting formulations','shield','Rs.399 onwards',2 FROM business_cards WHERE slug='orgo-life-plus'
  ON DUPLICATE KEY UPDATE title=title;
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'Detox Packages','Complete body detox and cleanse programs','droplets','Rs.1299 onwards',3 FROM business_cards WHERE slug='orgo-life-plus'
  ON DUPLICATE KEY UPDATE title=title;
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'Wellness Consult','One-on-one health and nutrition consultation','heart','Free',4 FROM business_cards WHERE slug='orgo-life-plus'
  ON DUPLICATE KEY UPDATE title=title;

-- Services (Card 2)
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'Web Development','Full-stack websites and web applications','code','Rs.25000 onwards',1 FROM business_cards WHERE slug='nexatech-solutions'
  ON DUPLICATE KEY UPDATE title=title;
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'Mobile Apps','iOS and Android app development','smartphone','Rs.50000 onwards',2 FROM business_cards WHERE slug='nexatech-solutions'
  ON DUPLICATE KEY UPDATE title=title;
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'UI/UX Design','User-centred design and prototyping','palette','Rs.15000 onwards',3 FROM business_cards WHERE slug='nexatech-solutions'
  ON DUPLICATE KEY UPDATE title=title;
INSERT INTO services (card_id, title, description, icon, price, sort_order)
  SELECT id,'Cloud and DevOps','AWS GCP deployment and management','cloud','Rs.10000 per month',4 FROM business_cards WHERE slug='nexatech-solutions'
  ON DUPLICATE KEY UPDATE title=title;
