// פרטי החיבור נקראים מקובץ .env, כדי שהסיסמה לא תופיע בקוד
module.exports = {
    HOST: process.env.DB_HOST || 'localhost',
    PORT: process.env.DB_PORT || 3306,
    USER: process.env.DB_USER,
    PASSWORD: process.env.DB_PASSWORD,
    DB: 'wedding_click',
    // נדרש לשיטת ההזדהות של MySQL 8 ומעלה. מתאים לבסיס נתונים שפועל על אותו מחשב
    ALLOW_KEY: true
};
