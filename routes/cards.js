// routes/cards.js — Public business card routes
const express = require('express');
const router  = express.Router();
const db      = require('../config/db');
const THEMES  = require('../config/themes');

router.get('/:slug', async (req, res) => {
  try {
    // Auto-expire
    await db.query(
      `UPDATE business_cards SET status='expired'
       WHERE slug=? AND expiry_date IS NOT NULL AND expiry_date < CURDATE() AND status='active'`,
      [req.params.slug]
    );

    const [cards] = await db.query('SELECT * FROM business_cards WHERE slug = ?', [req.params.slug]);
    if (!cards.length) return res.status(404).render('404', { title: 'Card Not Found' });
    const card = cards[0];

    if (card.status === 'inactive') return res.render('cards/inactive', { title: 'Card Unavailable', card });
    if (card.status === 'expired')  return res.render('cards/expired',  { title: 'Card Expired', card });

    // Fetch related data
    const [socialLinks] = await db.query('SELECT * FROM social_links WHERE card_id = ? ORDER BY sort_order', [card.id]);
    const [services]    = await db.query('SELECT * FROM services WHERE card_id = ? ORDER BY sort_order', [card.id]);

    // Gallery images only (type = gallery or NULL for backwards compat)
    const [gallery] = await db.query(
      "SELECT * FROM card_gallery WHERE card_id = ? AND (img_type='gallery' OR img_type IS NULL) ORDER BY sort_order",
      [card.id]
    );

    // Background slideshow images
    const [bgImages] = await db.query(
      "SELECT * FROM card_gallery WHERE card_id = ? AND img_type='background' ORDER BY sort_order",
      [card.id]
    );

    const [qrRows] = await db.query('SELECT * FROM qr_codes WHERE card_id = ?', [card.id]);
    const qrCode   = qrRows[0] || null;

    // Find matching theme config
    const themeConfig = THEMES.find(t => t.id === (card.theme_preset || 'midnight-indigo')) || THEMES[0];

    // Increment view counter (non-blocking)
    db.query('UPDATE business_cards SET views = views + 1 WHERE id = ?', [card.id]);
    db.query('INSERT INTO card_views (card_id, ip_address, user_agent) VALUES (?,?,?)',
      [card.id, req.ip, req.headers['user-agent']]).catch(() => {});

    res.render('cards/view', {
      title: card.business_name,
      card, socialLinks, services, gallery, bgImages, qrCode, themeConfig,
      appUrl: process.env.APP_URL || 'http://localhost:3000'
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('500', { title: 'Server Error' });
  }
});

module.exports = router;
