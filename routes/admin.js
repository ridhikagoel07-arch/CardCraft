// routes/admin.js — All admin panel routes
const express  = require('express');
const router   = express.Router();
const bcrypt   = require('bcryptjs');
const qrcode   = require('qrcode');
const path     = require('path');
const fs       = require('fs');
const slugify  = require('slugify');
const db       = require('../config/db');
const THEMES   = require('../config/themes');
const { requireAuth, redirectIfAuth } = require('../middleware/auth');
const upload   = require('../middleware/upload');

// ─── LOGIN ──────────────────────────────────────────────────
router.get('/login', redirectIfAuth, (req, res) => {
  res.render('admin/login', {
    title: 'Admin Login',
    error: req.flash('error'),
    success: req.flash('success'),
    showDemoCredentials: process.env.NODE_ENV !== 'production'
  });
});

router.post('/login', redirectIfAuth, async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM admins WHERE email = ?', [email]);
    if (!rows.length) { req.flash('error', 'Invalid email or password.'); return res.redirect('/admin/login'); }
    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password);
    if (!match) { req.flash('error', 'Invalid email or password.'); return res.redirect('/admin/login'); }
    req.session.admin = { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
    return res.redirect('/admin/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Server error. Try again.');
    return res.redirect('/admin/login');
  }
});

router.get('/logout', (req, res) => { req.session.destroy(); res.redirect('/admin/login'); });

// ─── DASHBOARD ──────────────────────────────────────────────
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    await db.query(`UPDATE business_cards SET status='expired' WHERE expiry_date IS NOT NULL AND expiry_date < CURDATE() AND status='active'`);
    const [[{ total }]]    = await db.query('SELECT COUNT(*) AS total FROM business_cards');
    const [[{ active }]]   = await db.query("SELECT COUNT(*) AS active FROM business_cards WHERE status='active'");
    const [[{ inactive }]] = await db.query("SELECT COUNT(*) AS inactive FROM business_cards WHERE status='inactive'");
    const [[{ expired }]]  = await db.query("SELECT COUNT(*) AS expired FROM business_cards WHERE status='expired'");
    const [[{ views }]]    = await db.query('SELECT COALESCE(SUM(views),0) AS views FROM business_cards');
    const [recent]         = await db.query('SELECT * FROM business_cards ORDER BY created_at DESC LIMIT 5');
    res.render('admin/dashboard', {
      title: 'Dashboard', admin: req.session.admin,
      stats: { total, active, inactive, expired, views }, recent,
      flash: { error: req.flash('error'), success: req.flash('success') }
    });
  } catch (err) { console.error(err); res.status(500).send('Server Error'); }
});

