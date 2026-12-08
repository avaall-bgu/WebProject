/* ==========================================
   שכבת הנתונים (Data Layer)
   מכילה את נתוני האולמות, הספקים, זמינות תאריכים וניהול האירוע
   ========================================== */

function safeJsonParse(rawString, fallbackValue) {
    if (!rawString) return fallbackValue;
    try {
        return JSON.parse(rawString);
    } catch (e) {
        return fallbackValue;
    }
}

/* פונקציית עזר ליצירת תאריך עתידי יחסי (לצורך בדיקה והדגמה נוחה) */
function getRelativeDateString(daysFromToday) {
    const d = new Date();
    d.setDate(d.getDate() + daysFromToday);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

const DEMO_BOOKED_SOON = getRelativeDateString(14); // תאריך תפוס בעוד שבועיים מהיום
const DEMO_BOOKED_NEXT_MONTH = getRelativeDateString(30); // תאריך תפוס בעוד חודש מהיום

/* האולמות אמיתיים (שם, מיקום, אתר ותמונה מהאתר שלהם).
   מחיר למנה, קיבולת ותאריכים תפוסים הם נתוני הדגמה בלבד. */
const VENUES_DATA = [
    {
        id: 1,
        name: "גן אירועים EDEN",
        location: "קיבוץ ניר אליהו, השרון",
        region: "center",
        regionName: "מרכז",
        style: "garden",
        styleName: "גן אירועים",
        minGuests: 200,
        maxGuests: 600,
        pricePerPlate: 320,
        bookedDates: [DEMO_BOOKED_SOON, "2026-12-25", "2027-01-15"],
        website: "https://www.gan-eden.co.il/en/front-page/",
        image: "https://www.gan-eden.co.il/wp-content/uploads/2022/06/ShacharDrori_5.jpg"
    },
    {
        id: 2,
        name: "יקב תל שיפון",
        location: "קיבוץ אורטל, רמת הגולן",
        region: "north",
        regionName: "צפון",
        style: "nature",
        styleName: "טבע",
        minGuests: 150,
        maxGuests: 450,
        pricePerPlate: 280,
        bookedDates: [DEMO_BOOKED_NEXT_MONTH, "2027-02-10"],
        website: "https://www.telshifonwinery.co.il/en/weddings",
        image: "https://static.wixstatic.com/media/25d4e0_a68c1a1a0aeb4fa98a3abecc30fede61~mv2.jpg"
    },
    {
        id: 3,
        name: "מוזיאון ידידי ציון",
        location: "ירושלים",
        region: "jerusalem",
        regionName: "ירושלים",
        style: "hall",
        styleName: "אולם",
        minGuests: 250,
        maxGuests: 800,
        pricePerPlate: 350,
        bookedDates: ["2026-12-31"],
        website: "https://fozmuseum.com/unique-events/",
        image: "https://fozmuseum.com/wp-content/uploads/2023/01/3-7-1024x796.jpg"
    },
    {
        id: 4,
        name: "בארותיים",
        location: "עזוז, הנגב",
        region: "south",
        regionName: "דרום",
        style: "nature",
        styleName: "טבע",
        minGuests: 100,
        maxGuests: 400,
        pricePerPlate: 250,
        bookedDates: [DEMO_BOOKED_SOON],
        website: "https://beerotayim.co.il/en/weddings-page/",
        image: "https://beerotayim.co.il/wp-content/uploads/395836480f1834310d741258c6b0c64a.jpg"
    },
    {
        id: 5,
        name: "גלריית דובנוב",
        location: "תל אביב",
        region: "center",
        regionName: "מרכז",
        style: "hall",
        styleName: "אולם",
        minGuests: 250,
        maxGuests: 900,
        pricePerPlate: 340,
        bookedDates: [DEMO_BOOKED_NEXT_MONTH],
        website: "https://www.dubnovgallery.co.il/?lang=en",
        image: "https://www.dubnovgallery.co.il/wp-content/uploads/2026/02/Venue5-1.jpg"
    },
    {
        id: 6,
        name: "Gallery Event",
        location: "כפר ויתקין, השרון",
        region: "center",
        regionName: "מרכז",
        style: "hall",
        styleName: "אולם",
        minGuests: 40,
        maxGuests: 150,
        pricePerPlate: 400,
        bookedDates: [],
        website: "https://gallery-event.co.il/en/home-page/",
        image: "https://gallery-event.co.il/img/gallery/gal_1784709939_3563.webp"
    }
];

/* ספקים: הנתונים (שמות, אזורי פעילות, תיאורים ומחירים) הם נתוני הדגמה */
const SUPPLIERS_DATA = [
    {
        id: 101,
        name: "סטודיו פלאש - צילום",
        category: "photography",
        categoryName: "צלם",
        regions: ["center", "jerusalem"],
        description: "צילום תדמית וחתונות בסגנון דוקומנטרי, כולל אלבום דיגיטלי.",
        price: 12000,
        rating: 4.9,
        bookedDates: [DEMO_BOOKED_SOON, "2026-12-25"],
        image: "📷"
    },
    {
        id: 105,
        name: "עדי לוי - צילום וידאו",
        category: "photography",
        categoryName: "צלם",
        regions: ["north", "center"],
        description: "צלם וידאו וסטילס, עם סרטון תקציר קצר ביום שאחרי האירוע.",
        price: 9000,
        rating: 4.6,
        bookedDates: [],
        image: "🎥"
    },
    {
        id: 102,
        name: "DJ מקסימום - מוזיקה",
        category: "dj",
        categoryName: "DJ",
        regions: ["center", "south", "jerusalem"],
        description: "תקליטן לחתונות, מוזיקה ישראלית ובינלאומית וציוד הגברה מלא.",
        price: 6500,
        rating: 4.8,
        bookedDates: [DEMO_BOOKED_NEXT_MONTH],
        image: "🎧"
    },
    {
        id: 106,
        name: "להקת גרוב - מוזיקה חיה",
        category: "dj",
        categoryName: "DJ",
        regions: ["north", "center"],
        description: "להקה בת חמישה נגנים עם רפרטואר מזרחי ולועזי לאורך כל הערב.",
        price: 14000,
        rating: 4.7,
        bookedDates: [],
        image: "🎷"
    },
    {
        id: 103,
        name: "עיצובי פרחים שלזנגר",
        category: "design",
        categoryName: "עיצוב אירועים",
        regions: ["center", "north", "jerusalem", "south"],
        description: "עיצוב חופה, שולחנות וכניסה בפרחים טריים לפי קונספט שנבחר יחד.",
        price: 8500,
        rating: 4.7,
        bookedDates: [],
        image: "💐"
    },
    {
        id: 104,
        name: "קייטרינג טעמים מענגים",
        category: "catering",
        categoryName: "קייטרינג",
        regions: ["center", "south"],
        description: "תפריט בשרי עם תוספות עונתיות, כולל צוות הגשה.",
        price: 25000,
        pricePerPlate: 110,
        rating: 5.0,
        bookedDates: [DEMO_BOOKED_SOON],
        image: "🍽️"
    }
];

/* ==========================================
   פונקציות עזר לבדיקת זמינות, קיבולת וניהול נתונים ב-localStorage
   ========================================== */

const STORAGE_KEYS = {
    EVENT_ITEMS: "wedding_click_event_items",
    EVENT_DATE: "wedding_click_event_date",
    EVENT_GUESTS: "wedding_click_event_guests",
    EVENT_REGIONS: "wedding_click_event_regions",
    TOTAL_BUDGET: "wedding_click_total_budget",
    CURRENT_USER: "wedding_click_current_user",
    REGISTERED_USERS: "wedding_click_registered_users",
    PENDING_SAVE: "wedding_click_pending_save"
};

// כל משתמש מקבל אירוע משלו: מוסיפים את המייל שלו לשם המפתח
function eventKey(baseKey) {
    const user = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER), null);
    return (user && user.email) ? `${baseKey}_${user.email}` : baseKey;
}

