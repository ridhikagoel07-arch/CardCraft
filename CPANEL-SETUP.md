# 🚀 cPanel Deployment Guide — CardCraft Pro

This guide fixes all the errors you saw in `stderr.log` and gets you running on shared cPanel hosting.

---

## ❌ Errors Fixed by This Guide

| Error | Fix |
|---|---|
| `Cannot find module 'dotenv'` | Run `npm install` in correct directory |
| `MySQL Access denied` | Set correct DB credentials in `.env` |
| `Table 'admins' doesn't exist` | Import `schema.sql` via phpMyAdmin |
| `MemoryStore not designed for production` | Normal warning — app still works |

---

## Step-by-Step Setup

### 1. Upload Files
Upload the entire `digital-card-platform/` folder contents to your domain folder.

```
/home2/CPANELUSER/cards.yourdomain.com/
├── server.js
├── package.json
├── .env          ← create this
├── .htaccess
├── config/
├── routes/
├── views/
├── public/
└── ...
```

### 2. Create MySQL Database (cPanel → MySQL Databases)

1. Go to **cPanel → MySQL Databases**
2. Create database: `CPANELUSER_digital_card`
3. Create user: `CPANELUSER_digital_card` with a strong password
4. Add user to database with **ALL PRIVILEGES**

### 3. Import Database Schema (phpMyAdmin)

1. Open **cPanel → phpMyAdmin**
2. Select database `CPANELUSER_digital_card`
3. Click **Import** tab
4. Upload `database/schema.sql`
5. Click **Go**

**If you already have tables from v1**, use `migration-v2.sql` instead.

### 4. Create .env File

Create a file named `.env` in your root folder:

```env
PORT=3000
NODE_ENV=production
SESSION_SECRET=ChangeThisToSomethingLong_Random_123!@#

DB_HOST=localhost
DB_PORT=3306
DB_NAME=CPANELUSER_digital_card
DB_USER=CPANELUSER_digital_card
DB_PASS=YourDatabasePasswordHere

APP_URL=https://cards.yourdomain.com
MAX_FILE_SIZE_MB=10
```

> **Important**: Use your actual cPanel username format for DB_USER.
> On cPanel, database users are usually `cpanelusername_dbusername`.

### 5. Install Node.js Packages (cPanel Node.js Selector)

1. Go to **cPanel → Node.js Selector** (or Software → Setup Node.js App)
2. Click **Create Application**
3. Set:
   - **Node.js Version**: 18.x or higher
   - **Application Mode**: Production
   - **Application Root**: `cards.yourdomain.com` (your folder)
   - **Application URL**: `cards.yourdomain.com`
   - **Application Startup File**: `server.js`
4. Click **Create**
5. Click **Run NPM Install** button in the interface

OR via SSH terminal:
```bash
cd /home2/CPANELUSER/cards.yourdomain.com
source /home2/CPANELUSER/nodevenv/cards.yourdomain.com/18/bin/activate
npm install
```

### 6. Set Admin Password

The default password from `schema.sql` is `Admin@1234`.

**To change it**, run this in cPanel Terminal or SSH:
```bash
cd /home2/CPANELUSER/cards.yourdomain.com
source /home2/CPANELUSER/nodevenv/cards.yourdomain.com/18/bin/activate
node -e "
  require('bcryptjs').hash('YourNewPassword', 12).then(h => {
    console.log('UPDATE admins SET password=\\'' + h + '\\' WHERE email=\\'admin@digitalcards.com\\';');
  });
"
```

Copy the SQL output and run it in phpMyAdmin.

### 7. Start/Restart the App

In **cPanel → Node.js Selector**, click **Restart** on your app.

OR via terminal:
```bash
touch /home2/CPANELUSER/cards.yourdomain.com/tmp/restart.txt
```

---

## 🔧 Troubleshooting

### "Cannot find module 'dotenv'"
```bash
# SSH or cPanel Terminal:
cd /home2/CPANELUSER/cards.yourdomain.com
source /home2/CPANELUSER/nodevenv/cards.yourdomain.com/18/bin/activate
npm install
```

### MySQL Access Denied
- Double-check `.env` has correct `DB_USER`, `DB_PASS`, `DB_NAME`
- In cPanel, the full username is usually `cpanelusername_dbuser`
- Make sure the user has ALL PRIVILEGES on the database

### App Starts But Pages Don't Load
- Check your `.htaccess` is uploaded correctly
- In Node.js Selector, verify **Application Startup File** is `server.js`
- Check **stderr.log** in your folder for error details

### Images Not Uploading
Ensure these folders exist and are writable:
```bash
mkdir -p public/uploads/logos
mkdir -p public/uploads/gallery
mkdir -p public/uploads/gallery/bg
mkdir -p public/uploads/qr
chmod -R 755 public/uploads/
```

### Session Warning (MemoryStore)
The warning `MemoryStore is not designed for production` is **harmless** for small-scale use. It just means sessions are stored in RAM. To suppress it for production, install `express-mysql-session` (optional upgrade).

---

## 📅 Set Up Auto-Expiry Cron Job

In **cPanel → Cron Jobs**, add:

```
0 0 * * * cd /home2/CPANELUSER/cards.yourdomain.com && source /home2/CPANELUSER/nodevenv/cards.yourdomain.com/18/bin/activate && node cron/expire-cards.js >> /home2/CPANELUSER/logs/cardcron.log 2>&1
```

This runs every day at midnight and auto-expires cards past their expiry date.

---

## 🌐 Your Live URLs

| Page | URL |
|---|---|
| Homepage | `https://cards.yourdomain.com/` |
| Admin Login | `https://cards.yourdomain.com/admin/login` |
| Sample Card | `https://cards.yourdomain.com/card/orgo-life-plus` |

---

## 🔐 Default Admin Login

| Field | Value |
|---|---|
| Email | `admin@digitalcards.com` |
| Password | `Admin@1234` |

**Change this immediately after first login!**
