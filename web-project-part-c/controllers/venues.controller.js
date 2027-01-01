const sql = require('../db/db.js');
const { freeOnDateCondition } = require('../db/availability.js');
const { readVenueSearch } = require('../validation/search.validation.js');

// מוסיף לשאילתה רק את התנאים שהמשתמש ביקש
function buildVenueConditions(filters, userId) {
    const conditions = [];
    const params = [];

    if (filters.guests !== null) {
        conditions.push('? BETWEEN min_guests AND max_guests');
        params.push(filters.guests);
    }
    if (filters.maxBudget !== null) {
        conditions.push('price_per_plate * ? <= ?');
        params.push(filters.guests, filters.maxBudget);
    }
    if (filters.regions.length > 0) {
        // FIND_IN_SET מחפש ערך ברשימה מופרדת בפסיקים
        conditions.push('FIND_IN_SET(region, ?)');
        params.push(filters.regions.join(','));
    }
    if (filters.styles.length > 0) {
        conditions.push('FIND_IN_SET(style, ?)');
        params.push(filters.styles.join(','));
    }
    if (filters.date !== null) {
        conditions.push(freeOnDateCondition('venue_id', 'venues.id'));
        params.push(filters.date, filters.date, userId);
    }
    return { conditions, params };
}

function searchVenues(req, res, next) {
    const { problem, filters } = readVenueSearch(req.query);
    if (problem) return res.status(400).json(problem);

    const { conditions, params } = buildVenueConditions(filters, req.userId);
    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    // בלי מספר אורחים העלות המשוערת היא NULL
    const query = `
        SELECT id, name, location, region_name AS regionName, style_name AS styleName,
               min_guests AS minGuests, max_guests AS maxGuests, price_per_plate AS pricePerPlate,
               price_per_plate * ? AS estimatedCost, website, image
        FROM venues
        ${where}
        ORDER BY price_per_plate`;

    sql.execute(query, [filters.guests, ...params], (err, rows) => {
        if (err) return next(err);
        res.json(rows);
    });
}

module.exports = { searchVenues };
