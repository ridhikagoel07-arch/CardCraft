// cron/expire-cards.js
// Run via: node cron/expire-cards.js
// Or set up a cron job: 0 0 * * * node /path/to/app/cron/expire-cards.js
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const db = require('../config/db');

(async () => {
  try {
    const [result] = await db.query(
      `UPDATE business_cards SET status='expired'
       WHERE expiry_date IS NOT NULL AND expiry_date < CURDATE() AND status='active'`
    );
    console.log(`[${new Date().toISOString()}] Auto-expired ${result.affectedRows} card(s).`);
    process.exit(0);
  } catch (err) {
    console.error('Cron error:', err);
    process.exit(1);
  }
})();
