-- שימוש במסד הנתונים של הפרויקט
CREATE DATABASE IF NOT EXISTS wedding_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE wedding_app;

-- 1. טבלת משתמשים
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. טבלת אירועים (אירוע אחד לכל משתמש)
CREATE TABLE IF NOT EXISTS events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    event_date DATE NULL,
    guests_count INT NULL,
    regions VARCHAR(100) NULL, -- למשל: "center,north"
    total_budget INT NOT NULL DEFAULT 250000,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. טבלת אולמות
CREATE TABLE IF NOT EXISTS venues (
    id INT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(150) NOT NULL,
    region VARCHAR(50) NOT NULL,
    region_name VARCHAR(50) NOT NULL,
    style VARCHAR(50) NOT NULL,
    style_name VARCHAR(50) NOT NULL,
    min_guests INT NOT NULL,
    max_guests INT NOT NULL,
    price_per_plate INT NOT NULL,
    website VARCHAR(255),
    image VARCHAR(500)
);

-- 4. טבלת ספקים
CREATE TABLE IF NOT EXISTS suppliers (
    id INT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    category_name VARCHAR(50) NOT NULL,
    regions VARCHAR(150) NOT NULL, -- למשל: "center,jerusalem"
    description TEXT,
    price INT NOT NULL,
    price_per_plate INT NULL,
    rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
    image VARCHAR(50)
);

-- 5. טבלת פריטים שנשמרו לאירוע (משמשת גם לבדיקת זמינות מול כל המשתמשים!)
CREATE TABLE IF NOT EXISTS event_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    item_type ENUM('venue', 'supplier') NOT NULL,
    item_id INT NOT NULL,
    category_name VARCHAR(50) NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    details VARCHAR(255),
    price INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- 6. טבלת תאריכים תפוסים מראש (לצורך הדגמה)
CREATE TABLE IF NOT EXISTS demo_booked_dates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_type ENUM('venue', 'supplier') NOT NULL,
    item_id INT NOT NULL,
    booked_date DATE NOT NULL
);

-- ==========================================
-- הכנסת נתוני הדגמה (אולמות וספקים)
-- ==========================================
INSERT IGNORE INTO venues (id, name, location, region, region_name, style, style_name, min_guests, max_guests, price_per_plate, website, image) VALUES
(1, 'גן אירועים EDEN', 'קיבוץ ניר אליהו, השרון', 'center', 'מרכז', 'garden', 'גן אירועים', 200, 600, 320, 'https://www.gan-eden.co.il/en/front-page/', 'https://www.gan-eden.co.il/wp-content/uploads/2022/06/ShacharDrori_5.jpg'),
(2, 'יקב תל שיפון', 'קיבוץ אורטל, רמת הגולן', 'north', 'צפון', 'nature', 'טבע', 150, 450, 280, 'https://www.telshifonwinery.co.il/en/weddings', 'https://static.wixstatic.com/media/25d4e0_a68c1a1a0aeb4fa98a3abecc30fede61~mv2.jpg'),
(3, 'מוזיאון ידידי ציון', 'ירושלים', 'jerusalem', 'ירושלים', 'hall', 'אולם', 250, 800, 350, 'https://fozmuseum.com/unique-events/', 'https://fozmuseum.com/wp-content/uploads/2023/01/3-7-1024x796.jpg'),
(4, 'בארותיים', 'עזוז, הנגב', 'south', 'דרום', 'nature', 'טבע', 100, 400, 250, 'https://beerotayim.co.il/en/weddings-page/', 'https://beerotayim.co.il/wp-content/uploads/395836480f1834310d741258c6b0c64a.jpg'),
(5, 'גלריית דובנוב', 'תל אביב', 'center', 'מרכז', 'hall', 'אולם', 250, 900, 340, 'https://www.dubnovgallery.co.il/?lang=en', 'https://www.dubnovgallery.co.il/wp-content/uploads/2026/02/Venue5-1.jpg'),
(6, 'Gallery Event', 'כפר ויתקין, השרון', 'center', 'מרכז', 'hall', 'אולם', 40, 150, 400, 'https://gallery-event.co.il/en/home-page/', 'https://gallery-event.co.il/img/gallery/gal_1784709939_3563.webp');

INSERT IGNORE INTO suppliers (id, name, category, category_name, regions, description, price, price_per_plate, rating, image) VALUES
(101, 'סטודיו פלאש - צילום', 'photography', 'צלם', 'center,jerusalem', 'צילום תדמית וחתונות בסגנון דוקומנטרי, כולל אלבום דיגיטלי.', 12000, NULL, 4.9, '📷'),
(105, 'עדי לוי - צילום וידאו', 'photography', 'צלם', 'north,center', 'צלם וידאו וסטילס, עם סרטון תקציר קצר ביום שאחרי האירוע.', 9000, NULL, 4.6, '🎥'),
(102, 'DJ מקסימום - מוזיקה', 'dj', 'DJ', 'center,south,jerusalem', 'תקליטן לחתונות, מוזיקה ישראלית ובינלאומית וציוד הגברה מלא.', 6500, NULL, 4.8, '🎧'),
(106, 'להקת גרוב - מוזיקה חיה', 'dj', 'DJ', 'north,center', 'להקה בת חמישה נגנים עם רפרטואר מזרחי ולועזי לאורך כל הערב.', 14000, NULL, 4.7, '🎷'),
(103, 'עיצובי פרחים שלזנגר', 'design', 'עיצוב אירועים', 'center,north,jerusalem,south', 'עיצוב חופה, שולחנות וכניסה בפרחים טריים לפי קונספט שנבחר יחד.', 8500, NULL, 4.7, '💐'),
(104, 'קייטרינג טעמים מענגים', 'catering', 'קייטרינג', 'center,south', 'תפריט בשרי עם תוספות עונתיות, כולל צוות הגשה.', 25000, 110, 5.0, '🍽️');

-- תאריכים תפוסים לדוגמה
INSERT IGNORE INTO demo_booked_dates (item_type, item_id, booked_date) VALUES
('venue', 1, '2026-12-25'),
('venue', 1, '2027-01-15'),
('venue', 2, '2027-02-10'),
('venue', 3, '2026-12-31'),
('supplier', 101, '2026-12-25');

-- משתמש הדגמה
INSERT IGNORE INTO users (id, full_name, email, password) VALUES
(1, 'משתמש הדגמה', 'demo@wedding.com', '123456');

INSERT IGNORE INTO events (user_id, total_budget) VALUES (1, 250000);