function isItemAvailableOnDate(type, id, dateStr) {
    if (!dateStr) return true;
    const sourceList = type === "venue" ? VENUES_DATA : SUPPLIERS_DATA;
    const found = sourceList.find(item => item.id === id);
    if (!found || !Array.isArray(found.bookedDates)) return true;
    return !found.bookedDates.includes(dateStr);
}

/* בודק האם אולם מתאים לכמות האורחים המבוקשת */
function isItemCompatibleWithGuests(type, id, guestsCount) {
    if (!guestsCount || type !== "venue") return true;
    const venue = VENUES_DATA.find(v => v.id === id);
    if (!venue) return true;
    return guestsCount >= venue.minGuests && guestsCount <= venue.maxGuests;
}

const REGION_NAMES = {
    north: "צפון",
    center: "מרכז",
    jerusalem: "ירושלים",
    south: "דרום"
};

/* בודק האם אולם או ספק פועלים באחד מאזורי האירוע (ספק יכול לפעול במספר אזורים) */
function isItemInRegions(type, id, regions) {
    if (!Array.isArray(regions) || regions.length === 0) return true;
    const sourceList = type === "venue" ? VENUES_DATA : SUPPLIERS_DATA;
    const found = sourceList.find(item => item.id === id);
    if (!found) return true;
    if (type === "venue") return regions.includes(found.region);
    if (!Array.isArray(found.regions)) return true;
    return found.regions.some(r => regions.includes(r));
}