// ─── LIST CARDS ─────────────────────────────────────────────
router.get('/cards', requireAuth, async (req, res) => {
  try {
    const search = req.query.search || '';
    const status = req.query.status || '';
    let sql = 'SELECT * FROM business_cards WHERE 1=1';
    const params = [];
    if (search) { sql += ' AND (business_name LIKE ? OR email LIKE ? OR phone LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    const [cards] = await db.query(sql, params);
    res.render('admin/cards', {
      title: 'Manage Cards', admin: req.session.admin, cards, search, status,
      flash: { error: req.flash('error'), success: req.flash('success') }
    });
  } catch (err) { console.error(err); res.status(500).send('Error'); }
});

// ─── ADD CARD (GET) ─────────────────────────────────────────
router.get('/cards/new', requireAuth, (req, res) => {
  res.render('admin/card-form', {
    title: 'Add New Card', admin: req.session.admin, card: {}, socialLinks: [], services: [], gallery: [], bgImages: [],
    isEdit: false, themes: THEMES, flash: { error: req.flash('error'), success: req.flash('success') }
  });
});

// ─── ADD CARD (POST) ────────────────────────────────────────
router.post('/cards/new', requireAuth,
  upload.fields([
    { name: 'logo',       maxCount: 1  },
    { name: 'gallery',    maxCount: 10 },
    { name: 'bg_images',  maxCount: 8  }
  ]),
  async (req, res) => {
  try {
    const { business_name, tagline, about, phone, whatsapp, email, website, address, map_embed,
            theme_preset, theme_color, accent_color, expiry_date, status,
            social_platforms, social_urls, service_titles, service_descs, service_icons, service_prices } = req.body;

    // Pick colors from selected theme if no manual override
    const selectedTheme = THEMES.find(t => t.id === theme_preset) || THEMES[0];
    const finalThemeColor  = theme_color  || selectedTheme.theme_color;
    const finalAccentColor = accent_color || selectedTheme.accent_color;

    const slug     = slugify(business_name, { lower: true, strict: true });
    const logoPath = req.files?.logo ? '/uploads/logos/' + req.files.logo[0].filename : null;

    const [result] = await db.query(
      `INSERT INTO business_cards (business_name, slug, tagline, logo, about, phone, whatsapp, email, website, address, map_embed, theme_preset, theme_color, accent_color, expiry_date, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [business_name, slug, tagline, logoPath, about, phone, whatsapp, email, website, address, map_embed,
       theme_preset || 'midnight-indigo', finalThemeColor, finalAccentColor, expiry_date || null, status || 'active']
    );
    const cardId = result.insertId;

    // Social links
    if (social_platforms) {
      const platforms = Array.isArray(social_platforms) ? social_platforms : [social_platforms];
      const urls      = Array.isArray(social_urls) ? social_urls : [social_urls];
      for (let i = 0; i < platforms.length; i++) {
        if (platforms[i] && urls[i]) await db.query('INSERT INTO social_links (card_id, platform, url, sort_order) VALUES (?,?,?,?)', [cardId, platforms[i], urls[i], i]);
      }
    }

    // Services
    if (service_titles) {
      const titles = Array.isArray(service_titles) ? service_titles : [service_titles];
      const descs  = Array.isArray(service_descs)  ? service_descs  : [service_descs];
      const icons  = Array.isArray(service_icons)  ? service_icons  : [service_icons];
      const prices = Array.isArray(service_prices) ? service_prices : [service_prices];
      for (let i = 0; i < titles.length; i++) {
        if (titles[i]) await db.query('INSERT INTO services (card_id, title, description, icon, price, sort_order) VALUES (?,?,?,?,?,?)',
          [cardId, titles[i], descs[i] || '', icons[i] || 'star', prices[i] || '', i]);
      }
    }

    // Gallery images
    if (req.files?.gallery) {
      for (const img of req.files.gallery) {
        await db.query('INSERT INTO card_gallery (card_id, image_path, img_type) VALUES (?,?,?)', [cardId, '/uploads/gallery/' + img.filename, 'gallery']);
      }
    }

    // Background (hero slideshow) images
    if (req.files?.bg_images) {
      for (const img of req.files.bg_images) {
        await db.query('INSERT INTO card_gallery (card_id, image_path, img_type) VALUES (?,?,?)', [cardId, '/uploads/gallery/bg/' + img.filename, 'background']);
      }
    }

    // Generate QR code
    const cardUrl = `${process.env.APP_URL || 'http://localhost:3000'}/card/${slug}`;
    const qrDir   = path.join(__dirname, '../public/uploads/qr/');
    if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });
    const qrFile  = `qr-${cardId}.png`;
    await qrcode.toFile(path.join(qrDir, qrFile), cardUrl, { width: 300, margin: 2, color: { dark: finalThemeColor, light: '#ffffff' } });
    await db.query('INSERT INTO qr_codes (card_id, qr_path) VALUES (?,?) ON DUPLICATE KEY UPDATE qr_path=VALUES(qr_path)', [cardId, '/uploads/qr/' + qrFile]);

    req.flash('success', 'Business card created successfully!');
    res.redirect('/admin/cards');
  } catch (err) { console.error(err); req.flash('error', 'Error creating card: ' + err.message); res.redirect('/admin/cards/new'); }
});

// ─── EDIT CARD (GET) ────────────────────────────────────────
router.get('/cards/edit/:id', requireAuth, async (req, res) => {
  try {
    const [cards] = await db.query('SELECT * FROM business_cards WHERE id = ?', [req.params.id]);
    if (!cards.length) return res.redirect('/admin/cards');
    const [socialLinks] = await db.query('SELECT * FROM social_links WHERE card_id = ? ORDER BY sort_order', [req.params.id]);
    const [services]    = await db.query('SELECT * FROM services WHERE card_id = ? ORDER BY sort_order', [req.params.id]);
    const [gallery]     = await db.query("SELECT * FROM card_gallery WHERE card_id = ? AND img_type='gallery' ORDER BY sort_order", [req.params.id]);
    const [bgImages]    = await db.query("SELECT * FROM card_gallery WHERE card_id = ? AND img_type='background' ORDER BY sort_order", [req.params.id]);
    res.render('admin/card-form', {
      title: 'Edit Card', admin: req.session.admin, card: cards[0], socialLinks, services, gallery, bgImages,
      isEdit: true, themes: THEMES, flash: { error: req.flash('error'), success: req.flash('success') }
    });
  } catch (err) { console.error(err); res.redirect('/admin/cards'); }
});

// ─── EDIT CARD (POST) ────────────────────────────────────────
router.post('/cards/edit/:id', requireAuth,
  upload.fields([
    { name: 'logo',       maxCount: 1  },
    { name: 'gallery',    maxCount: 10 },
    { name: 'bg_images',  maxCount: 8  }
  ]),
  async (req, res) => {
  const id = req.params.id;
  try {
    const { business_name, tagline, about, phone, whatsapp, email, website, address, map_embed,
            theme_preset, theme_color, accent_color, expiry_date, status,
            social_platforms, social_urls, service_titles, service_descs, service_icons, service_prices } = req.body;

    const logoPath = req.files?.logo ? '/uploads/logos/' + req.files.logo[0].filename : null;
    let sql = `UPDATE business_cards SET business_name=?, tagline=?, about=?, phone=?, whatsapp=?, email=?, website=?, address=?, map_embed=?, theme_preset=?, theme_color=?, accent_color=?, expiry_date=?, status=?`;
    const params = [business_name, tagline, about, phone, whatsapp, email, website, address, map_embed,
                    theme_preset || 'midnight-indigo', theme_color, accent_color, expiry_date || null, status];
    if (logoPath) { sql += ', logo=?'; params.push(logoPath); }
    sql += ' WHERE id=?'; params.push(id);
    await db.query(sql, params);

    // Refresh social links
    await db.query('DELETE FROM social_links WHERE card_id = ?', [id]);
    if (social_platforms) {
      const platforms = Array.isArray(social_platforms) ? social_platforms : [social_platforms];
      const urls      = Array.isArray(social_urls) ? social_urls : [social_urls];
      for (let i = 0; i < platforms.length; i++) {
        if (platforms[i] && urls[i]) await db.query('INSERT INTO social_links (card_id, platform, url, sort_order) VALUES (?,?,?,?)', [id, platforms[i], urls[i], i]);
      }
    }

    // Refresh services
    await db.query('DELETE FROM services WHERE card_id = ?', [id]);
    if (service_titles) {
      const titles = Array.isArray(service_titles) ? service_titles : [service_titles];
      const descs  = Array.isArray(service_descs)  ? service_descs  : [service_descs];
      const icons  = Array.isArray(service_icons)  ? service_icons  : [service_icons];
      const prices = Array.isArray(service_prices) ? service_prices : [service_prices];
      for (let i = 0; i < titles.length; i++) {
        if (titles[i]) await db.query('INSERT INTO services (card_id, title, description, icon, price, sort_order) VALUES (?,?,?,?,?,?)',
          [id, titles[i], descs[i] || '', icons[i] || 'star', prices[i] || '', i]);
      }
    }

    // New gallery images
    if (req.files?.gallery) {
      for (const img of req.files.gallery) {
        await db.query('INSERT INTO card_gallery (card_id, image_path, img_type) VALUES (?,?,?)', [id, '/uploads/gallery/' + img.filename, 'gallery']);
      }
    }

    // New background images
    if (req.files?.bg_images) {
      for (const img of req.files.bg_images) {
        await db.query('INSERT INTO card_gallery (card_id, image_path, img_type) VALUES (?,?,?)', [id, '/uploads/gallery/bg/' + img.filename, 'background']);
      }
    }

    req.flash('success', 'Card updated successfully!');
    res.redirect('/admin/cards');
  } catch (err) { console.error(err); req.flash('error', 'Error updating: ' + err.message); res.redirect(`/admin/cards/edit/${id}`); }
});

// ─── DELETE CARD ────────────────────────────────────────────
router.post('/cards/delete/:id', requireAuth, async (req, res) => {
  try {
    await db.query('DELETE FROM business_cards WHERE id = ?', [req.params.id]);
    req.flash('success', 'Card deleted.');
    res.redirect('/admin/cards');
  } catch (err) { console.error(err); req.flash('error', 'Delete failed.'); res.redirect('/admin/cards'); }
});

// ─── TOGGLE STATUS ──────────────────────────────────────────
router.post('/cards/toggle/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT status FROM business_cards WHERE id=?', [req.params.id]);
    if (!rows.length) return res.json({ success: false });
    const newStatus = rows[0].status === 'active' ? 'inactive' : 'active';
    await db.query('UPDATE business_cards SET status=? WHERE id=?', [newStatus, req.params.id]);
    res.json({ success: true, status: newStatus });
  } catch (err) { res.json({ success: false }); }
});

// ─── DELETE GALLERY / BG IMAGE ──────────────────────────────
router.post('/gallery/delete/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM card_gallery WHERE id=?', [req.params.id]);
    if (rows.length) {
      const imgPath = path.join(__dirname, '../public', rows[0].image_path);
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
      await db.query('DELETE FROM card_gallery WHERE id=?', [req.params.id]);
    }
    res.json({ success: true });
  } catch (err) { res.json({ success: false }); }
});

// ─── ANALYTICS ──────────────────────────────────────────────
router.get('/cards/analytics/:id', requireAuth, async (req, res) => {
  try {
    const [cards] = await db.query('SELECT * FROM business_cards WHERE id=?', [req.params.id]);
    if (!cards.length) return res.redirect('/admin/cards');
    const card = cards[0];
    const [[{ totalViews }]] = await db.query('SELECT COUNT(*) AS totalViews FROM card_views WHERE card_id=?', [card.id]);
    const [[{ todayViews }]] = await db.query("SELECT COUNT(*) AS todayViews FROM card_views WHERE card_id=? AND DATE(viewed_at)=CURDATE()", [card.id]);
    const [[{ weekViews  }]] = await db.query("SELECT COUNT(*) AS weekViews FROM card_views WHERE card_id=? AND viewed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)", [card.id]);
    const [[{ monthViews }]] = await db.query("SELECT COUNT(*) AS monthViews FROM card_views WHERE card_id=? AND viewed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [card.id]);
    const [recentViews]      = await db.query('SELECT * FROM card_views WHERE card_id=? ORDER BY viewed_at DESC LIMIT 50', [card.id]);
    res.render('admin/analytics', {
      title: `Analytics — ${card.business_name}`, admin: req.session.admin,
      card, totalViews, todayViews, weekViews, monthViews, recentViews,
      flash: { error: req.flash('error'), success: req.flash('success') }
    });
  } catch (err) { console.error(err); res.redirect('/admin/cards'); }
});

// ─── PROFILE ────────────────────────────────────────────────
router.get('/profile', requireAuth, (req, res) => {
  res.render('admin/profile', { title: 'My Profile', admin: req.session.admin, flash: { error: req.flash('error'), success: req.flash('success') } });
});

router.post('/profile/password', requireAuth, async (req, res) => {
  const { current_password, new_password, confirm_password } = req.body;
  try {
    if (new_password !== confirm_password) { req.flash('error', 'New passwords do not match.'); return res.redirect('/admin/profile'); }
    const [rows] = await db.query('SELECT * FROM admins WHERE id=?', [req.session.admin.id]);
    const match  = await bcrypt.compare(current_password, rows[0].password);
    if (!match) { req.flash('error', 'Current password is incorrect.'); return res.redirect('/admin/profile'); }
    const hashed = await bcrypt.hash(new_password, 12);
    await db.query('UPDATE admins SET password=? WHERE id=?', [hashed, req.session.admin.id]);
    req.flash('success', 'Password updated successfully!');
    res.redirect('/admin/profile');
  } catch (err) { console.error(err); req.flash('error', 'Error updating password.'); res.redirect('/admin/profile'); }
});

module.exports = router;

// ─── QUICK PREVIEW (inline card data for admin) ─────────────
router.get('/cards/preview/:id', requireAuth, async (req, res) => {
  try {
    const [cards] = await db.query('SELECT slug FROM business_cards WHERE id=?', [req.params.id]);
    if (!cards.length) return res.json({ success: false });
    res.json({ success: true, url: `/card/${cards[0].slug}` });
  } catch (err) { res.json({ success: false }); }
});
