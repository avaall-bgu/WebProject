const crypto = require('node:crypto');

const HASH_LENGTH = 64;

// הסיסמה עצמה לא נשמרת, אלא תוצאת חישוב חד-כיווני שלה (hash).
// ה-salt הוא טקסט אקראי שגורם לכך שלשתי סיסמאות זהות יהיה hash שונה
function hashPassword(password, callback) {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, HASH_LENGTH, (err, hash) => {
        if (err) return callback(err);
        callback(null, `${salt}:${hash.toString('hex')}`);
    });
}

// מחשב את ה-hash של הסיסמה שהוקלדה ומשווה אותו לזה ששמור
function checkPassword(password, savedHash, callback) {
    const [salt, hash] = savedHash.split(':');
    crypto.scrypt(password, salt, HASH_LENGTH, (err, typedHash) => {
        if (err) return callback(err);
        callback(null, crypto.timingSafeEqual(typedHash, Buffer.from(hash, 'hex')));
    });
}

module.exports = { hashPassword, checkPassword };
