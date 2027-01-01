require('dotenv').config({ quiet: true });
const path = require('node:path');
const express = require('express');
const cookieParser = require('cookie-parser');
const auth = require('./controllers/auth.controller.js');
const event = require('./controllers/event.controller.js');
const health = require('./controllers/health.controller.js');
const items = require('./controllers/items.controller.js');
const sharing = require('./controllers/sharing.controller.js');
const suppliers = require('./controllers/suppliers.controller.js');
const venues = require('./controllers/venues.controller.js');
const { identifyUser } = require('./middleware/auth.js');
const { loadMyEvent, requireEditor, requireOwner } = require('./middleware/event.js');
const { handleUnknownRoute, handleErrors } = require('./middleware/errors.js');

if (!process.env.COOKIE_SECRET) {
    console.error('COOKIE_SECRET is missing in the .env file. See README.md');
    process.exit(1);
}

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser(process.env.COOKIE_SECRET));
app.use(identifyUser);
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/api/health', health.checkHealth);

app.post('/api/auth/register', auth.register);
app.post('/api/auth/login', auth.login);
app.post('/api/auth/logout', auth.logout);
app.get('/api/auth/me', auth.getCurrentUser);

app.get('/api/venues', venues.searchVenues);
app.get('/api/suppliers', suppliers.searchSuppliers);

app.get('/api/event', loadMyEvent, event.getEvent);
app.put('/api/event', loadMyEvent, requireEditor, event.updateEvent);
app.post('/api/event/items', loadMyEvent, requireEditor, items.saveItem);
app.delete('/api/event/items/:id', loadMyEvent, requireEditor, items.removeItem);

app.get('/api/event/members', loadMyEvent, sharing.getMembers);
app.delete('/api/event/members/:id', loadMyEvent, sharing.removeMember);
app.post('/api/event/invites', loadMyEvent, requireOwner, sharing.createInvite);
app.delete('/api/event/invites/:id', loadMyEvent, requireOwner, sharing.cancelInvite);
app.get('/api/invites/:code', sharing.getInvite);
app.post('/api/invites/:code/accept', sharing.acceptInvite);

// חייבים להופיע אחרי כל ה-Routes
app.use('/api', handleUnknownRoute);
app.use(handleErrors);

app.listen(port, () => {
    console.log(`Listening on http://localhost:${port}`);
});
