// server.js — Main Express Application
require('dotenv').config();

const express        = require('express');
const session        = require('express-session');
const flash          = require('connect-flash');
const methodOverride = require('method-override');
const path           = require('path');

const app = express();

// ─── View Engine ───────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── Middleware ────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'supersecretchangeme',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8, httpOnly: true, secure: false } // 8 hours
}));

// Flash messages
app.use(flash());

// ─── Global locals ────────────────────────────────────────
app.use((req, res, next) => {
  res.locals.appName = 'CardCraft Pro';
  res.locals.appUrl  = process.env.APP_URL || 'http://localhost:3000';
  next();
});

// ─── Routes ───────────────────────────────────────────────
const adminRoutes = require('./routes/admin');
const cardRoutes  = require('./routes/cards');

// Home redirect
app.get('/', (req, res) => res.render('home', { title: 'CardCraft Pro' }));

// Admin panel
app.use('/admin', adminRoutes);

// Public business cards
app.use('/card', cardRoutes);

// ─── 404 ──────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page Not Found' });
});

// ─── Error handler ────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('500', { title: 'Server Error', error: err.message });
});

// ─── Start Server ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 CardCraft Pro running at http://localhost:${PORT}`);
  console.log(`📋 Admin Panel: http://localhost:${PORT}/admin/login`);
  console.log(`🎴 Sample Card: http://localhost:${PORT}/card/orgo-life-plus\n`);
});
