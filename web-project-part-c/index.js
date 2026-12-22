require('dotenv').config();
const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// הגשת כל קובצי צד הלקוח מתיקיית public
app.use(express.static('public'));

const sql = require('./db.js');

// Route בדיקה זמני שהשרת וחיבור ה-DB עובדים
app.get('/api/health', (req, res) => {
  sql.query('SELECT 1 AS ok', (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ status: 'Server and DB are running' });
  });
});

app.listen(port, () => {
  console.log('Listening on port ' + port);
});