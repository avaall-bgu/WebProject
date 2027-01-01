// יוצר את בסיס הנתונים, הטבלאות ונתוני ההדגמה. הרצה: npm run setup-db
require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2');
const dbConfig = require('./db.config.js');

const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');

const connection = mysql.createConnection({
    host: dbConfig.HOST,
    port: dbConfig.PORT,
    user: dbConfig.USER,
    password: dbConfig.PASSWORD,
    allowPublicKeyRetrieval: dbConfig.ALLOW_KEY,
    multipleStatements: true // כל קובץ SQL מכיל כמה פקודות
});

connection.connect((connectError) => {
    if (connectError) {
        console.error('Could not connect to MySQL:', connectError.message);
        console.error('Check the details in the .env file.');
        process.exit(1);
    }

    connection.query(schema + seed, (err) => {
        if (err) {
            console.error('Database setup failed:', err.message);
            process.exitCode = 1;
        } else {
            console.log('The database is ready');
        }
        connection.end();
    });
});
