// בודק אם בחירה שמורה מתאימה לפרטי האירוע, ומחזיר את רשימת הבעיות.
// פרט שלא הוגדר עדיין לא יוצר בעיה
function findProblems(item, { guestsCount, regions }, isDateOk) {
    const problems = [];
    if (!isDateOk) problems.push('date');

    const isVenue = item.type === 'venue';
    if (isVenue && guestsCount && (guestsCount < item.minGuests || guestsCount > item.maxGuests)) {
        problems.push('guests');
    }
    if (regions && regions.length > 0 && !item.regions.some(region => regions.includes(region))) {
        problems.push('regions');
    }
    return problems;
}

module.exports = { findProblems };
