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

const VENUES_DATA = [
    {
        id: 1,
        name: "אולמי גארדן שרון",
        region: "center",
        regionName: "מרכז",
        style: "garden",
        styleName: "גן אירועים",
        minGuests: 200,
        maxGuests: 600,
        pricePerPlate: 320,
        bookedDates: [DEMO_BOOKED_SOON, "2026-12-25", "2027-01-15"],
        image: "🏰"
    },
    {
        id: 2,
        name: "אחוזת הנוף הצפוני",
        region: "north",
        regionName: "צפון",
        style: "nature",
        styleName: "טבע",
        minGuests: 150,
        maxGuests: 450,
        pricePerPlate: 280,
        bookedDates: [DEMO_BOOKED_NEXT_MONTH, "2027-02-10"],
        image: "🌿"
    },
    {
        id: 3,
        name: "צל החורש ירושלים",
        region: "jerusalem",
        regionName: "ירושלים",
        style: "nature",
        styleName: "טבע",
        minGuests: 250,
        maxGuests: 800,
        pricePerPlate: 350,
        bookedDates: ["2026-12-31"],
        image: "🏛️"
    },
    {
        id: 4,
        name: "סאטורה אירועים בדרום",
        region: "south",
        regionName: "דרום",
        style: "hall",
        styleName: "אולם",
        minGuests: 100,
        maxGuests: 400,
        pricePerPlate: 250,
        bookedDates: [DEMO_BOOKED_SOON],
        image: "🌴"
    },
    {
        id: 5,
        name: "היכל הפנינה מרכז",
        region: "center",
        regionName: "מרכז",
        style: "hall",
        styleName: "אולם",
        minGuests: 250,
        maxGuests: 900,
        pricePerPlate: 340,
        bookedDates: [DEMO_BOOKED_NEXT_MONTH],
        image: "✨"
    },
    {
        id: 6,
        name: "בוסתן הגליל",
        region: "north",
        regionName: "צפון",
        style: "garden",
        styleName: "גן אירועים",
        minGuests: 180,
        maxGuests: 500,
        pricePerPlate: 295,
        bookedDates: [],
        image: "🌸"
    }
];

const SUPPLIERS_DATA = [
    {
        id: 101,
        name: "סטודיו פלאש - צילום",
        category: "photography",
        categoryName: "צלם",
        price: 12000,
        rating: 4.9,
        bookedDates: [DEMO_BOOKED_SOON, "2026-12-25"],
        image: "📷"
    },
    {
        id: 102,
        name: "DJ מקסימום - מוזיקה",
        category: "dj",
        categoryName: "DJ",
        price: 6500,
        rating: 4.8,
        bookedDates: [DEMO_BOOKED_NEXT_MONTH],
        image: "🎧"
    },
    {
        id: 103,
        name: "עיצובי פרחים שלזנגר",
        category: "design",
        categoryName: "עיצוב אירועים",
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
    TOTAL_BUDGET: "wedding_click_total_budget",
    CURRENT_USER: "wedding_click_current_user",
    REGISTERED_USERS: "wedding_click_registered_users",
    PENDING_SAVE: "wedding_click_pending_save"
};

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

function getSavedEventDate() {
    return localStorage.getItem(STORAGE_KEYS.EVENT_DATE) || "";
}

function setSavedEventDate(dateStr) {
    if (dateStr) {
        localStorage.setItem(STORAGE_KEYS.EVENT_DATE, dateStr);
    }
}

function getSavedEventGuests() {
    const val = localStorage.getItem(STORAGE_KEYS.EVENT_GUESTS);
    return val ? parseInt(val, 10) : null;
}

/* מעדכן את מספר האורחים ומחשב מחדש אוטומטית עלויות של אולם וספקים שתלויים בכמות אורחים (כמו קייטרינג) */
function setSavedEventGuests(guestsCount) {
    if (!guestsCount || guestsCount <= 0) return;
    localStorage.setItem(STORAGE_KEYS.EVENT_GUESTS, String(guestsCount));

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

    localStorage.setItem(STORAGE_KEYS.EVENT_ITEMS, JSON.stringify(updatedItems));
}

function getSavedEventItems() {
    const raw = localStorage.getItem(STORAGE_KEYS.EVENT_ITEMS);
    const parsed = safeJsonParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
}

/* שומר פריט חדש לאירוע ומחזיר אובייקט סטטוס: { saved: boolean, replaced: boolean } */
function saveEventItem(newItem) {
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
            localStorage.setItem(STORAGE_KEYS.EVENT_ITEMS, JSON.stringify(filtered));
            return { saved: true, replaced: true };
        }

        items.unshift(newItem);
        localStorage.setItem(STORAGE_KEYS.EVENT_ITEMS, JSON.stringify(items));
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
        localStorage.setItem(STORAGE_KEYS.EVENT_ITEMS, JSON.stringify(updatedItems));
        return { saved: true, replaced: true };
    }

    items.push(newItem);
    localStorage.setItem(STORAGE_KEYS.EVENT_ITEMS, JSON.stringify(items));
    return { saved: true, replaced: false };
}

function removeEventItemByIndex(index) {
    const items = getSavedEventItems();
    items.splice(index, 1);
    localStorage.setItem(STORAGE_KEYS.EVENT_ITEMS, JSON.stringify(items));
}

function getSavedTotalBudget() {
    const val = localStorage.getItem(STORAGE_KEYS.TOTAL_BUDGET);
    return val ? parseInt(val, 10) : 250000;
}

function setSavedTotalBudget(amount) {
    localStorage.setItem(STORAGE_KEYS.TOTAL_BUDGET, String(amount));
}