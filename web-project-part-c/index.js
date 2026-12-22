require('dotenv').config();
const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// חיבור למסד הנתונים
const sql = require('./db/db.js');

// חיבור נתיבי השרת (Routes)
app.use('/api/auth', require('./routes/auth.routes.js'));
app.use('/api/venues', require('./routes/venues.routes.js'));
app.use('/api/suppliers', require('./routes/suppliers.routes.js'));
app.use('/api/event', require('./routes/event.routes.js'));

// Route בדיקה
app.get('/api/health', (req, res) => {
    sql.query('SELECT 1 AS ok', (err) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json({ status: 'Server and DB are running' });
    });
});

app.listen(port, () => {
    console.log('Listening on port ' + port);
});