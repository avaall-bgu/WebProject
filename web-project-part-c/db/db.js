// Git Bash: export DB_USER=root
// read -s -p "MySQL password: " DB_PASSWORD
// export DB_PASSWORD

const mysql = require('mysql2');
const dbConfig = require('./db.config.js');

const connection = mysql.createConnection({
  host: dbConfig.HOST,
  user: dbConfig.USER,
  password: dbConfig.PASSWORD,
  database: dbConfig.DB,
  allowPublicKeyRetrieval: true
});

connection.connect(error => {
  if (error) throw error;
  console.log('Connected to MySQL');
});
module.exports = connection;