require('dotenv').config({ quiet: true });
const path = require('node:path');
const express = require('express');
const health = require('./controllers/health.controller.js');
const { handleUnknownRoute, handleErrors } = require('./middleware/errors.js');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/api/health', health.checkHealth);

// חייבים להופיע אחרי כל ה-Routes
app.use('/api', handleUnknownRoute);
app.use(handleErrors);

app.listen(port, () => {
    console.log(`Listening on http://localhost:${port}`);
});
