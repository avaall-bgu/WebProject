const sql = require('../db/db.js');
const { freeOnDateCondition } = require('../db/availability.js');
const { readSupplierSearch } = require('../validation/search.validation.js');

// מחיר הקייטרינג תלוי במספר האורחים. אם אין מחיר למנה או מספר אורחים, משתמשים במחיר הקבוע
const PRICE = 'COALESCE(price_per_plate * ?, price)';

// מוסיף לשאילתה רק את התנאים שהמשתמש ביקש
function buildSupplierConditions(filters, userId) {
    const conditions = [];
    const params = [];

    if (filters.categories.length > 0) {
        conditions.push('FIND_IN_SET(category, ?)');
        params.push(filters.categories.join(','));
    }
    if (filters.regions.length > 0) {
        // ספק יכול לפעול בכמה אזורים, ומספיק שאחד מהם נבחר
        const anyRegion = filters.regions.map(() => 'FIND_IN_SET(?, regions)').join(' OR ');
        conditions.push(`(${anyRegion})`);
        params.push(...filters.regions);
    }
    if (filters.minPrice !== null) {
        conditions.push(`${PRICE} >= ?`);
        params.push(filters.guests, filters.minPrice);
    }
    if (filters.maxPrice !== null) {
        conditions.push(`${PRICE} <= ?`);
        params.push(filters.guests, filters.maxPrice);
    }
    if (filters.date !== null) {
        conditions.push(freeOnDateCondition('supplier_id', 'suppliers.id'));
        params.push(filters.date, filters.date, userId);
    }
    return { conditions, params };
}

function searchSuppliers(req, res, next) {
    const { problem, filters } = readSupplierSearch(req.query);
    if (problem) return res.status(400).json(problem);

    const { conditions, params } = buildSupplierConditions(filters, req.userId);
    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const query = `
        SELECT id, name, category, category_name AS categoryName, regions, description,
               price_per_plate AS pricePerPlate, ${PRICE} AS estimatedPrice, rating, image
        FROM suppliers
        ${where}
        ORDER BY category, id`;

    sql.execute(query, [filters.guests, ...params], (err, rows) => {
        if (err) return next(err);
        // האזורים שמורים כטקסט אחד, והדף מקבל אותם כמערך
        res.json(rows.map(supplier => ({ ...supplier, regions: supplier.regions.split(',') })));
    });
}

module.exports = { searchSuppliers };
