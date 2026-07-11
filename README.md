# 🎴 CardCraft Pro — Virtual Digital Business Card Platform

CardCraft Pro is a full-stack web application for creating and managing digital business cards. It provides an admin dashboard for card management and generates shareable public profile pages with QR codes, contact downloads, and basic analytics.

---

## 📸 Screenshots

| Public Card | Admin Login |
|---|---|
| ![Public digital business card](docs/screenshots/public_card.png) | ![Admin login screen](docs/screenshots/admin_login.png) |

| Admin Dashboard | Cards Management |
|---|---|
| ![Admin dashboard](docs/screenshots/admin_dashboard.png) | ![Cards list](docs/screenshots/admin_cards.png) |

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- MySQL 8.0+
- npm

### 1. Clone / Extract the project
```bash
cd digital-card-platform
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment
```bash
cp .env.example .env
# Edit .env with your MySQL credentials and desired settings
```

### 4. Create MySQL database
```bash
mysql -u root -p < database/schema.sql
```
This creates the database, all tables, and inserts sample data (3 cards, 1 admin).

### 5. Set admin password
The sample admin password in the SQL file is `password` (bcrypt hashed).  
**For production**, generate a proper hash:
```bash
node -e "const b=require('bcryptjs'); b.hash('YourPassword',12).then(h=>console.log(h));"
# Then update: UPDATE admins SET password='$2b$12$...' WHERE email='admin@digitalcards.com';
```

### 6. Start the server
```bash
npm start
# or for development with auto-reload:
npm run dev
```

### 7. Open in browser
| Page | URL |
|---|---|
| Admin Login | http://localhost:3000/admin/login |
| Admin Dashboard | http://localhost:3000/admin/dashboard |
| Sample Card 1 | http://localhost:3000/card/orgo-life-plus |
| Sample Card 2 | http://localhost:3000/card/nexatech-solutions |
| Expired Card | http://localhost:3000/card/classic-boutique |

---

## 📁 Folder Structure

```
digital-card-platform/
├── server.js              # Express app entry point
├── package.json
├── .env.example           # Environment template
├── config/
│   └── db.js              # MySQL connection pool
├── middleware/
│   ├── auth.js            # Session auth guard
│   └── upload.js          # Multer file upload
├── routes/
│   ├── admin.js           # All admin routes (CRUD)
│   └── cards.js           # Public card view route
├── views/
│   ├── admin/
│   │   ├── login.ejs      # Admin login page
│   │   ├── dashboard.ejs  # Dashboard with stats
│   │   ├── cards.ejs      # Card list with filters
│   │   └── card-form.ejs  # Add/Edit card form
│   ├── cards/
│   │   ├── view.ejs       # Premium public card view
│   │   ├── expired.ejs    # Expired card message
│   │   └── inactive.ejs   # Inactive card message
│   ├── partials/
│   │   ├── admin-header.ejs
│   │   └── admin-footer.ejs
│   ├── 404.ejs
│   └── 500.ejs
├── public/
│   ├── css/admin.css      # Admin panel styles
│   ├── js/admin.js        # Admin panel JS
│   └── uploads/           # File storage
│       ├── logos/         # Business logos
│       ├── gallery/       # Gallery images
│       └── qr/            # QR code PNGs
├── database/
│   └── schema.sql         # Full DB schema + sample data
└── cron/
    └── expire-cards.js    # Auto-expire runner
```

---
## Architecture
Client (Browser)
       │
       ▼
Express Server
       │
       ▼
Route Handlers
       │
       ▼
MySQL Database

---

## 🔐 Admin Credentials (Sample)
| Field | Value |
|---|---|
| Email | admin@digitalcards.com |
| Password | password |

> These are shown on the login page automatically in development (`NODE_ENV=development`). They're hidden when `NODE_ENV=production`. **Change this password before deploying anywhere public** — see step 5 above.

---

## ✨ Features

### Public Business Card Page
- **URL**: `/card/{slug}` (SEO-friendly)
- Modern responsive UI with animated gradient background
- Business logo, name, tagline, about section
- One-tap Call / WhatsApp / Email / Save Contact buttons
- Products & Services grid
- Photo gallery with lightbox
- Social media links
- QR code (auto-generated)
- Share button (Web Share API + fallback)
- Download contact as VCF
- View counter
- Fully mobile responsive

### Admin Panel
- Secure login with bcrypt password hashing
- Dashboard statistics (total/active/inactive/expired/views)
- Full CRUD for business cards
- Search and filter by name, email, status
- Set expiry date per card
- Upload logo and gallery images
- Custom theme & accent colors
- Social media link manager (add/remove)
- Services/Products manager
- Delete gallery images individually
- Auto QR code generation on card creation

### Auto Expiry
- Cards auto-expire at midnight after their expiry date
- Manual cron trigger: `npm run cron`
- System cron (daily): `0 0 * * * node /path/to/cron/expire-cards.js`
- Expired cards show a friendly "Card Expired" message

---
## License

MIT License
---

## 🗄️ Database Tables
| Table | Purpose |
|---|---|
| `admins` | Admin user accounts |
| `business_cards` | Main card data (slug, colors, expiry, status) |
| `card_gallery` | Gallery images per card |
| `social_links` | Social media links per card |
| `services` | Products/services per card |
| `qr_codes` | Generated QR code paths |
| `card_views` | Analytics — individual view records |

---

## 🔒 Security Features
- bcrypt password hashing (cost factor 12)
- Session-based authentication (express-session)
- SQL injection protection (parameterized queries via mysql2)
- File type validation (images only)
- File size limit (5MB, configurable)
- Input sanitization on all forms
- Session cookie httpOnly flag

---

## 🌐 Deployment Tips

### Nginx reverse proxy
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    location /uploads/ {
        alias /path/to/app/public/uploads/;
        expires 30d;
    }
}
```

### PM2 process manager
```bash
npm install -g pm2
pm2 start server.js --name cardcraft-pro
pm2 save && pm2 startup
```

### Cron (daily expiry check)
```bash
crontab -e
# Add:
0 0 * * * node /var/www/digital-card-platform/cron/expire-cards.js >> /var/log/cardcraft-cron.log 2>&1
```

---

## 📝 Sample Card URLs
After setup, these cards work out of the box:
- http://localhost:3000/card/orgo-life-plus — Active, organic brand
- http://localhost:3000/card/nexatech-solutions — Active, tech agency
- http://localhost:3000/card/classic-boutique — Expired demo

---
## Learning Outcomes

- Designed RESTful APIs using Express.js
- Implemented session-based authentication
- Integrated MySQL using connection pooling
- Built CRUD operations with file uploads
- Managed environment variables securely

## Author

Developed by <ridhika goel>

Tech Stack: Node.js, Express.js, MySQL, EJS, JavaScript
