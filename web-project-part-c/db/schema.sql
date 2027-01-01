-- יצירת בסיס הנתונים והטבלאות של "חתונה בקליק"
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS wedding_click CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE wedding_click;

-- משתמשים רשומים
CREATE TABLE IF NOT EXISTS users (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- אירועים: לכל משתמש אירוע אחד בבעלותו
CREATE TABLE IF NOT EXISTS events (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL UNIQUE,
    event_date DATE NULL,
    guests_count INT NULL,
    regions VARCHAR(100) NULL, -- רשימה מופרדת בפסיקים, למשל: center,north
    total_budget INT NOT NULL DEFAULT 250000,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- אולמות
CREATE TABLE IF NOT EXISTS venues (
    id INT NOT NULL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(150) NOT NULL,
    region VARCHAR(50) NOT NULL,
    region_name VARCHAR(50) NOT NULL,
    style VARCHAR(50) NOT NULL,
    style_name VARCHAR(50) NOT NULL,
    min_guests INT NOT NULL,
    max_guests INT NOT NULL,
    price_per_plate INT NOT NULL,
    website VARCHAR(255) NULL,
    image VARCHAR(500) NULL
);

-- ספקים
CREATE TABLE IF NOT EXISTS suppliers (
    id INT NOT NULL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    category_name VARCHAR(50) NOT NULL,
    regions VARCHAR(100) NOT NULL, -- רשימה מופרדת בפסיקים, למשל: center,jerusalem
    description VARCHAR(500) NULL,
    price INT NOT NULL,
    price_per_plate INT NULL, -- רק לספק שהמחיר שלו תלוי במספר האורחים (קייטרינג)
    rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
    image VARCHAR(50) NULL
);

-- הבחירות השמורות של כל אירוע. בכל שורה יש אולם או ספק, לא שניהם.
-- booked_date הוא התאריך שבו האולם או הספק תפוסים עבור האירוע.
-- הערך NULL אומר שהבחירה שמורה ברשימה אבל אינה תופסת תאריך.
-- מפתחות ה-UNIQUE מונעים משני אירועים לתפוס אותו אולם או ספק באותו תאריך.
-- התאריך מופיע בהם ראשון, כי בסדר הפוך MySQL לא בדק שהאולם או הספק קיימים כשהתאריך היה NULL.
CREATE TABLE IF NOT EXISTS event_items (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    venue_id INT NULL,
    supplier_id INT NULL,
    booked_date DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_venue_date (booked_date, venue_id),
    UNIQUE KEY unique_supplier_date (booked_date, supplier_id),
    UNIQUE KEY unique_event_venue (event_id, venue_id),
    UNIQUE KEY unique_event_supplier (event_id, supplier_id),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (venue_id) REFERENCES venues(id),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
    CHECK ((venue_id IS NULL) <> (supplier_id IS NULL))
);

-- תאריכים שתפוסים מראש אצל אולמות וספקים (נתוני הדגמה)
CREATE TABLE IF NOT EXISTS blocked_dates (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    venue_id INT NULL,
    supplier_id INT NULL,
    blocked_date DATE NOT NULL,
    UNIQUE KEY unique_blocked_venue (venue_id, blocked_date),
    UNIQUE KEY unique_blocked_supplier (supplier_id, blocked_date),
    FOREIGN KEY (venue_id) REFERENCES venues(id),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
    CHECK ((venue_id IS NULL) <> (supplier_id IS NULL))
);

-- משתתפי האירוע והתפקיד של כל אחד
CREATE TABLE IF NOT EXISTS event_members (
    event_id INT NOT NULL,
    user_id INT NOT NULL,
    role ENUM('owner', 'partner', 'viewer') NOT NULL,
    PRIMARY KEY (event_id, user_id),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- הזמנות לשיתוף שעדיין לא אושרו
CREATE TABLE IF NOT EXISTS event_invites (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    email VARCHAR(150) NOT NULL,
    role ENUM('partner', 'viewer') NOT NULL,
    code VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_event_email (event_id, email),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);