function getSavedEventRegions() {
    const parsed = safeJsonParse(localStorage.getItem(eventKey(STORAGE_KEYS.EVENT_REGIONS)), []);
    return Array.isArray(parsed) ? parsed.filter(r => REGION_NAMES[r]) : [];
}

function setSavedEventRegions(regions) {
    if (!Array.isArray(regions) || regions.length === 0) return;
    localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_REGIONS), JSON.stringify(regions));
}

function getSavedEventDate() {
    return localStorage.getItem(eventKey(STORAGE_KEYS.EVENT_DATE)) || "";
}

function setSavedEventDate(dateStr) {
    if (dateStr) {
        localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_DATE), dateStr);
    }
}

function getSavedEventGuests() {
    const val = localStorage.getItem(eventKey(STORAGE_KEYS.EVENT_GUESTS));
    return val ? parseInt(val, 10) : null;
}

/* מעדכן את מספר האורחים ומחשב מחדש אוטומטית עלויות של אולם וספקים שתלויים בכמות אורחים (כמו קייטרינג) */
function setSavedEventGuests(guestsCount) {
    if (!guestsCount || guestsCount <= 0) return;
    localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_GUESTS), String(guestsCount));

    const items = getSavedEventItems();
    if (items.length === 0) return;

    const updatedItems = items.map(item => {
        if (item.type === "venue") {
            const venue = VENUES_DATA.find(v => v.id === item.id);
            if (venue) {
                return {
                    ...item,
                    details: `${guestsCount} אורחים (₪${venue.pricePerPlate} למנה)`,
                    price: venue.pricePerPlate * guestsCount
                };
            }
        } else if (item.type === "supplier") {
            const supplier = SUPPLIERS_DATA.find(s => s.id === item.id);
            if (supplier && supplier.category === "catering" && supplier.pricePerPlate) {
                return {
                    ...item,
                    details: `קייטרינג ל-${guestsCount} מוזמנים (₪${supplier.pricePerPlate} למנה)`,
                    price: supplier.pricePerPlate * guestsCount
                };
            }
        }
        return item;
    });

    localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(updatedItems));
}

