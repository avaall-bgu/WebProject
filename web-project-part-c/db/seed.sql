-- נתוני הדגמה. אפשר להריץ שוב: רשומות שכבר קיימות לא יוכנסו פעם נוספת.
-- האולמות אמיתיים (שם, מיקום, אתר ותמונה). המחירים, הקיבולת והתאריכים התפוסים הם להדגמה בלבד.
SET NAMES utf8mb4;
USE wedding_click;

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

INSERT IGNORE INTO blocked_dates (venue_id, supplier_id, blocked_date) VALUES
(1, NULL, '2027-01-15'),
(2, NULL, '2027-02-10'),
(5, NULL, '2027-03-18'),
(4, NULL, '2027-05-20'),
(NULL, 101, '2027-02-10'),
(NULL, 102, '2027-03-18'),
(NULL, 104, '2027-05-20');

-- משתמש הדגמה. הסיסמה היא 123456, ונשמר רק ה-hash שלה
INSERT IGNORE INTO users (full_name, email, password_hash) VALUES
('משתמש הדגמה', 'demo@wedding.com', 'd603e0b3a2fa96f7732ba418e2ee8c71:cf0f96816bc2b138cbcc3205a660becf5c7e5de1062d6932f221b6127e4cedbe00e34e01d999759bc75d8c8495e07cc6ef823c4801ddb15284cfd5ffdfa16db8');
