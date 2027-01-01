const mysql = require('mysql2');
const dbConfig = require('./db.config.js');

const connection = mysql.createConnection({
    host: dbConfig.HOST,
    port: dbConfig.PORT,
    user: dbConfig.USER,
    password: dbConfig.PASSWORD,
    allowPublicKeyRetrieval: dbConfig.ALLOW_KEY,
    database: dbConfig.DB,
    // תאריכים מתקבלים כטקסט (2027-06-14), כדי שהמרה בין אזורי זמן לא תזיז אותם ביום
    dateStrings: true
});

connection.connect(error => {
    if (error) {
        console.error('Could not connect to MySQL:', error.message);
        console.error('Check the .env file, and run "npm run setup-db" if the database was not created yet.');
        process.exit(1);
    }
    console.log('Connected to MySQL');
});

module.exports = connection;