function getSavedEventItems() {
    const raw = localStorage.getItem(eventKey(STORAGE_KEYS.EVENT_ITEMS));
    const parsed = safeJsonParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
}

/* שומר פריט חדש לאירוע ומחזיר אובייקט סטטוס: { saved: boolean, replaced: boolean } */
/* opts.sameCategoryChoice (לספקים בלבד): { action: "add" } או { action: "replace", id } -
   מתקבל מחלון הבחירה, ולכן לא מוצג אישור נוסף */
function saveEventItem(newItem, opts) {
    const items = getSavedEventItems();

    // 1. טיפול באולם (אולם אחד לאירוע)
    if (newItem.type === "venue") {
        const existingVenue = items.find(item => item.type === "venue");

        if (existingVenue) {
            if (existingVenue.id === newItem.id) {
                const updateDetails = confirm(
                    `האולם "${existingVenue.name}" כבר שמור באירוע שלך. האם לעדכן את פרטי התאריך והאורחים שלו?`
                );
                if (!updateDetails) {
                    return { saved: false, replaced: false };
                }
            } else {
                const confirmReplace = confirm(
                    `כבר שמרת את האולם "${existingVenue.name}" לאירוע שלך.\nהאם ברצונך להחליף אותו ב-"${newItem.name}"?`
                );
                if (!confirmReplace) {
                    return { saved: false, replaced: false };
                }
            }

            const filtered = items.filter(item => item.type !== "venue");
            filtered.unshift(newItem);
            localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(filtered));
            return { saved: true, replaced: true };
        }

        items.unshift(newItem);
        localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(items));
        return { saved: true, replaced: false };
    }

    // 2. טיפול בספקים
    const exactMatch = items.find(item => item.type === "supplier" && item.id === newItem.id);
    if (exactMatch) {
        alert(`הספק "${newItem.name}" כבר שמור ברשימת האירוע שלך.`);
        return { saved: false, replaced: false };
    }

    const sameCategorySupplier = items.find(
        item => item.type === "supplier" && item.categoryName === newItem.categoryName
    );

    const choice = opts && opts.sameCategoryChoice;
    if (sameCategorySupplier && choice && choice.action === "add") {
        items.push(newItem);
        localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(items));
        return { saved: true, replaced: false };
    }
    if (sameCategorySupplier && choice && choice.action === "replace") {
        const idx = items.findIndex(item => item.type === "supplier" && item.id === choice.id);
        if (idx >= 0) {
            items[idx] = newItem;
        } else {
            items.push(newItem);
        }
        localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(items));
        return { saved: true, replaced: idx >= 0 };
    }

    if (sameCategorySupplier) {
        const confirmReplace = confirm(
            `כבר בחרת ספק בקטגוריית ${newItem.categoryName} ("${sameCategorySupplier.name}").\nהאם ברצונך להחליף אותו ב-"${newItem.name}"?`
        );
        if (!confirmReplace) {
            return { saved: false, replaced: false };
        }

        const updatedItems = items.map(item =>
            (item.type === "supplier" && item.categoryName === newItem.categoryName) ? newItem : item
        );
        localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(updatedItems));
        return { saved: true, replaced: true };
    }

    items.push(newItem);
    localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(items));
    return { saved: true, replaced: false };
}

function removeEventItemByIndex(index) {
    const items = getSavedEventItems();
    items.splice(index, 1);
    localStorage.setItem(eventKey(STORAGE_KEYS.EVENT_ITEMS), JSON.stringify(items));
}

function getSavedTotalBudget() {
    const val = localStorage.getItem(eventKey(STORAGE_KEYS.TOTAL_BUDGET));
    return val ? parseInt(val, 10) : 250000;
}

function setSavedTotalBudget(amount) {
    localStorage.setItem(eventKey(STORAGE_KEYS.TOTAL_BUDGET), String(amount));
}