import { useState, useEffect, useRef } from "react";

// ── Constants ─────────────────────────────────────────────────────────────
const CATS = [
  { id:"all",      label:"All",         icon:"◈" },
  { id:"kits",     label:"Ready kits",  icon:"🎁" },
  { id:"cameras",  label:"Cameras",     icon:"📷" },
  { id:"tools",    label:"Tools",       icon:"🔧" },
  { id:"sports",   label:"Sports",      icon:"⚽" },
  { id:"music",    label:"Music",       icon:"🎸" },
  { id:"travel",   label:"Travel",      icon:"🎒" },
  { id:"tech",     label:"Tech",        icon:"💻" },
  { id:"events",   label:"Events",      icon:"🎉" },
  { id:"fashion",  label:"Fashion",     icon:"👔" },
  { id:"outdoor",  label:"Outdoor",     icon:"⛺" },
  { id:"vehicles", label:"Vehicles",    icon:"🚗" },
  { id:"homes",    label:"Spaces",      icon:"🏠" },
  { id:"other",    label:"Other",       icon:"📦" },
];

// Product photos from Unsplash (free to use under the Unsplash License).
import camera from "./photos/camera.webp";
import drill from "./photos/drill.webp";
import surfboard from "./photos/surfboard.webp";
import guitar from "./photos/guitar.webp";
import drone from "./photos/drone.webp";
import backpack from "./photos/backpack.webp";
import speakers from "./photos/speakers.webp";
import tent from "./photos/tent.webp";
import instant from "./photos/instant.webp";
import macbook from "./photos/macbook.webp";
import tesla from "./photos/tesla.webp";
import studio from "./photos/studio.webp";
import jbl from "./photos/jbl.webp";
import nikon from "./photos/nikon.webp";
import ps5 from "./photos/ps5.webp";
import nswitch from "./photos/switch.webp";
import projector from "./photos/projector.webp";
import bike from "./photos/bike.webp";
import ski from "./photos/ski.webp";
import snowboard from "./photos/snowboard.webp";
import canon from "./photos/canon.webp";
import suit from "./photos/suit.webp";
import dress from "./photos/dress.webp";
import vr from "./photos/vr.webp";
import fiat from "./photos/fiat.webp";
import tables from "./photos/tables.webp";
import mangal from "./photos/mangal.webp";

import qrcode from "qrcode-generator";
import * as api from "./backend";
import { LIVE } from "./backend";
import { LEGAL, LEGAL_UPDATED, CONTACT_EMAIL } from "./legal";
import { FAQ } from "./help";
import { t, setLang as useLanguage, LANGS, daysLabel, fmtDay, fmtMonthYear } from "./i18n";

// ── Dates ─────────────────────────────────────────────────────────────────
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const rel = n => { const d = today(); d.setDate(d.getDate()+n); return iso(d); };
const parseIso = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const dayDiff = (a, b) => Math.round((parseIso(b) - parseIso(a)) / 86400000);
const fmtDate = s => fmtDay(parseIso(s));
const fmtMonth = d => fmtMonthYear(d);
const fmtRange = (a, b) => a === b ? fmtDate(a) : `${fmtDate(a)} – ${fmtDate(b)}`;

// ── Pricing ───────────────────────────────────────────────────────────────
// Owners set three prices per day: normal (1–6 days), weekly (7+ days) and monthly (28+ days, if they allow it).
// LEND suggests weekly = 75% and monthly = 50% of the daily price. The server uses the same rules.
const WEEK_FACTOR = 0.75, MONTH_FACTOR = 0.5;
const DELIVERY_FEE = 10;
// While renters pay owners in cash, LEND takes no service fee and no protection fee.
// Turn these on (0.1 and 5) together with the server function when card payments start.
const SERVICE_FEE_RATE = 0, PROTECTION_FEE = 0;
const OWNER_SHARE = 1 - SERVICE_FEE_RATE;
const weekRate = item => Math.min(item.price, item.priceWeek || item.price);
const monthRate = item => item.monthly ? Math.min(weekRate(item), item.priceMonth || weekRate(item)) : null;
const rateFor = (item, days) => days >= 28 && item.monthly ? monthRate(item) : days >= 7 ? weekRate(item) : item.price;
const maxDays = item => item.monthly ? 90 : 27;
// Owners choose a discount in %; prices are worked out from the daily price.
const DEFAULT_WEEK_OFF = 25, DEFAULT_MONTH_OFF = 50;
const pctNum = (v, def) => { const n = parseInt(v); return isNaN(n) ? def : Math.min(90, Math.max(0, n)); };
const pctPrice = (daily, off) => Math.max(1, Math.round(daily * (1 - off / 100)));
const formTiers = f => {
  const d = parseInt(f.price) || 0;
  const wOff = pctNum(f.weekOff, DEFAULT_WEEK_OFF), mOff = Math.max(wOff, pctNum(f.monthOff, DEFAULT_MONTH_OFF));
  const w = pctPrice(d, wOff), m = f.monthly ? Math.min(w, pctPrice(d, mOff)) : null;
  return { d, wOff, mOff, w, m };
};
const offOf = (item, rate) => item.price ? Math.round((1 - rate / item.price) * 100) : 0;
function quote(item, days, delivery = false) {
  const base = item.price * days;              // at the normal daily price
  const charged = rateFor(item, days) * days;  // with the weekly or monthly price
  const discount = base - charged;
  const fee = Math.round(charged * SERVICE_FEE_RATE);
  const insurance = item.deposit > 0 ? PROTECTION_FEE : 0;
  const deliveryFee = delivery ? DELIVERY_FEE : 0;
  return { base, discount, fee, insurance, deliveryFee, rate:rateFor(item, days), total: charged + fee + insurance + deliveryFee };
}

// Baku metro stations used for pickup points.
const METRO = ["28 May","Nizami","Sahil","İçərişəhər","Gənclik","Nərimanov","Elmlər Akademiyası","İnşaatçılar","20 Yanvar","Koroğlu","Neftçilər","Xalqlar Dostluğu","Memar Əcəmi","Həzi Aslanov","Nəsimi","8 Noyabr"];

const LISTINGS = [
  { id:1,  cat:"cameras",  title:"Sony A7III + 50mm Lens",       photo:camera,    owner:"Elvin K.",   ownerRating:4.9, ownerJoined:"2023", city:"Baku",     metro:"28 May",            price:35,  deposit:200, retail:4200,  rating:4.9, reviews:28, color:"#1A1A2E", emoji:"📷", desc:"Full frame mirrorless, perfect for weddings or portraits. Includes battery, charger, 64GB card.", rules:["Return fully charged","Include all accessories","No commercial use without approval"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(3),rel(4),rel(5)] },
  { id:2,  cat:"tools",    title:"Cordless Drill + Bit Set",     photo:drill,     owner:"Ruslan M.",  ownerRating:4.8, ownerJoined:"2022", city:"Baku",     metro:"Nərimanov",         price:12,  deposit:80,  retail:450,   rating:4.8, reviews:41, color:"#1C3A1C", emoji:"🔧", desc:"18V cordless drill with two batteries and a full bit set. Perfect for home renovation projects.", rules:["Clean before return","No masonry without asking","Return same day if 1-day rental"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(1)] },
  { id:3,  cat:"sports",   title:"Surfboard — 7ft Funboard",     photo:surfboard, owner:"Leyla A.",   ownerRating:5.0, ownerJoined:"2024", city:"Sumqayit", metro:null,                price:25,  deposit:150, retail:900,   rating:5.0, reviews:12, color:"#1A2A3A", emoji:"🏄", desc:"Great for beginners and intermediate surfers. Includes leash and wax.", rules:["Rinse after use","No rocks or reef","Carry bag must be returned"], insured:true,  verified:true, availability:"Available weekends", bookedDates:[rel(6),rel(7)] },
  { id:4,  cat:"music",    title:"Electric Guitar + Amp",        photo:guitar,    owner:"Kamran B.",  ownerRating:4.7, ownerJoined:"2023", city:"Baku",     metro:"Gənclik",           price:20,  deposit:300, retail:2600,  rating:4.7, reviews:19, color:"#2A1A1A", emoji:"🎸", desc:"Strat-style electric guitar with a 30W practice amp, cable, and picks.", rules:["No outdoor gigs","Handle with care","Includes free lesson if needed"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:5,  cat:"tech",     title:"DJI Mavic 3 Drone",            photo:drone,     owner:"Nigar S.",   ownerRating:4.9, ownerJoined:"2022", city:"Baku",     metro:"Sahil",             price:55,  deposit:400, retail:3800,  rating:4.9, reviews:33, color:"#1A1A1A", emoji:"🚁", desc:"4K drone with obstacle avoidance. Great for real estate, events, or travel content. Three batteries included.", rules:["Must have drone license","No fly zones apply","Return with full battery"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(10),rel(11)] },
  { id:6,  cat:"travel",   title:"65L Hiking Backpack",          photo:backpack,  owner:"Tural N.",   ownerRating:4.6, ownerJoined:"2023", city:"Baku",     metro:"Elmlər Akademiyası", price:10,  deposit:60,  retail:550,   rating:4.6, reviews:22, color:"#2A1C10", emoji:"🎒", desc:"Fully loaded hiking backpack with rain cover. Ideal for Quba, Qəbələ or Şahdağ trips.", rules:["Empty before return","No machine wash","Patch any tears"], insured:false, verified:true, availability:"Available now",     bookedDates:[] },
  { id:7,  cat:"events",   title:"PA Speaker System",            photo:speakers,  owner:"Anar Q.",    ownerRating:4.8, ownerJoined:"2021", city:"Baku",     metro:"Nizami",            price:45,  deposit:500, retail:5500,  rating:4.8, reviews:15, color:"#1A0A2A", emoji:"🔊", desc:"Two 12\" powered speakers + mixer. Handles 200 people.", rules:["Delivery available (+₼20)","Setup help included","Return by 10am next day"], insured:true,  verified:true, availability:"Book 2 days ahead", bookedDates:[rel(2),rel(9)] },
  { id:8,  cat:"outdoor",  title:"4-Person Camping Tent",        photo:tent,      owner:"Sevinc R.",  ownerRating:4.9, ownerJoined:"2023", city:"Ganja",    metro:null,                price:15,  deposit:100, retail:400,   rating:4.9, reviews:37, color:"#0A2A1A", emoji:"⛺", desc:"Waterproof, easy setup tent with stakes and poles.", rules:["Dry before returning","No fires near tent","Stake bag must be included"], insured:false, verified:true, availability:"Available now",     bookedDates:[] },
  { id:9,  cat:"events",   title:"Polaroid Instant Camera",      photo:instant,   owner:"Farid O.",   ownerRating:4.8, ownerJoined:"2023", city:"Baku",     metro:"İçərişəhər",        price:8,   deposit:60,  retail:250,   rating:4.8, reviews:24, color:"#1A2A1A", emoji:"📸", desc:"Instant camera for weddings and birthdays. Film packs available from the owner at cost.", rules:["Film not included","Keep away from sand and water","Return in the case"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:10, cat:"tech",     title:"MacBook Pro 16\"",             photo:macbook,   owner:"Zulfiya H.", ownerRating:4.7, ownerJoined:"2022", city:"Baku",     metro:"28 May",            price:40,  deposit:600, retail:6500,  rating:4.7, reviews:9,  color:"#1C1C2A", emoji:"💻", desc:"Fast laptop for editing and design work. Fully wiped between rentals.", rules:["No software installs","Return in sleeve","Password set by owner"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:11, cat:"vehicles", title:"Tesla Model 3 — Day Rental",   photo:tesla,     owner:"Orxan I.",   ownerRating:5.0, ownerJoined:"2022", city:"Baku",     metro:"Koroğlu",           price:80,  deposit:800, retail:75000, rating:5.0, reviews:18, color:"#0A0A1A", emoji:"🚗", desc:"Full electric, autopilot enabled. Includes full charge. 200km/day included.", rules:["Valid driving license required","Return with same charge","No smoking"], insured:true,  verified:true, availability:"Weekends only",     bookedDates:[rel(4),rel(5)] },
  { id:12, cat:"homes",    title:"Sunny Studio — Old City",      photo:studio,    owner:"Aytac L.",   ownerRating:4.6, ownerJoined:"2021", city:"Baku",     metro:"İçərişəhər",        price:120, deposit:0,   retail:null,  rating:4.6, reviews:11, color:"#1A0800", emoji:"🏠", desc:"Bright studio a short walk from the Old City. Ideal for photoshoots, workshops or small events.", rules:["Max 8 people","No loud music after 10pm","Cleaning fee ₼30 applies"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(0),rel(1)] },
  { id:13, cat:"music",    title:"JBL Flip Bluetooth Speaker",   photo:jbl,       owner:"Rəşad M.",   ownerRating:4.8, ownerJoined:"2024", city:"Baku",     metro:"Gənclik",           price:6,   deposit:50,  retail:230,   rating:4.8, reviews:31, color:"#111111", emoji:"🔊", desc:"Waterproof portable speaker, 12 hours of battery. Perfect for a picnic at the Boulevard.", rules:["Return charged","Charging cable included"], insured:false, verified:true, availability:"Available now",     bookedDates:[] },
  { id:14, cat:"cameras",  title:"Nikon D750 + 50mm f/1.8",      photo:nikon,     owner:"Günay T.",   ownerRating:4.9, ownerJoined:"2022", city:"Baku",     metro:"Memar Əcəmi",       price:28,  deposit:200, retail:2900,  rating:4.9, reviews:17, color:"#1A1A1A", emoji:"📷", desc:"Full frame DSLR with a sharp 50mm prime. Two batteries and a 64GB card.", rules:["Return fully charged","Format card before return"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(7)] },
  { id:15, cat:"tech",     title:"PlayStation 5 + 2 Controllers", photo:ps5,       owner:"Emil R.",    ownerRating:4.9, ownerJoined:"2023", city:"Baku",     metro:"Nəsimi",            price:15,  deposit:250, retail:1300,  rating:4.9, reviews:26, color:"#1A1A2E", emoji:"🎮", desc:"Disc edition with two controllers and FIFA, Mortal Kombat and Gran Turismo.", rules:["No food near the console","Return games in their cases"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(5),rel(6)] },
  { id:16, cat:"tech",     title:"Nintendo Switch + Mario Kart",  photo:nswitch,   owner:"Lalə H.",    ownerRating:4.8, ownerJoined:"2024", city:"Baku",     metro:"Neftçilər",         price:10,  deposit:150, retail:700,   rating:4.8, reviews:14, color:"#2A0A1A", emoji:"🎮", desc:"Portable console with Mario Kart 8 and two Joy-Con controllers. Great for kids and trips.", rules:["Keep the screen protector on","Return all Joy-Cons"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:17, cat:"tech",     title:"Full HD Projector + Screen",    photo:projector, owner:"Samir Ə.",   ownerRating:4.7, ownerJoined:"2023", city:"Baku",     metro:"Xalqlar Dostluğu",  price:18,  deposit:200, retail:1100,  rating:4.7, reviews:21, color:"#0A0A2A", emoji:"📽", desc:"Bright 1080p projector with a 100-inch screen and HDMI cable. Perfect for movie nights and football matches.", rules:["Let it cool before packing","Keep the lens cap on"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(2)] },
  { id:18, cat:"sports",   title:"City Bike — 21 Speed",          photo:bike,      owner:"Aysel N.",   ownerRating:4.9, ownerJoined:"2023", city:"Baku",     metro:"Sahil",             price:7,   deposit:80,  retail:600,   rating:4.9, reviews:38, color:"#1A1A1A", emoji:"🚲", desc:"Light road bike with a lock and helmet. Ride the Boulevard straight from Sahil.", rules:["Lock it whenever you stop","Helmet included, please wear it"], insured:false, verified:true, availability:"Available now",     bookedDates:[] },
  { id:19, cat:"sports",   title:"Ski Set — Skis, Boots, Poles",  photo:ski,       owner:"Ramil Q.",   ownerRating:5.0, ownerJoined:"2022", city:"Baku",     metro:"Koroğlu",           price:30,  deposit:250, retail:1500,  rating:5.0, reviews:19, color:"#0A1A2A", emoji:"⛷", desc:"Full ski set for Şahdağ or Tufandağ. Boots in sizes 42–44. Waxed before every rental.", rules:["Tell the owner your boot size","Dry before returning"], insured:true,  verified:true, availability:"Available weekends", bookedDates:[rel(5),rel(6)] },
  { id:20, cat:"sports",   title:"Snowboard + Boots",             photo:snowboard, owner:"Nərmin S.",  ownerRating:4.8, ownerJoined:"2023", city:"Baku",     metro:"Gənclik",           price:25,  deposit:200, retail:1200,  rating:4.8, reviews:11, color:"#1A1A1A", emoji:"🏂", desc:"All-mountain snowboard with bindings and size 40 boots. Good for beginners.", rules:["Dry before returning","No rails or park jumps"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:21, cat:"cameras",  title:"Canon EOS 80D + 18-135mm",      photo:canon,     owner:"Kənan B.",   ownerRating:4.8, ownerJoined:"2022", city:"Baku",     metro:"Həzi Aslanov",      price:22,  deposit:180, retail:2200,  rating:4.8, reviews:23, color:"#1A1A1A", emoji:"📷", desc:"Easy DSLR with a flexible zoom lens. Great for events and first-time shooters.", rules:["Return fully charged","Include the lens hood"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:22, cat:"fashion",  title:"Men's Suit — Navy, Size 50",    photo:suit,      owner:"Fuad M.",    ownerRating:4.9, ownerJoined:"2023", city:"Baku",     metro:"Nizami",            price:20,  deposit:100, retail:900,   rating:4.9, reviews:16, color:"#0A0A1A", emoji:"👔", desc:"Navy two-piece suit, dry-cleaned after every rental. Tie included.", rules:["No smoking while wearing","Dry cleaning included in the price"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:23, cat:"fashion",  title:"Evening Dress — Size S",        photo:dress,     owner:"Günel A.",   ownerRating:5.0, ownerJoined:"2024", city:"Baku",     metro:"28 May",            price:25,  deposit:120, retail:800,   rating:5.0, reviews:9,  color:"#2A0A2A", emoji:"👗", desc:"Off-shoulder evening dress for weddings and parties. Professionally cleaned after every rental.", rules:["No perfume directly on the fabric","Dry cleaning included in the price"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(3)] },
  { id:24, cat:"tech",     title:"Meta Quest 3 VR Headset",       photo:vr,        owner:"Tamerlan K.",ownerRating:4.7, ownerJoined:"2024", city:"Baku",     metro:"İnşaatçılar",       price:14,  deposit:200, retail:1000,  rating:4.7, reviews:12, color:"#1A0A2A", emoji:"🥽", desc:"Standalone VR headset with two controllers and 10 games installed.", rules:["Clear space before playing","Keep the lenses out of sunlight"], insured:true,  verified:true, availability:"Available now",     bookedDates:[] },
  { id:25, cat:"vehicles", title:"Fiat 500 — City Car",           photo:fiat,      owner:"Səbinə Ə.",  ownerRating:4.8, ownerJoined:"2022", city:"Baku",     metro:"Elmlər Akademiyası", price:45, deposit:400, retail:38000, rating:4.8, reviews:27, color:"#0A1A2A", emoji:"🚗", desc:"Small, easy-to-park city car. Automatic, 150 km per day included.", rules:["Valid driving license required","Return with a full tank","No smoking"], insured:true,  verified:true, availability:"Available now",     bookedDates:[rel(1),rel(2)] },
  { id:26, cat:"events",   title:"Tables & Chairs for 50 Guests", photo:tables,    owner:"Vüqar H.",   ownerRating:4.9, ownerJoined:"2021", city:"Baku",     metro:"Memar Əcəmi",       price:60,  deposit:150, retail:3000,  rating:4.9, reviews:33, color:"#2A1A0A", emoji:"🪑", desc:"Five round tables, 50 chairs and white tablecloths. Delivery and setup available.", rules:["Delivery inside Baku only","Return tablecloths unwashed, cleaning is included"], insured:true,  verified:true, availability:"Book 2 days ahead", bookedDates:[rel(4)] },
  { id:27, cat:"outdoor",  title:"Mangal + Skewer Set",           photo:mangal,    owner:"Elşən M.",   ownerRating:4.9, ownerJoined:"2023", city:"Baku",     metro:"8 Noyabr",          price:8,   deposit:50,  retail:250,   rating:4.9, reviews:42, color:"#2A1A0A", emoji:"🔥", desc:"Steel mangal with 20 skewers, a fan and a grill grate. Ready for Novruz or a weekend at the dacha.", rules:["Clean before returning","Use outdoors only"], insured:false, verified:true, availability:"Available now",     bookedDates:[] },
];

LISTINGS.forEach(l => {
  l.priceWeek = Math.round(l.price * WEEK_FACTOR);
  l.priceMonth = Math.round(l.price * MONTH_FACTOR);
  l.monthly = ![11, 12, 25, 26].includes(l.id);
});

// Ready kits: several items from different owners, rented together for 15% less.
const KIT_DISCOUNT = 0.15;
const KITS = [
  { id:1001, title:"Şahdağ Ski Weekend",   emoji:"⛷", items:[19,20,6],  desc:"Everything for a weekend on the slopes for two: skis, a snowboard and a big backpack." },
  { id:1002, title:"Wedding Day",          emoji:"💍", items:[22,23,9],  desc:"Look sharp and keep the memories: a suit, an evening dress and an instant camera for the guests." },
  { id:1003, title:"Novruz Feast",         emoji:"🔥", items:[27,26,13], desc:"Host the whole family: a mangal with skewers, tables and chairs for 50 and a speaker for music." },
  { id:1004, title:"Movie & Game Night",   emoji:"🍿", items:[17,15,24], desc:"Turn your living room into a cinema: projector with screen, PlayStation 5 and a VR headset." },
  { id:1005, title:"Content Creator",      emoji:"🎬", items:[1,5,10],   desc:"Shoot, fly and edit: a full-frame camera, a 4K drone and a MacBook Pro for editing." },
  // Seasonal kits: shown first while their months are on (1 = January).
  { id:1006, title:"New Year's Eve Party", emoji:"🎆", items:[7,9,23],   season:[12,1], desc:"Ring in the New Year: a sound system for 200 people, an instant camera and an evening dress." },
  { id:1007, title:"Baku F1 Watch Party",  emoji:"🏎", items:[17,13,26], season:[8,9],  desc:"Watch the Baku Grand Prix with friends: a projector with a big screen, a speaker and tables for everyone." },
  { id:1008, title:"Iftar for the Family", emoji:"🌙", items:[26,27,9],  season:[2,3],  desc:"Gather everyone for iftar: tables and chairs for 50, a mangal with skewers and an instant camera for the memories." },
];

// "Often rented together" suggestions.
const RELATED = { 1:[5,10,9], 5:[1,10], 14:[5,9], 21:[9,5], 15:[17,24,13], 16:[15,24], 17:[15,13,26], 24:[15,17], 19:[20,6], 20:[19,6], 6:[8,19], 8:[6,27,13], 22:[23,9], 23:[22,9], 26:[27,7,13], 27:[26,13], 7:[26,9], 13:[18,27], 18:[13], 11:[13], 25:[13], 9:[23,22], 10:[1,21], 4:[7,13], 12:[9,17] };

// Example reviews for owner profiles.
const REVIEW_TEXTS = [
  "Everything was exactly like in the photos. Easy pickup near the metro.",
  "Very friendly and quick to answer. Would rent again.",
  "The item was clean and fully charged. Great experience.",
  "Showed me how everything works before I left. Recommended!",
];
const REVIEWERS = ["Sara M.","Ali K.","Lena B.","Musa T.","Aysel N.","Kənan B.","Nərmin S."];
const hash = s => [...s].reduce((a,c)=>a + c.charCodeAt(0), 0);

const EMPTY_LIST_FORM = { title:"", cat:"cameras", price:"", weekOff:"", monthOff:"", monthly:false, deposit:"", retail:"", desc:"", city:"Baku", metro:"28 May", rules:"", photo:null, video:null };

// Example requests for "Ask Baku".
const SAMPLE_REQUESTS = [
  { id:1, who:"Nigar",  what:"Projector for a football night",   when:"This weekend", metro:"28 May",    budget:20, answers:2 },
  { id:2, who:"Orxan",  what:"Child car seat for 3 days",        when:"Next week",    metro:"Nərimanov", budget:10, answers:0 },
  { id:3, who:"Leyla",  what:"Tent and sleeping bags for Qəbələ", when:"This weekend", metro:"Gənclik",   budget:30, answers:1 },
  { id:4, who:"Tural",  what:"Sewing machine for one day",       when:"Tomorrow",     metro:"Nizami",    budget:8,  answers:3 },
];
const WHEN = ["Today","Tomorrow","This weekend","Next week"];

function datesBetween(a, b) {
  const out = [];
  for (let d = parseIso(a); iso(d) <= b; d.setDate(d.getDate()+1)) out.push(iso(d));
  return out;
}

const DEMO_OWNER_LISTINGS = LISTINGS.slice(0, 3);
const OWNER_BOOKINGS = () => [
  { id:1, item:"Sony A7III + 50mm Lens",  renter:"Sara M.", days:3, total:105, date:fmtRange(rel(3),rel(5)),   status:"active",    avatar:"S" },
  { id:2, item:"Sony A7III + 50mm Lens",  renter:"Ali K.",  days:1, total:35,  date:fmtDate(rel(9)),           status:"pending",   avatar:"A" },
  { id:3, item:"Polaroid Instant Camera", renter:"Lena B.", days:3, total:24,  date:fmtRange(rel(-12),rel(-10)), status:"completed", avatar:"L" },
  { id:4, item:"Cordless Drill + Bit Set",renter:"Musa T.", days:1, total:12,  date:fmtDate(rel(-20)),         status:"completed", avatar:"M" },
];

// ── Helpers ───────────────────────────────────────────────────────────────
function Stars({ r }) {
  return <span style={{ color:"#F59E0B", fontSize:"13px" }}>{"★".repeat(Math.floor(r))}{"☆".repeat(5-Math.floor(r))}</span>;
}
function Badge({ label, color="var(--g100)", text="var(--green-ink)" }) {
  return <span style={{ background:color, color:text, borderRadius:"100px", padding:"3px 10px", fontSize:"11px", fontWeight:600 }}>{label}</span>;
}
function Avatar({ name, size=36, bg="#6C63FF", src=null }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) return <img src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={()=>setBroken(true)} style={{ width:size, height:size, borderRadius:"50%", objectFit:"cover", flexShrink:0, background:bg }} />;
  return <div style={{ width:size, height:size, borderRadius:"50%", background:bg, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:700, fontSize:size*0.38, flexShrink:0 }}>{(name || "?")[0]}</div>;
}

// Month calendar where the owner taps days to mark them unavailable.
function BlockCalendar({ blocked, booked, onToggle }) {
  const [offset, setOffset] = useState(0);
  const first = today(); first.setDate(1); first.setMonth(first.getMonth() + offset);
  const year = first.getFullYear(), month = first.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const todayIso = iso(today());
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(<div key={"b"+i} />);
  for (let n = 1; n <= daysInMonth; n++) {
    const d = `${year}-${pad(month+1)}-${pad(n)}`;
    const isBooked = booked.includes(d), isPast = d < todayIso, isBlocked = blocked.includes(d);
    cells.push(
      <button key={d} type="button" disabled={isBooked || isPast} onClick={()=>onToggle(d)}
        className={`cal-day${isBlocked ? " blocked" : ""}${isBooked ? " booked" : ""}`} aria-pressed={isBlocked} aria-label={fmtDate(d)}>{n}</button>
    );
  }
  return (
    <div className="cal">
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"10px" }}>
        <button type="button" className="cal-nav" onClick={()=>setOffset(o=>Math.max(0,o-1))} disabled={offset===0} aria-label={t("Previous month")}>‹</button>
        <div style={{ fontWeight:600, fontSize:"14px" }}>{fmtMonth(first)}</div>
        <button type="button" className="cal-nav" onClick={()=>setOffset(o=>Math.min(5,o+1))} aria-label={t("Next month")}>›</button>
      </div>
      <div className="cal-grid">
        {[t("Mo"),t("Tu"),t("We"),t("Th"),t("Fr"),t("Sa"),t("Su")].map(w=><div key={w} className="cal-w">{w}</div>)}
        {cells}
      </div>
      <div style={{ display:"flex", gap:"14px", fontSize:"11px", color:"var(--muted)", marginTop:"10px", flexWrap:"wrap" }}>
        <span><span className="cal-key" style={{ background:"#EF4444" }} /> {t("Not available")}</span>
        <span><span className="cal-key" style={{ background:"var(--soft2)" }} /> {t("Booked")}</span>
      </div>
    </div>
  );
}

// Baku Metro style "M" marker for pickup points.
function MetroTag({ station, city, light=false }) {
  if (!station) return <span>📍 {t(city)}</span>;
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:"5px" }}>
      <span className="metro-m">M</span>
      <span style={{ color: light ? "#fff" : undefined }}>{t(station)}</span>
    </span>
  );
}

// Schematic Baku Metro map. Stations with items get a count bubble; tap one to filter.
// [name, x, y, label side: l = left, r = right, t = top]
const METRO_LINES = [
  { color:"#E4002B", stations:[["İçərişəhər",160,300,"l"],["Sahil",192,270,"l"],["28 May",222,236,"r"],["Gənclik",252,206,"r"],["Nərimanov",282,178,"t"],["Ulduz",316,178,"t"],["Koroğlu",350,178,"t"],["Qara Qarayev",374,202,"r"],["Neftçilər",392,226,"l"],["Xalqlar Dostluğu",406,250,"l"],["Əhmədli",420,274,"l"],["Həzi Aslanov",434,298,"l"]] },
  { color:"#16A34A", stations:[["Dərnəgül",205,20,"r"],["Azadlıq prospekti",190,42,"r"],["Nəsimi",176,66,"l"],["Memar Əcəmi",168,94,"rt"],["20 Yanvar",168,122,"l"],["İnşaatçılar",174,150,"l"],["Elmlər Akademiyası",186,178,"l"],["Nizami",202,206,"l"],["28 May",222,236,"r"],["Xətai",262,262,"r"]] },
  { color:"#7C3AED", stations:[["Xocəsən",120,70,"l"],["Avtovağzal",130,96,"l"],["Memar Əcəmi",168,94,"rt"],["8 Noyabr",204,112,"r"]] },
];
function MetroMap({ counts, active, onPick }) {
  const seen = new Set();
  const dots = METRO_LINES.flatMap(l => l.stations).filter(([n]) => !seen.has(n) && seen.add(n));
  const label = (x, y, side) => side === "l" ? { x:x-11, y:y+3, anchor:"end" } : side === "t" ? { x, y:y-12, anchor:"middle" } : side === "rt" ? { x:x+10, y:y-6, anchor:"start" } : { x:x+11, y:y+3, anchor:"start" };
  return (
    <div style={{ overflowX:"auto" }}>
      <svg viewBox="40 6 420 310" role="img" aria-label={t("Baku Metro map")} style={{ width:"100%", maxWidth:"620px", minWidth:"300px", display:"block", margin:"0 auto" }}>
        {METRO_LINES.map((l,i)=>(
          <polyline key={i} points={l.stations.map(([,x,y])=>`${x},${y}`).join(" ")} fill="none" stroke={l.color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
        ))}
        {dots.map(([name,x,y,side])=>{
          const n = counts[name] || 0, on = active === name, L = label(x, y, side);
          return (
            <g key={name} onClick={n ? ()=>onPick(name) : undefined} style={{ cursor: n ? "pointer" : "default" }}>
              <circle cx={x} cy={y} r={n ? 8 : 3.5} strokeWidth={n ? 2 : 1.5} style={{ fill: on ? "var(--ink)" : "var(--card)", stroke: n ? "var(--ink)" : "var(--muted2)" }} />
              {n > 0 && <text x={x} y={y+3} textAnchor="middle" fontSize="8.5" fontWeight="700" style={{ pointerEvents:"none", fill: on ? "var(--card)" : "var(--ink)" }}>{n}</text>}
              {n > 0 && <text x={L.x} y={L.y} textAnchor={L.anchor} fontSize="9.5" fontWeight="600" style={{ pointerEvents:"none", paintOrder:"stroke", fill:"var(--ink2)", stroke:"var(--card)", strokeWidth:3 }}>{t(name)}</text>}
              <title>{name}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// QR code drawn as an image (shown at pickup and return).
function QR({ text, size=176 }) {
  const qr = qrcode(0, "M"); qr.addData(text); qr.make();
  return <img src={qr.createDataURL(6, 2)} width={size} height={size} alt={t("QR code")} style={{ imageRendering:"pixelated", background:"#fff", borderRadius:"14px", padding:"6px", display:"block" }} />;
}

// Owners with a 4.9+ rating and 20+ rentals get the Super Lender badge.
const isSuper = l => !l.isKit && l.ownerRating >= 4.9 && l.reviews >= 20;

// Renter levels from points.
const LEVELS = [
  { name:"Bronze", min:0,   perk:"Earn points on every rental" },
  { name:"Silver", min:200, perk:"Silver rewards are coming soon" },
  { name:"Gold",   min:500, perk:"Gold rewards are coming soon" },
];
const levelOf = pts => [...LEVELS].reverse().find(l => pts >= l.min);
const nextLevel = pts => LEVELS.find(l => l.min > pts);

// Item photo, or a coloured panel with the category emoji when there is no photo.
function ItemPhoto({ item, height, radius=0, emojiSize=56, children }) {
  return (
    <div className="ph" style={{ height, borderRadius:radius, background:`linear-gradient(135deg,${item.color},${item.color}AA)` }}>
      {item.photos
        ? <div className="collage" style={{ position:"absolute", inset:0, zIndex:0 }}>
            {item.photos.slice(0,3).map((p,i)=><img key={i} src={p} alt={i===0 ? item.title : ""} loading="lazy" />)}
          </div>
        : item.photo
        ? <img src={item.photo} alt={item.title} loading="lazy" />
        : <span style={{ fontSize:emojiSize }}>{item.emoji}</span>}
      {children}
    </div>
  );
}

// Month calendar for picking a rental date range. Booked and past days are blocked.
function RangeCalendar({ booked, range, onChange }) {
  const [offset, setOffset] = useState(0);
  const first = today(); first.setDate(1); first.setMonth(first.getMonth() + offset);
  const year = first.getFullYear(), month = first.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday first
  const todayIso = iso(today());
  const bookedSet = new Set(booked);

  const pick = d => {
    if (bookedSet.has(d) || d < todayIso) return;
    const { start, end } = range;
    if (!start || end || d < start) return onChange({ start:d, end:null });
    const clash = datesBetween(start, d).some(x => bookedSet.has(x));
    onChange(clash ? { start:d, end:null } : { start, end:d });
  };

  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(<div key={"b"+i} />);
  for (let n = 1; n <= daysInMonth; n++) {
    const d = `${year}-${pad(month+1)}-${pad(n)}`;
    const end = range.end || range.start;
    const isBooked = bookedSet.has(d), isPast = d < todayIso;
    const isEdge = d === range.start || d === range.end;
    const inRange = range.start && d > range.start && d < end;
    cells.push(
      <button key={d} type="button" onClick={()=>pick(d)} disabled={isBooked || isPast}
        className={`cal-day${isEdge?" edge":""}${inRange?" in":""}${isBooked?" booked":""}${d===todayIso?" today":""}`}
        aria-label={isBooked ? `${fmtDate(d)} (${t("Booked")})` : fmtDate(d)}>
        {n}
      </button>
    );
  }

  return (
    <div className="cal">
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"10px" }}>
        <button type="button" className="cal-nav" onClick={()=>setOffset(o=>Math.max(0,o-1))} disabled={offset===0} aria-label={t("Previous month")}>‹</button>
        <div style={{ fontWeight:600, fontSize:"14px" }}>{fmtMonth(first)}</div>
        <button type="button" className="cal-nav" onClick={()=>setOffset(o=>Math.min(5,o+1))} aria-label={t("Next month")}>›</button>
      </div>
      <div className="cal-grid">
        {[t("Mo"),t("Tu"),t("We"),t("Th"),t("Fr"),t("Sa"),t("Su")].map(w=><div key={w} className="cal-w">{w}</div>)}
        {cells}
      </div>
      <div style={{ display:"flex", gap:"14px", fontSize:"11px", color:"var(--muted)", marginTop:"10px" }}>
        <span><span className="cal-key" style={{ background:"var(--green)" }} /> {t("Your dates")}</span>
        <span><span className="cal-key" style={{ background:"var(--soft2)", textDecoration:"line-through" }} /> {t("Booked")}</span>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────
// Lets a clickable card work with the keyboard and screen readers (Tab, then Enter or Space).
const pressable = (fn, label) => ({
  role:"button", tabIndex:0, "aria-label":label,
  onKeyDown:e => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); fn(); } },
});

export default function App() {
  // #privacy and #terms (or /privacy, /terms) open the legal pages directly.
  const legalFromUrl = () => {
    const h = location.hash.slice(1), p = location.pathname.replace(/^\/+|\/+$/g, "");
    return ["privacy","terms","help"].includes(h) ? h : ["privacy","terms","help"].includes(p) ? p : null;
  };
  const [screen, setScreen]           = useState(() => legalFromUrl() || "home");
  const [online, setOnline]           = useState(() => typeof navigator === "undefined" || navigator.onLine !== false);
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    window.addEventListener("online", up); window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  useEffect(() => {
    const h = () => { const l = legalFromUrl(); if (l) { setScreen(l); window.scrollTo(0, 0); } const it = itemFromHash(); if (it) setDeepLink(it); };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  const [cat, setCat]                 = useState("all");
  const [search, setSearch]           = useState("");
  const [lang, setLang]               = useState(() => { try { return localStorage.getItem("lend-lang") || "az"; } catch { return "az"; } });
  useLanguage(lang); // everything rendered below reads the current language
  const [theme, setTheme]             = useState(() => {
    try { const v = localStorage.getItem("lend-theme"); if (v) return v; } catch {}
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  const [rawListings, setListings]    = useState(LISTINGS);
  const [dbItems, setDbItems]         = useState([]); // real listings from the database
  const [liveReqs, setLiveReqs]       = useState([]); // real Ask Baku requests
  const [myRentalsList, setMyRentalsList] = useState([]);
  const [ownerRentals, setOwnerRentals]   = useState([]);
  const [convos, setConvos]           = useState([]);
  const [realMsgs, setRealMsgs]       = useState([]);
  const [codeInputs, setCodeInputs]   = useState({});
  const [authError, setAuthError]     = useState("");
  const [busy, setBusy]               = useState(false);
  const [newPwOpen, setNewPwOpen]     = useState(false);
  const [newPw, setNewPw]             = useState("");
  const [editing, setEditing]         = useState(null); // listing being edited
  const [editForm, setEditForm]       = useState(null);
  const [helpOpen, setHelpOpen]       = useState(null); // open FAQ index
  const [supportMsgs, setSupportMsgs] = useState([]);
  const [supportInput, setSupportInput] = useState("");
  const [reporting, setReporting]     = useState(null); // listing being reported
  const [reportReason, setReportReason] = useState("");
  const [adminTab, setAdminTab]       = useState("support");
  // Launch switch: the LEND team can hide the example items once real people list things.
  const [showSamples, setShowSamples] = useState(true);
  const [stats, setStats]             = useState(null);
  const [ratingStats, setRatingStats] = useState([]);
  const [bannedIds, setBannedIds]     = useState([]);
  const [pushOn, setPushOn]           = useState("unsupported");
  const [adminInbox, setAdminInbox]   = useState([]);
  const [adminThread, setAdminThread] = useState(null); // { userId, name }
  const [adminReports, setAdminReports] = useState([]);
  const [bellOpen, setBellOpen]       = useState(false);
  const [activity, setActivity]       = useState({ messages:[], bookings:[], support:[] });
  const [recent, setRecent]           = useState(() => { try { return JSON.parse(localStorage.getItem("lend-recent") || "[]"); } catch { return []; } });
  const [dbLoaded, setDbLoaded]       = useState(!LIVE);
  const itemFromHash = () => { const m = (typeof location !== "undefined" ? location.hash : "").match(/^#item-(\d+)$/); return m ? Number(m[1]) : null; };
  const [deepLink, setDeepLink]       = useState(itemFromHash);
  const [selected, setSelected]       = useState(null);
  const [ownerView, setOwnerView]     = useState(null); // owner name for the profile screen
  const [range, setRange]             = useState({ start:null, end:null }); // selected rental dates
  const [delivery, setDelivery]       = useState(false);
  const [split, setSplit]             = useState(1); // number of people sharing the cost
  const [metroFilter, setMetroFilter] = useState("all");
  const [sort, setSort]               = useState("popular"); // popular | price-asc | price-desc | rating
  const [insuredOnly, setInsuredOnly] = useState(false);
  const [monthlyOnly, setMonthlyOnly] = useState(false);
  const [maxPrice, setMaxPrice]       = useState(0); // 0 = any
  const [pickupPhotos, setPickupPhotos] = useState([null, null, null]);
  const [photoBusy, setPhotoBusy] = useState(null);
  const [alerts, setAlerts]           = useState([]);
  const [offerPick, setOfferPick]     = useState(null);
  const [booking, setBooking]         = useState(null);
  const [pickupVideo, setPickupVideo] = useState(null);
  const [requests, setRequests]       = useState(SAMPLE_REQUESTS);
  const [askForm, setAskForm]         = useState({ what:"", when:"This weekend", metro:"28 May", budget:"" });
  const [offered, setOffered]         = useState([]);
  const [chats, setChats]             = useState({}); // listing id -> messages
  const [chatWith, setChatWith]       = useState(null); // listing whose owner you're messaging
  const [chatInput, setChatInput]     = useState("");
  const [installEvt, setInstallEvt]   = useState(null); // Android/desktop install prompt
  const [installHelp, setInstallHelp] = useState(false);
  const [saved, setSaved]             = useState(() => { try { return JSON.parse(localStorage.getItem("lend-saved") || "[]"); } catch { return []; } });
  const [user, setUser]               = useState(null); // null = logged out
  const [showAuth, setShowAuth]       = useState(false);
  const [authMode, setAuthMode]       = useState("login"); // login | signup
  const [authStep, setAuthStep]       = useState(0); // 0=creds, 1=verify, 2=done
  const [authForm, setAuthForm]       = useState({ name:"", email:"", password:"" });
  const [adult, setAdult]             = useState(false);
  const [delOpen, setDelOpen]         = useState(false);
  const [delText, setDelText]         = useState("");
  const [verifyStep, setVerifyStep]   = useState(0); // 0=id, 1=selfie, 2=done
  const [listStep, setListStep]       = useState(0);
  const [listForm, setListForm]       = useState(EMPTY_LIST_FORM);
  const [bookingDone, setBookingDone] = useState(false);
  const [dashTab, setDashTab]         = useState("overview"); // overview | listings | bookings | earnings | settings
  const [scrolled, setScrolled]       = useState(false);
  const [notif, setNotif]             = useState(null);
  const [mobileMenu, setMobileMenu]   = useState(false);

  useEffect(() => {
    const h = e => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  const standalone = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone);
  const isIOS = typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("lend-theme", theme); } catch {}
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem("lend-lang", lang); } catch {}
  }, [lang]);

  // Listings with their text in the current language.
  const localize = l => ({ ...l, title:t(l.title), desc:t(l.desc), rules:l.rules.map(r=>t(r)), availability:t(l.availability) });
  const samplesOn = !LIVE || showSamples;
  // Real ratings: average stars and completed rentals per item and per owner.
  const withStats = l => {
    if (!l.real) return l;
    const own = ratingStats.filter(x => x.owner_id === l.ownerId), mine = ratingStats.find(x => x.listing_id === l.dbId);
    const n = own.reduce((a, x) => a + x.ratings, 0);
    const ownerAvg = n ? +(own.reduce((a, x) => a + (x.avg_rating || 0) * x.ratings, 0) / n).toFixed(1) : 5;
    return { ...l, rating: mine?.avg_rating ? +mine.avg_rating : 5, reviews: mine?.ratings || 0, rentals: mine?.rentals || 0,
      ownerRating: ownerAvg, ownerReviews: n, ownerRentals: own.reduce((a, x) => a + x.rentals, 0) };
  };
  const listings = [...dbItems, ...(samplesOn ? rawListings : [])].map(l => ({ ...localize(withStats(l)), example: LIVE && !l.real,
    // Examples must not look like they have real ratings or rental history on the live site.
    ...(LIVE && !l.real ? { reviews:0, rentals:0 } : {}) }));

  // A database row in the shape the screens use.
  const fromDb = r => ({
    id:api.toAppId(r.id), dbId:r.id, real:true, ownerId:r.owner_id, cat:r.cat, title:r.title, desc:r.description || "",
    photo:r.photo_url, video:r.video_url, owner:r.owner?.name || "LEND", ownerRating:5,
    ownerJoined:(r.owner?.created_at || r.created_at || "").slice(0,4), ownerAvatar:r.owner?.avatar_url || null, city:r.city, metro:r.metro,
    price:r.price, priceWeek:r.price_week, priceMonth:r.price_month, monthly:!!r.monthly,
    deposit:r.deposit, retail:r.retail, rules:r.rules || [], rating:5, reviews:0,
    color:"#1A1A2E", emoji:CATS.find(c=>c.id===r.cat)?.icon || "📦", insured:r.deposit > 0, verified:false,
    availability:"Available now", bookedDates:[], active:r.active,
  });
  const loadUser = async au => {
    try {
      const p = await api.getProfile(au.id);
      let verified = false; try { verified = localStorage.getItem(`lend-verified-${au.id}`) === "1"; } catch {}
      setUser({ id:au.id, email:au.email, name:p.name || au.email.split("@")[0], points:p.points, joined:p.created_at.slice(0,4), verified, avatar:p.avatar_url, isAdmin:p.is_admin, banned:!!p.banned });
    } catch {}
  };
  const refreshPoints = () => { if (LIVE && user?.id) api.getProfile(user.id).then(p=>setUser(u=>u ? { ...u, points:p.points } : u)).catch(()=>{}); };
  const loadRequests = () => api.fetchRequests().then(setLiveReqs).catch(()=>{});
  useEffect(() => { if (LIVE && screen === "ask") loadRequests(); }, [screen]);
  useEffect(() => { if (LIVE && user?.id) api.fetchAlerts().then(setAlerts).catch(() => {}); else setAlerts([]); }, [user?.id]);
  const alertWanted = () => ({ query: search.trim().toLowerCase().slice(0, 60), cat: cat === "all" || cat === "kits" ? null : cat });
  const alertLabel = a => [a.query && `“${a.query}”`, a.cat && t(CATS.find(c => c.id === a.cat)?.label || a.cat)].filter(Boolean).join(" · ");
  const findAlert = () => { const w = alertWanted(); return alerts.find(a => a.query === w.query && (a.cat || null) === w.cat); };
  const toggleAlert = async () => {
    if (!user) { setAuthMode("signup"); setShowAuth(true); return; }
    const found = findAlert();
    try {
      if (found) { await api.removeAlert(found.id); setAlerts(xs => xs.filter(x => x.id !== found.id)); showNotif("Alert removed"); return; }
      const w = alertWanted(); if (!w.query && !w.cat) return;
      const row = await api.addAlert(w.query, w.cat);
      if (row) setAlerts(xs => [row, ...xs]);
      showNotif(pushOn === "on" ? "Done! We'll notify you when it's listed 🔔" : "Alert saved. Turn on notifications so we can tell you 🔔");
    } catch (e) { showNotif(e.message, "error"); }
  };
  const renderAlertBar = (big = false) => {
    if (!LIVE) return null;
    const w = alertWanted(); if (!w.query && !w.cat) return null;
    const on = !!findAlert();
    return big
      ? <button className={`btn btn-lg ${on ? "btn-outline" : "btn-dark"}`} onClick={toggleAlert} aria-pressed={on}>{on ? t("✓ We'll notify you") : t("🔔 Notify me when it's listed")}</button>
      : (
        <div className="card" style={{ padding:"12px 16px", marginBottom:"16px", display:"flex", gap:"12px", alignItems:"center", flexWrap:"wrap", background:"var(--soft)", border:"none" }}>
          <span style={{ fontSize:"20px" }}>🔔</span>
          <div style={{ flex:"1 1 200px", minWidth:0, fontSize:"13px", color:"var(--ink2)", lineHeight:1.5 }}>
            {on ? t("We'll notify you when a new {what} is listed.", { what:alertLabel(w) }) : t("Not quite right? Get a phone alert when someone lists {what}.", { what:alertLabel(w) })}
          </div>
          <button className={`btn ${on ? "btn-outline" : "btn-dark"}`} style={{ fontSize:"13px", padding:"8px 14px" }} onClick={toggleAlert} aria-pressed={on}>{on ? t("Turn off") : t("Notify me")}</button>
        </div>
      );
  };
  useEffect(() => {
    if (!LIVE) return;
    api.fetchListings().then(rows => setDbItems(rows.map(fromDb))).catch(() => {}).finally(() => setDbLoaded(true));
    api.listingStats().then(setRatingStats).catch(() => {});
    api.getSetting("show_samples").then(v => { if (v === false) setShowSamples(false); }).catch(() => {});
    api.track("visit");
    loadRequests();
    const { data:sub } = api.sb().auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setNewPwOpen(true);
      setTimeout(() => { if (session?.user) loadUser(session.user); else setUser(null); }, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => { try { localStorage.setItem("lend-saved", JSON.stringify(saved)); } catch {} }, [saved]);

  // A kit looks like one listing: combined price (minus the kit discount), deposits and booked days.
  const kitListing = kit => {
    const items = kit.items.map(id => listings.find(l => l.id === id)).filter(Boolean);
    const sum = f => items.reduce((a, l) => a + (l[f] || 0), 0);
    const owners = new Set(items.map(l => l.owner)).size;
    return {
      id:kit.id, isKit:true, example:LIVE, kitItems:items, cat:"kits", emoji:kit.emoji, color:"#1A1A1A",
      title:t(kit.title), desc:t(kit.desc), photo:items[0].photo, photos:items.map(l => l.photo),
      owner:t("{n} owners", { n:owners }), ownerRating:5, ownerJoined:"", city:"Baku", metro:items[0].metro,
      price:Math.round(sum("price") * (1 - KIT_DISCOUNT)), fullPrice:sum("price"),
      priceWeek:Math.round(items.reduce((a, l) => a + weekRate(l), 0) * (1 - KIT_DISCOUNT)), monthly:false,
      deposit:sum("deposit"), retail:sum("retail"),
      rating:+(items.reduce((a, l) => a + l.rating, 0) / items.length).toFixed(1), reviews:sum("reviews"),
      rules:[t("Each item follows its owner's rules")], insured:items.every(l => l.insured), verified:true,
      availability:t("Available now"), bookedDates:[...new Set(items.flatMap(l => l.bookedDates))],
    };
  };
  const month = new Date().getMonth() + 1;
  const inSeason = k => (KITS.find(x => x.id === k.id)?.season || []).includes(month);
  const kits = (samplesOn ? KITS : []).map(kitListing).sort((a, b) => inSeason(b) - inSeason(a));
  const findItem = id => listings.find(l => l.id === id) || kits.find(k => k.id === id);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  const addPoints = n => setUser(u => u ? { ...u, points:(u.points || 0) + n } : u);
  const showNotif = (msg, type="success") => {
    setNotif({ msg, type });
    setTimeout(() => setNotif(null), 3500);
  };

  const q = search.trim().toLowerCase();
  const filtered = (cat === "kits" ? kits : listings).filter(l => {
    const mc = cat === "all" || cat === "kits" || l.cat === cat;
    const ms = !q || [l.title, l.city, l.cat, l.metro || "", l.desc].some(f => f.toLowerCase().includes(q));
    const mm = metroFilter === "all" || l.metro === metroFilter;
    const mi = (!insuredOnly || l.deposit > 0) && (!monthlyOnly || l.monthly);
    const mp = !maxPrice || l.price <= maxPrice;
    return mc && ms && mm && mi && mp;
  }).sort((a, b) =>
    sort === "price-asc" ? a.price - b.price :
    sort === "price-desc" ? b.price - a.price :
    sort === "rating" ? b.rating - a.rating :
    b.reviews - a.reviews
  );

  // Rental length in days (inclusive), from the picked date range.
  const days = range.start ? dayDiff(range.start, range.end || range.start) + 1 : 1;

  const openListing = item => {
    if (!item.isKit) setRecent(r => { const n = [item.id, ...r.filter(x => x !== item.id)].slice(0, 8); try { localStorage.setItem("lend-recent", JSON.stringify(n)); } catch {} return n; });
    if (LIVE) api.track("view");
    if (LIVE && item.real) api.bookedDates(item.dbId).then(ds => setDbItems(xs => xs.map(x => x.id === item.id ? { ...x, bookedDates:ds } : x))).catch(()=>{});
    setSelected(item);
    setRange({ start:null, end:null });
    setDelivery(false);
    setSplit(1);
    setScreen("listing");
    window.scrollTo(0, 0);
  };

  // Share an item: the link opens LEND straight on that item.
  const shareItem = async item => {
    const url = `${location.origin}${location.pathname}#item-${item.id}`;
    try {
      if (navigator.share) { await navigator.share({ title:item.title, text:t("Rent “{x}” on LEND", { x:item.title }), url }); return; }
    } catch (e) { if (e?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); showNotif("Link copied. Paste it in WhatsApp 📋"); }
    catch { showNotif(url, "error"); }
  };
  // Open the item from a shared link once the listings are loaded.
  useEffect(() => {
    if (!deepLink || !dbLoaded) return;
    const it = [...dbItems, ...rawListings].find(l => l.id === deepLink);
    setDeepLink(null);
    try { history.replaceState(null, "", location.pathname + location.search); } catch {}
    if (it) { openListing(localize(it)); return; }
    if (LIVE && api.isReal(deepLink)) {
      api.fetchListing(api.toDbId(deepLink)).then(row => {
        if (!row) { showNotif("This item is no longer available.", "error"); return; }
        const item = fromDb(row);
        setDbItems(xs => xs.some(x => x.id === item.id) ? xs : [item, ...xs]);
        openListing(localize(item));
      }).catch(() => showNotif("This item is no longer available.", "error"));
    } else showNotif("This item is no longer available.", "error");
  }, [dbLoaded, dbItems, deepLink]);

  // Notification bell: new messages, new bookings of my items, replies from the team.
  const seenKey = () => `lend-seen-${user?.id}`;
  const lastSeen = () => { try { return localStorage.getItem(seenKey()) || new Date(Date.now() - 7*864e5).toISOString(); } catch { return new Date(Date.now() - 7*864e5).toISOString(); } };
  const markSeen = () => { try { localStorage.setItem(seenKey(), new Date().toISOString()); } catch {} setActivity({ messages:[], bookings:[], support:[] }); };
  useEffect(() => {
    if (!LIVE || !user?.id) return;
    const poll = () => api.activitySince(user.id, lastSeen()).then(setActivity).catch(()=>{});
    poll(); const timer = setInterval(poll, 25000); return () => clearInterval(timer);
  }, [user?.id]);
  const unread = activity.messages.length + activity.bookings.length + activity.support.length;

  // Esc closes the open window.
  useEffect(() => {
    const h = e => { if (e.key === "Escape") { setBellOpen(false); setChatWith(null); setEditing(null); setReporting(null); setShowAuth(false); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const go = s => {
    setScreen(s); window.scrollTo(0, 0); setBellOpen(false);
    try {
      if (s === "privacy" || s === "terms" || s === "help") { if (location.hash !== "#" + s) location.hash = s; }
      else if (legalFromUrl()) history.replaceState(null, "", "/" + location.search);
    } catch {}
  };

  // Read a picked image file into a data URL so it can be shown right away.
  const readPhoto = (file, done) => {
    if (!file || !file.type.startsWith("image/")) return;
    const r = new FileReader();
    r.onload = () => done(r.result);
    r.readAsDataURL(file);
  };

  const toggleSave = (id, e) => {
    e?.stopPropagation();
    if (!user) { setShowAuth(true); setAuthMode("signup"); return; }
    setSaved(s => s.includes(id) ? s.filter(x=>x!==id) : [...s, id]);
    showNotif(saved.includes(id) ? t("Removed from saved") : t("Saved ❤️"));
  };

  const handleBook = async () => {
    if (LIVE && !selected.real) return; // example items cannot be booked
    if (!user) { setShowAuth(true); setAuthMode("signup"); return; }
    if (!range.start) { showNotif(t("Pick your dates first"), "error"); return; }
    const end = range.end || range.start;
    if (days > maxDays(selected)) { showNotif(t(selected.monthly ? "You can book up to 3 months." : "This owner rents for up to 27 days. Pick fewer days."), "error"); return; }
    if (LIVE && selected.real) {
      if (selected.ownerId === user.id) { showNotif("This is your own item", "error"); return; }
      setBusy(true);
      try {
        const res = await api.createBooking(selected.dbId, range.start, end, delivery);
        const raw = dbItems.find(l => l.id === selected.id) || selected;
        setBooking({ item:raw, real:true, dbId:res.id, start:range.start, end, days:res.days, delivery, split,
          paid:[true, ...Array(Math.max(0, split-1)).fill(false)], ...quote(raw, res.days, delivery), total:res.total,
          status:"booked", code:res.code, points:res.days * 10 });
        setDbItems(xs => xs.map(x => x.id === selected.id ? { ...x, bookedDates:[...x.bookedDates, ...datesBetween(range.start, end)] } : x));
        setPickupPhotos([null, null, null]); setPickupVideo(null); setBookingDone(true);
        refreshPoints(); go("booked"); showNotif("Booking confirmed! 🎉");
      } catch (e) {
        showNotif(e.message === "DATES_TAKEN" ? "Those dates were just booked. Pick other dates." : e.message === "TOO_LONG" ? "This owner rents for up to 27 days. Pick fewer days." : e.message, "error");
      } finally { setBusy(false); }
      return;
    }
    const b = { item:rawListings.find(l=>l.id===selected.id) || selected, start:range.start, end, days, delivery, split, paid:[true, ...Array(Math.max(0, split-1)).fill(false)], ...quote(selected, days, delivery) };
    setBooking({ ...b, status:"booked", code:String(Math.floor(100000 + Math.random() * 900000)), points:days * 10 });
    addPoints(days * 10);
    const ids = selected.isKit ? KITS.find(k => k.id === selected.id).items : [selected.id];
    setListings(ls => ls.map(l => ids.includes(l.id)
      ? { ...l, bookedDates:[...l.bookedDates, ...datesBetween(range.start, end)] } : l));
    setPickupPhotos([null, null, null]);
    setPickupVideo(null);
    setBookingDone(true);
    go("booked");
    showNotif(t("Booking confirmed! 🎉"));
  };

  useEffect(() => { if (showAuth) setAuthError(""); }, [showAuth]);
  useEffect(() => { setBellOpen(false); }, [screen]);

  // When the owner scans the code, the booking's status changes on the server.
  useEffect(() => {
    if (!LIVE || !booking?.dbId) return;
    let last = booking.status;
    const apply = row => {
      if (!row || row.status === last) return;
      last = row.status;
      setBooking(b => b && b.dbId === row.id ? { ...b, status:row.status, pickupAt: row.picked_up_at ? new Date(row.picked_up_at).toTimeString().slice(0,5) : b.pickupAt } : b);
      if (row.status === "active") showNotif("Pickup confirmed. Enjoy! 🙌");
      if (row.status === "closed") { refreshPoints(); showNotif("Return confirmed. Thanks! ✓"); }
    };
    const stop = api.watchBooking(booking.dbId, apply);
    // Backup for networks that block live connections: check every 5 seconds.
    const timer = setInterval(() => { if (last !== "closed" && last !== "cancelled") api.bookingStatus(booking.dbId).then(apply).catch(()=>{}); }, 5000);
    return () => { stop(); clearInterval(timer); };
  }, [booking?.dbId]);

  const [bookSeen, setBookSeen] = useState(false);
  useEffect(() => {
    setBookSeen(false);
    if (screen !== "listing" || !window.IntersectionObserver) return;
    const el = document.getElementById("book-card");
    if (!el) return;
    const o = new IntersectionObserver(([e]) => setBookSeen(e.isIntersecting), { rootMargin:"0px 0px -120px 0px" });
    o.observe(el);
    return () => o.disconnect();
  }, [screen, selected?.id, dbLoaded]);

  const handleLogin = async () => {
    if (LIVE) {
      const { name, email, password } = authForm;
      setAuthError("");
      if (!/^\S+@\S+\.\S+$/.test(email)) { setAuthError(t("Enter a valid email address.")); return; }
      if (authMode === "reset") {
        setBusy(true);
        try { await api.sendPasswordReset(email.trim()); setShowAuth(false); showNotif("Check your email for a link to choose a new password."); }
        catch (e) { setAuthError(e.message); } finally { setBusy(false); }
        return;
      }
      if (password.length < 6) { setAuthError(t("The password needs at least 6 characters.")); return; }
      if (authMode === "signup" && !name.trim()) { setAuthError(t("Enter your name.")); return; }
      if (authMode === "signup" && !adult) { setAuthError(t("Please confirm you are 18 or older.")); return; }
      setBusy(true);
      try {
        if (authMode === "signup") await api.signUp(name.trim(), email.trim(), password);
        else await api.signIn(email.trim(), password);
        setShowAuth(false); setAuthForm({ name:"", email:"", password:"" });
        showNotif(authMode === "signup" ? "Account created! 🎉" : "Welcome back! 👋");
      } catch (e) {
        const m = e.message || "";
        setAuthError(/Invalid login/i.test(m) ? t("Wrong email or password.") : /already registered/i.test(m) ? t("This email already has an account. Log in instead.") : m);
      } finally { setBusy(false); }
      return;
    }
    const u = { name: authForm.name || "Rashid", email: authForm.email || "rashid@email.com", verified: false, joined:"2025", totalRentals:0, totalEarnings:0, points:0 };
    setUser(u);
    setShowAuth(false);
    setAuthStep(0);
    setAuthForm({ name:"", email:"", password:"" });
    showNotif(t("Welcome back! 👋"));
  };

  const handleVerifyDone = () => {
    setUser(u => ({ ...u, verified:true }));
    try { if (user?.id) localStorage.setItem(`lend-verified-${user.id}`, "1"); } catch {}
    setVerifyStep(0);
    go(selected ? "listing" : "home");
    showNotif(t("Identity verified ✓"));
  };

  const submitListing = async () => {
    if (LIVE) {
      if (!user) { setAuthMode("signup"); setShowAuth(true); return; }
      if (!listForm.title.trim()) { showNotif("Give your item a name first", "error"); return; }
      setBusy(true);
      try {
        const photo_url = listForm.photo ? await api.uploadMedia(user.id, listForm.photo) : null;
        const video_url = listForm.video ? await api.uploadMedia(user.id, listForm.video) : null;
        const row = await api.createListing({
          title:listForm.title.trim(), description:listForm.desc, cat:listForm.cat, city:listForm.city,
          metro:listForm.city === "Baku" ? listForm.metro : null, price:parseInt(listForm.price) || 20,
          price_week:formTiers({ ...listForm, price:listForm.price || "20" }).w,
          price_month:formTiers({ ...listForm, price:listForm.price || "20" }).m,
          monthly:!!listForm.monthly,
          deposit:parseInt(listForm.deposit) || 0, retail:parseInt(listForm.retail) || null,
          rules:listForm.rules ? listForm.rules.split("\n").map(x=>x.trim()).filter(Boolean) : [], photo_url, video_url,
        });
        setDbItems(xs => [fromDb(row), ...xs]);
        setListStep(4); refreshPoints(); showNotif("Item listed successfully! 🎉");
      } catch (e) { showNotif(e.message, "error"); } finally { setBusy(false); }
      return;
    }
    const newItem = {
      id: Math.max(...rawListings.map(l=>l.id)) + 1,
      cat: listForm.cat,
      title: listForm.title,
      owner: user?.name || "You",
      ownerRating: 5.0, ownerJoined:"2025",
      city: listForm.city,
      price: parseInt(listForm.price) || 20,
      priceWeek: formTiers({ ...listForm, price:listForm.price || "20" }).w,
      priceMonth: formTiers({ ...listForm, price:listForm.price || "20", monthly:true }).m,
      monthly: !!listForm.monthly,
      deposit: parseInt(listForm.deposit) || 50,
      rating: 5.0, reviews: 0,
      color: "#1A1A2E",
      emoji: CATS.find(c=>c.id===listForm.cat)?.icon || "📦",
      photo: listForm.photo,
      video: listForm.video,
      metro: listForm.city === "Baku" ? listForm.metro : null,
      retail: parseInt(listForm.retail) || null,
      desc: listForm.desc,
      rules: listForm.rules ? listForm.rules.split("\n").filter(Boolean) : [],
      insured: false, verified: true,
      availability: t("Available now"),
      bookedDates: [],
    };
    setListings(l => [newItem, ...l]);
    setListStep(4);
    addPoints(100);
    showNotif(t("Item listed successfully! 🎉"));
  };

  // Items the signed-in user listed this session, followed by demo listings.
  const myListings = LIVE
    ? listings.filter(l => l.real && user && l.ownerId === user.id)
    : [...listings.filter(l => user && l.owner === user.name), ...DEMO_OWNER_LISTINGS.map(localize)];

  const allRequests = [
    ...liveReqs.map(r => ({ id:"db"+r.id, dbId:r.id, real:true, who:r.author?.name || "LEND", what:r.what, when:r.when_key, metro:r.metro, budget:r.budget,
      answers:(r.offers || []).length, offers:r.offers || [], mine: !!user && r.user_id === user.id, offeredByMe: !!user && (r.offers || []).some(o => o.user_id === user.id) })),
    ...requests.filter(r => samplesOn || r.mine).map(r => ({ ...r, example: LIVE && !r.mine })),
  ];
  // Dashboard data from the server.
  const loadDashboard = () => {
    if (!LIVE || !user?.id) return;
    api.myRentals(user.id).then(setMyRentalsList).catch(()=>{});
    api.rentalsOfMyItems(user.id).then(setOwnerRentals).catch(()=>{});
    api.myConversations().then(setConvos).catch(()=>{});
    refreshPoints();
  };
  useEffect(() => { if (screen === "dashboard") loadDashboard(); }, [screen, dashTab, user?.id]);
  const STATUS_LABEL = { booked:"Booked", active:"Picked up", closed:"Deposit back", cancelled:"Cancelled" };
  const earned = ownerRentals.filter(r => r.status === "closed").reduce((a, r) => a + Math.round(r.total * OWNER_SHARE), 0);
  const thisMonth = ownerRentals.filter(r => r.status === "closed" && r.start_date.slice(0,7) === iso(today()).slice(0,7)).reduce((a, r) => a + Math.round(r.total * OWNER_SHARE), 0);
  const pending = ownerRentals.filter(r => r.status === "booked" || r.status === "active").reduce((a, r) => a + Math.round(r.total * OWNER_SHARE), 0);
  const ownerRows = () => LIVE
    ? ownerRentals.map(r => ({ id:r.id, item:r.listing?.title || "", renter:r.renter?.name || t("Renter"), days:r.days, total:r.total, date:fmtRange(r.start_date, r.end_date), status:r.status === "closed" ? "completed" : r.status === "booked" ? "pending" : "active", avatar:(r.renter?.name || "R")[0] }))
    : OWNER_BOOKINGS();
  // ── Support chat and admin data ──
  const loadSupport = () => { if (LIVE && user?.id) api.fetchSupport(user.id).then(setSupportMsgs).catch(()=>{}); };
  useEffect(() => {
    if (screen !== "help" || !LIVE || !user?.id) return;
    loadSupport(); const timer = setInterval(loadSupport, 5000); return () => clearInterval(timer);
  }, [screen, user?.id]);
  const sendSupportMsg = async () => {
    const v = supportInput.trim(); if (!v) return;
    if (!user) { setAuthMode("signup"); setShowAuth(true); return; }
    setSupportInput("");
    if (!LIVE) {
      setSupportMsgs(ms => [...ms, { id:Date.now(), from_team:false, body:v }]);
      setTimeout(() => setSupportMsgs(ms => [...ms, { id:Date.now()+1, from_team:true, body:t("Thanks! The LEND team usually answers within a day.") }]), 900);
      return;
    }
    try { await api.sendSupport(user.id, v); loadSupport(); } catch (e) { showNotif(e.message, "error"); }
  };
  const loadAdmin = () => {
    if (!LIVE || !user?.isAdmin) return;
    api.supportInbox().then(setAdminInbox).catch(()=>{});
    api.fetchReports().then(setAdminReports).catch(()=>{});
    if (adminThread) api.fetchSupport(adminThread.userId).then(setSupportMsgs).catch(()=>{});
  };
  useEffect(() => {
    if (screen !== "admin") return;
    loadAdmin(); const timer = setInterval(loadAdmin, 6000); return () => clearInterval(timer);
  }, [screen, user?.isAdmin, adminThread?.userId]);

  // ── Edit a listing and its unavailable days ──
  const openEdit = async item => {
    if (!LIVE || !item.real) { showNotif("Editing works on the real website for your own items.", "error"); return; }
    const raw = dbItems.find(x => x.id === item.id) || item;
    setEditing(raw);
    setEditForm({ title:raw.title, desc:raw.desc, price:String(raw.price),
      weekOff:String(raw.priceWeek ? offOf(raw, raw.priceWeek) : DEFAULT_WEEK_OFF), monthOff:String(raw.priceMonth ? offOf(raw, raw.priceMonth) : DEFAULT_MONTH_OFF), monthly:!!raw.monthly, deposit:String(raw.deposit || 0), metro:raw.metro || "28 May", photo:null, blocked:[], origBlocked:[], booked:[] });
    try {
      const [blocks, all] = await Promise.all([api.fetchBlocks(raw.dbId), api.bookedDates(raw.dbId)]);
      setEditForm(f => f && ({ ...f, blocked:blocks, origBlocked:blocks, booked:all.filter(d => !blocks.includes(d)) }));
    } catch {}
  };
  const saveEdit = async () => {
    const f = editForm, it = editing;
    if (!f.title.trim()) { showNotif("Give your item a name first", "error"); return; }
    setBusy(true);
    try {
      const daily = parseInt(f.price) || it.price;
      const fields = { title:f.title.trim(), description:f.desc, price:daily, deposit:parseInt(f.deposit) || 0, metro: it.city === "Baku" ? f.metro : it.metro,
        price_week: formTiers({ ...f, price:String(daily) }).w,
        price_month: formTiers({ ...f, price:String(daily) }).m, monthly: !!f.monthly };
      if (f.photo) fields.photo_url = await api.uploadMedia(user.id, f.photo);
      const row = await api.updateListing(it.dbId, fields);
      await api.saveBlocks(it.dbId, f.blocked.filter(d => !f.origBlocked.includes(d)), f.origBlocked.filter(d => !f.blocked.includes(d)));
      setDbItems(xs => xs.map(x => x.id === it.id ? { ...fromDb(row), bookedDates:[...f.booked, ...f.blocked] } : x));
      setEditing(null); showNotif("Changes saved");
    } catch (e) { showNotif(e.message, "error"); } finally { setBusy(false); }
  };

  const openRealBooking = async r => {
    try {
      const code = await api.bookingCode(r.id);
      const raw = fromDb(r.listing);
      setBooking({ item:raw, real:true, dbId:r.id, start:r.start_date, end:r.end_date, days:r.days, delivery:r.delivery,
        split:1, paid:[true], ...quote(raw, r.days, r.delivery), total:r.total, status:r.status, code, points:r.days * 10,
        pickupAt: r.picked_up_at ? new Date(r.picked_up_at).toTimeString().slice(0,5) : null, rating:r.rating,
        late: !!(r.returned_at && r.returned_at.slice(0,10) > r.end_date) });
      const ph = r.pickup_photos || [];
      setPickupPhotos([0,1,2].map(i => ph[i] || null)); setPickupVideo(null);
      go("booked");
    } catch (e) { showNotif(e.message, "error"); }
  };
  const confirmCode = async r => {
    try {
      const st = await api.confirmHandover(r.id, codeInputs[r.id] || "");
      setCodeInputs(c => ({ ...c, [r.id]:"" }));
      showNotif(st === "active" ? "Pickup confirmed. Enjoy! 🙌" : "Return confirmed. Thanks! ✓");
      loadDashboard();
    } catch (e) { showNotif(/Wrong code/.test(e.message) ? "That code is not right. Check the renter's screen." : e.message, "error"); }
  };

  // Weekly and monthly price inputs, used when listing and when editing.
  const renderTierInputs = (f, setF) => {
    const { d, wOff, mOff, w, m } = formTiers(f);
    const pctPicker = ({ value, field, options, min = 0 }) => (
      <div className="pct-row">
        {options.map(o => (
          <button key={o} type="button" className={`pct ${value === o ? "on" : ""}`} disabled={o < min} onClick={()=>setF(x=>({ ...x, [field]:String(o) }))}>{o === 0 ? t("No discount") : `−${o}%`}</button>
        ))}
        <span className={`tier-input${!options.includes(value) ? " on" : ""}`}><input type="number" min="0" max="90" inputMode="numeric" value={options.includes(Number(f[field])) ? "" : f[field]} placeholder={t("other")} onFocus={e=>e.target.select()} onChange={e=>setF(x=>({ ...x, [field]:e.target.value }))} aria-label={t("Your own %")} />%</span>
      </div>
    );
    return (
      <div className="tier-box">
        <div style={{ fontSize:"13px", fontWeight:700, color:"var(--ink)" }}>📆 {t("Longer rentals")}</div>
        <div style={{ fontSize:"12px", color:"var(--muted)" }}>{t("Choose how much cheaper longer rentals are. We work out the price for you.")}</div>

        <div className="tier-block">
          <div className="tier-head"><span>{t("Discount from 7 days")}</span><strong>{d ? `₼${w}${t("/day")}` : ""}</strong></div>
          {pctPicker({ value:wOff, field:"weekOff", options:[0, 10, 20, 25, 30] })}
        </div>

        <label className="tier-row" style={{ cursor:"pointer" }}>
          <span>{t("Allow monthly rentals")}<small>{t("Up to 3 months")}</small></span>
          <input type="checkbox" checked={!!f.monthly} onChange={e=>setF(x=>({ ...x, monthly:e.target.checked }))} style={{ width:"20px", height:"20px", accentColor:"var(--green)" }} />
        </label>
        {f.monthly && (
          <div className="tier-block">
            <div className="tier-head"><span>{t("Discount from 28 days")}</span><strong>{d ? `₼${m}${t("/day")} · ₼${m * 30}/${t("month")}` : ""}</strong></div>
            {pctPicker({ value:mOff, field:"monthOff", options:[30, 40, 50, 60], min:wOff })}
            {pctNum(f.monthOff, DEFAULT_MONTH_OFF) < wOff && <div style={{ fontSize:"11px", color:"var(--muted)" }}>{t("The monthly discount is at least as big as the weekly one.")}</div>}
          </div>
        )}
      </div>
    );
  };

  // ── LISTING CARD ──────────────────────────────────────────────────────────
  const renderCard = (item, i) => (
    <div key={item.id} className="card card-hover" onClick={()=>openListing(item)} style={{ animation:`fadeUp 0.45s ease ${Math.min(i,8)*0.04}s both`, overflow:"hidden" }}>
      <ItemPhoto item={item} height="200px">
        <div className="ph-shade" style={{ position:"absolute", inset:0 }} />
        <button className={saved.includes(item.id) ? "heart on" : "heart"} onClick={e=>toggleSave(item.id,e)} aria-label={saved.includes(item.id)?t("Remove from saved"):t("Save")} style={{ position:"absolute", top:"12px", right:"12px", width:"32px", height:"32px", borderRadius:"50%", background:"rgba(255,255,255,0.92)", border:"none", cursor:"pointer", fontSize:"15px", display:"flex", alignItems:"center", justifyContent:"center" }}>
          {saved.includes(item.id) ? "❤️" : "🤍"}
        </button>
        <div style={{ position:"absolute", top:"12px", left:"12px", display:"flex", gap:"4px" }}>
          {item.example && <span className="pill-light" style={{ color:"var(--muted)" }}>{t("Example")}</span>}
          {item.real && item.reviews === 0 && <span className="pill-light">✨ {t("New")}</span>}
          {item.video && <span className="pill-kit">▶ {t("Video")}</span>}
          {item.monthly && !item.isKit && <span className="pill-kit" style={{ background:"rgba(37,99,235,0.92)" }}>📆 {t("Monthly")}</span>}
          {item.isKit && inSeason(item) && <span className="pill-kit" style={{ background:"var(--green)" }}>🗓 {t("In season")}</span>}
          {item.isKit ? <span className="pill-kit">🎁 {t("Ready kit")} · −{KIT_DISCOUNT*100}%</span>
            : null}
        </div>
        <div style={{ position:"absolute", bottom:"10px", left:"12px", right:"12px", display:"flex", justifyContent:"space-between", alignItems:"center", gap:"6px" }}>
          {item.deposit > 0 ? <span className="pill-green">{t("🔒 Deposit ₼{n}", { n:item.deposit })}</span> : <span />}
          {item.retail && <span className="pill-dark">{t("New: ₼{n}", { n:item.retail.toLocaleString("en") })}</span>}
        </div>
      </ItemPhoto>
      <div style={{ padding:"14px 16px 16px" }}>
        <button type="button" className="card-title" onClick={e=>{ e.stopPropagation(); openListing(item); }}>{item.title}</button>
        <div style={{ fontSize:"12px", color:"var(--muted)", marginBottom:"12px", display:"flex", alignItems:"center", gap:"6px", flexWrap:"wrap" }}>
          <MetroTag station={item.metro} city={item.city} />
          {!item.example && <><span style={{ color:"var(--muted2)" }}>·</span>
          <span>{item.owner}</span></>}
          {isSuper(item) && <span className="super">★ {t("Super Lender")}</span>}
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end" }}>
          <div>
            {item.isKit && <span style={{ fontSize:"13px", color:"var(--muted2)", textDecoration:"line-through", marginRight:"4px" }}>₼{item.fullPrice}</span>}
            <span style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:700, color:"var(--ink)" }}>₼{item.price}</span>
            <span style={{ fontSize:"12px", color:"var(--muted2)" }}>{t("/day")}</span>
            <div style={{ fontSize:"11px", color:"var(--green-ink)", fontWeight:600 }}>{item.monthly ? t("₼{n}/month", { n:monthRate(item) * 30 }) : t("₼{n} for a week", { n:weekRate(item) * 7 })}</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:"4px", fontSize:"12px", color:"var(--ink2)", fontWeight:600 }}>
            {item.example ? null : item.reviews > 0 ? <><span style={{ color:"#F59E0B" }}>★</span>{item.rating.toFixed(1)}
            <span style={{ color:"var(--muted2)", fontWeight:400 }}>({item.reviews})</span></> : <span style={{ color:"var(--green-ink)" }}>{t("New")}</span>}
          </div>
        </div>
      </div>
    </div>
  );

  // ── CSS ──────────────────────────────────────────────────────────────────
  const css = `
    ${LIVE ? "" : "@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400;1,600&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,300&family=Lora:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Inter:wght@300;400;500;600;700&display=swap');"}
    :root{
      --bg:#F8F7F4; --card:#fff; --soft:#F7F6F3; --soft2:#F3F4F6; --line:#F0EFEC; --line2:#E5E7EB;
      --ink:#111; --ink2:#374151; --muted:#5B6170; --muted2:#626774; --green:#15803D; --green-ink:#166534; --red-ink:#C8102E; --blue-ink:#1D4ED8; --purple-ink:#6D28D9; --amber-ink:#B45309; --inverse:#111; --nav:rgba(248,247,244,0.97);
      --g50:#F0FDF4; --g100:#DCFCE7; --g200:#BBF7D0; --g800:#166534;
      --y100:#FEF3C7; --y200:#FDE68A; --y700:#B45309; --y800:#92400E; --b50:#EFF6FF; --p50:#FDF4FF;
      color-scheme:light;
    }
    :root[data-theme="dark"]{
      --bg:#0E100F; --card:#171A18; --soft:#1E2220; --soft2:#232825; --line:#262B28; --line2:#333A36;
      --ink:#F1F3F1; --ink2:#D2D7D3; --muted:#A1A9A3; --muted2:#8A938D; --green:#15803D; --green-ink:#4ADE80; --red-ink:#FF6B81; --blue-ink:#93B4FF; --purple-ink:#C4A5FF; --amber-ink:#FBBF24; --inverse:#2A322D; --nav:rgba(14,16,15,0.94);
      --g50:#102318; --g100:#143020; --g200:#1E4A2D; --g800:#86EFAC;
      --y100:#2A2310; --y200:#4A3B12; --y700:#FBBF24; --y800:#FCD34D; --b50:#101B2C; --p50:#221430;
      color-scheme:dark;
    }
    *{box-sizing:border-box;margin:0;padding:0;}
    html{scroll-behavior:smooth;}
    ::-webkit-scrollbar{width:4px;}
    ::-webkit-scrollbar-thumb{background:var(--line2);border-radius:4px;}
    body{background:var(--bg);font-family:'DM Sans','Inter',sans-serif;color:var(--ink);}

    @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
    @keyframes pop{0%{transform:scale(0.5);opacity:0}60%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}
    @keyframes spin{to{transform:rotate(360deg)}}
    @keyframes slideDown{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.6;transform:scale(0.95)}}
    @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
    @keyframes notifIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
    @keyframes progress{from{width:0}to{width:100%}}

    /* Nav */
    .nav{position:fixed;top:0;left:0;right:0;z-index:200;padding:14px 32px;display:flex;align-items:center;justify-content:space-between;transition:all 0.3s;gap:16px;}
    .nav.scrolled{background:var(--nav);backdrop-filter:blur(16px);border-bottom:1px solid var(--line);box-shadow:0 1px 12px rgba(0,0,0,0.06);}
    .logo{font-family:'Fraunces','Lora',serif;font-size:24px;font-weight:700;color:var(--ink);cursor:pointer;letter-spacing:-0.5px;flex-shrink:0;}
    .logo span{color:var(--green-ink);}

    /* Buttons */
    .btn{border:none;border-radius:10px;padding:10px 18px;font-family:'DM Sans','Inter',sans-serif;font-size:13px;font-weight:500;cursor:pointer;transition:all 0.18s;display:inline-flex;align-items:center;gap:6px;}
    .btn:hover{filter:brightness(0.95);}
    .btn:active{transform:scale(0.97);}
    .how-card{padding:28px 24px;} @media(max-width:600px){.how-card{padding:20px 16px;}}
    .spin{width:22px;height:22px;border-radius:50%;border:3px solid var(--line);border-top-color:var(--green);animation:spin .8s linear infinite;}
    .card-title{display:block;width:100%;text-align:left;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-weight:600;font-size:15px;color:var(--ink);margin-bottom:5px;line-height:1.3;}
    .no-scrollbar{scrollbar-width:none;} .no-scrollbar::-webkit-scrollbar{display:none;} .no-scrollbar .chip{flex-shrink:0;}
    :focus-visible{outline:3px solid var(--green);outline-offset:2px;border-radius:8px;}
    .btn-ghost{background:transparent;color:var(--muted);border:1px solid transparent;}
    .btn-ghost:hover{background:var(--soft2);color:var(--ink);border-color:var(--soft2);}
    .btn-outline{background:var(--card);color:var(--ink);border:1.5px solid var(--line2);}
    .btn-outline:hover{border-color:var(--ink);background:var(--soft);}
    .btn-dark{background:var(--inverse);color:#fff;}
    .btn-dark:hover{background:#222;}
    .btn-green{background:var(--green);color:#fff;}
    .btn-green:hover{background:#15803D;}
    .btn-red{background:#EF4444;color:#fff;}
    .btn-red:hover{background:#DC2626;}
    .btn-lg{padding:14px 28px;font-size:15px;font-weight:600;border-radius:12px;}
    .btn-xl{padding:16px 36px;font-size:16px;font-weight:600;border-radius:14px;}
    .btn-full{width:100%;justify-content:center;}

    /* Cards */
    .card{background:var(--card);border-radius:20px;border:1px solid var(--line);transition:all 0.2s;}
    .card-hover:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(0,0,0,0.09);border-color:var(--line2);cursor:pointer;}

    /* Inputs */
    .inp{background:var(--soft);border:1.5px solid var(--line2);border-radius:12px;padding:13px 16px;font-family:'DM Sans','Inter',sans-serif;font-size:14px;color:var(--ink);outline:none;width:100%;transition:all 0.15s;}
    .inp:focus{border-color:var(--green);background:var(--card);box-shadow:0 0 0 3px rgba(22,163,74,0.08);}
    .inp::placeholder{color:var(--muted2);}
    textarea.inp{resize:none;line-height:1.6;}
    select.inp{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%239CA3AF' stroke-width='1.5' fill='none'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;padding-right:36px;}

    /* Category pills */
    .cat{border:1.5px solid var(--line2);border-radius:100px;padding:8px 16px;background:var(--card);cursor:pointer;transition:all 0.15s;white-space:nowrap;font-family:'DM Sans','Inter',sans-serif;font-size:13px;font-weight:500;color:var(--ink2);display:flex;align-items:center;gap:5px;}
    .cat:hover{border-color:var(--green);background:var(--g50);}
    .cat.active{background:var(--inverse);color:#fff;border-color:var(--ink);}
    .chat{background:var(--card);width:100%;max-width:440px;height:min(640px,88vh);border-radius:22px 22px 0 0;display:flex;flex-direction:column;animation:fadeUp 0.25s ease;overflow:hidden;}
    @media(min-width:640px){ .chat{border-radius:22px;margin-bottom:auto;margin-top:auto;} }
    .chat-body{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px;}
    .bubble{max-width:80%;padding:9px 13px;border-radius:16px;font-size:14px;line-height:1.45;animation:fadeUp 0.2s ease;}
    .bubble.me{align-self:flex-end;background:var(--green);color:#fff;border-bottom-right-radius:4px;}
    .bubble.owner{align-self:flex-start;background:var(--soft2);color:var(--ink);border-bottom-left-radius:4px;}
    .timeline{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;}
    .tl-step{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:11px;color:var(--muted2);text-align:center;position:relative;}
    .tl-step:not(:first-child)::before{content:"";position:absolute;top:12px;right:50%;width:100%;height:2px;background:var(--line2);z-index:0;}
    .tl-step.done:not(:first-child)::before{background:var(--green);}
    .tl-dot{width:26px;height:26px;border-radius:50%;background:var(--soft2);color:var(--muted);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;position:relative;z-index:1;}
    .tl-step.done{color:var(--ink);font-weight:600;}
    .tl-step.done .tl-dot{background:var(--green);color:#fff;}
    .super{display:inline-flex;align-items:center;gap:3px;background:#FFF7E0;color:#92400E;border-radius:100px;padding:1px 8px;font-size:10px;font-weight:700;white-space:nowrap;}
    :root[data-theme="dark"] .super{background:#3A2E0F;color:#FCD34D;}
    .feed-wrap{position:fixed;inset:0;background:#000;color:#fff;z-index:50;}
    .feed{height:100%;overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;}
    .feed-slide{position:relative;height:100%;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;}
    .feed-media{position:absolute;inset:0;}
    .feed-media > img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:kenburns 12s ease-in-out infinite alternate;}
    .feed-media .collage img{width:100%;height:100%;object-fit:cover;min-height:0;}
    @keyframes kenburns{from{transform:scale(1)}to{transform:scale(1.12) translateY(-2%)}}
    .feed-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0.45) 0%,transparent 25%,transparent 45%,rgba(0,0,0,0.85) 100%);pointer-events:none;}
    .feed-top{position:absolute;top:0;left:0;right:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 12px;}
    .feed-btn{width:44px;height:44px;border-radius:50%;border:none;background:rgba(255,255,255,0.18);backdrop-filter:blur(8px);color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;}
    .feed-side{position:absolute;right:14px;bottom:200px;display:flex;flex-direction:column;gap:12px;z-index:3;}
    .feed-info{position:absolute;left:0;right:0;bottom:0;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 84px);z-index:3;max-width:640px;}
    @media(min-width:769px){ .feed-info{padding-bottom:32px;} .feed-slide{max-width:520px;margin:0 auto;} }
    .tabs{display:none;}
    .book-bar{display:none;}
    @media(max-width:768px){
      .book-bar{display:flex;position:fixed;left:0;right:0;bottom:calc(58px + env(safe-area-inset-bottom,0px));z-index:240;justify-content:space-between;align-items:center;gap:12px;padding:10px 16px;background:var(--nav);backdrop-filter:blur(16px);border-top:1px solid var(--line);transition:transform .25s,opacity .25s;}
      .book-bar.off{opacity:0;transform:translateY(12px);pointer-events:none;}
    }
    @media(max-width:768px){
      .tabs{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:250;background:var(--nav);backdrop-filter:blur(16px);border-top:1px solid var(--line);padding:6px 4px calc(env(safe-area-inset-bottom,0px) + 6px);}
      .tabs.dark{background:rgba(0,0,0,0.6);border-top-color:rgba(255,255,255,0.1);}
      .tabs button{background:none;border:none;display:flex;flex-direction:column;align-items:center;gap:3px;font-family:'DM Sans','Inter',sans-serif;font-size:10px;font-weight:600;color:var(--muted);cursor:pointer;padding:4px 0;}
      .tabs.dark button{color:rgba(255,255,255,0.75);}
      .tabs button.on{color:var(--green-ink);}
      body{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px));}
      .notif{bottom:calc(84px + env(safe-area-inset-bottom,0px));}
    }
    .bell{position:relative;}
    .bell .badge{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:100px;background:#EF4444;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid var(--bg);animation:pop 0.3s ease;}
    .bell-panel{width:min(360px, calc(100vw - 24px));overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.18);animation:slideDown 0.2s ease;}
    .bell-row{display:flex;gap:10px;align-items:flex-start;width:100%;padding:12px 14px;background:none;border:none;border-bottom:1px solid var(--line);cursor:pointer;text-align:left;font-family:inherit;font-size:13px;color:var(--ink);line-height:1.45;}
    .bell-row:hover{background:var(--soft);}
    .bell-ic{width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:15px;}
    .notif{display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);white-space:normal;}
    .notif-ic{width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;}
    .heart{transition:transform 0.15s;}
    .heart:active{transform:scale(0.85);}
    .heart.on{animation:heartpop 0.35s ease;}
    @keyframes heartpop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
    .skel{border-radius:8px;background:linear-gradient(90deg,var(--soft2) 25%,var(--line) 50%,var(--soft2) 75%);background-size:200% 100%;animation:shimmer 1.2s linear infinite;}
    .skel-card{overflow:hidden;}
    .recent-row{display:flex;gap:12px;overflow-x:auto;padding-bottom:6px;scroll-snap-type:x proximity;}
    .recent-card{flex:0 0 150px;scroll-snap-align:start;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:8px;cursor:pointer;text-align:left;font-family:inherit;transition:transform 0.15s;}
    .recent-card:hover{transform:translateY(-2px);}
    .theme-btn{width:34px;height:34px;border-radius:50%;border:1.5px solid var(--line2);background:var(--card);cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
    .lang{display:flex;background:var(--card);border:1.5px solid var(--line2);border-radius:100px;padding:2px;}
    .lang button{border:none;background:none;border-radius:100px;padding:5px 9px;font-family:'DM Sans','Inter',sans-serif;font-size:11px;font-weight:700;color:var(--muted2);cursor:pointer;}
    .lang button.on{background:var(--inverse);color:#fff;}
    .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}

    /* Modal overlay */
    .overlay{position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:300;display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn 0.2s ease;}
    .modal{background:var(--card);border-radius:24px;padding:32px;width:100%;max-width:440px;animation:fadeUp 0.3s ease;max-height:90vh;overflow-y:auto;}

    /* Dashboard */
    .dash-nav-btn{background:none;border:none;cursor:pointer;font-family:'DM Sans','Inter',sans-serif;font-size:13px;font-weight:500;padding:10px 16px;border-radius:10px;color:var(--muted);transition:all 0.15s;display:flex;align-items:center;gap:8px;width:100%;text-align:left;}
    .dash-nav-btn:hover{background:var(--soft2);color:var(--ink);}
    .dash-nav-btn.active{background:var(--g50);color:var(--green-ink);font-weight:600;}
    @media(max-width:768px){
      .dash-side{position:static!important;padding:14px!important;min-width:0;}
      .dash-side>div:first-child{margin-bottom:10px!important;padding-bottom:12px!important;}
      .dash-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}
      .dash-tabs .dash-nav-btn{width:100%;padding:9px 10px;}
      .dash-extra{display:flex;flex-wrap:wrap;margin-top:8px!important;padding-top:8px!important;}
      .dash-extra .dash-nav-btn{width:auto;padding:8px 10px;}
      .dash-stats{gap:8px!important;}
      .dash-stats .card{padding:12px!important;min-width:0;overflow-wrap:anywhere;}
    }

    /* Verify steps */
    .verify-box{border:2px dashed var(--line2);border-radius:20px;padding:32px;text-align:center;cursor:pointer;transition:all 0.2s;background:var(--soft);}
    .verify-box:hover{border-color:var(--green);background:var(--g50);}
    .verify-box.done{border-style:solid;border-color:var(--green);background:var(--g50);}

    /* Notif */
    .notif{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);border-radius:100px;padding:12px 24px;font-family:'DM Sans','Inter',sans-serif;font-size:13px;font-weight:500;z-index:500;white-space:nowrap;animation:notifIn 0.3s ease;box-shadow:0 8px 24px rgba(0,0,0,0.15);}

    /* Stat card */
    .stat{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;text-align:center;}

    /* Search bar */
    .searchbar{display:flex;align-items:center;background:var(--card);border:1.5px solid var(--line2);border-radius:14px;padding:6px 6px 6px 16px;transition:all 0.2s;box-shadow:0 2px 8px rgba(0,0,0,0.04);}
    .searchbar:focus-within{border-color:var(--green);box-shadow:0 4px 16px rgba(22,163,74,0.1);}
    .searchbar input{flex:1;border:none;outline:none;background:transparent;font-family:'DM Sans','Inter',sans-serif;font-size:14px;color:var(--ink);}
    .searchbar input::placeholder{color:var(--muted2);}

    /* Photo pills */
    .pill-light{background:rgba(255,255,255,0.92);border-radius:100px;padding:3px 10px;font-size:10px;font-weight:700;color:var(--green-ink);}
    .pill-green{background:rgba(22,163,74,0.92);border-radius:100px;padding:3px 10px;font-size:10px;font-weight:600;color:#fff;}
    .pill-dark{background:rgba(17,17,17,0.72);border-radius:100px;padding:3px 10px;font-size:10px;font-weight:600;color:#fff;backdrop-filter:blur(4px);}

    /* Photos */
    .ph{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;}
    .ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 0.5s ease;}
    .card-hover:hover .ph img{transform:scale(1.04);}
    .ph-shade::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0.18) 0%,transparent 35%,transparent 65%,rgba(0,0,0,0.35) 100%);pointer-events:none;}
    .ph > *:not(img){position:relative;z-index:1;}
    .collage{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:2px;}
    .ph .collage img{position:static;width:100%;height:100%;object-fit:cover;min-height:0;}
    .collage img:first-child{grid-row:1 / 3;}
    .tiers{display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--muted);margin:-2px 0 10px;}
    .tiers strong{color:var(--ink);}
    .tiers .off{font-style:normal;font-weight:700;color:var(--green-ink);background:var(--g50);border-radius:100px;padding:0 6px;}
    .tier-box{border:1.5px solid var(--line2);border-radius:14px;padding:14px;display:grid;gap:8px;background:var(--card);}
    .tier-row{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px;color:var(--ink);}
    .tier-row small{display:block;font-size:11px;color:var(--muted);}
    .tier-input{display:flex;align-items:center;gap:4px;border:1.5px solid var(--line2);border-radius:10px;padding:6px 10px;background:var(--soft);font-weight:700;color:var(--muted);}
    .tier-block{display:grid;gap:8px;padding-top:6px;}
    .tier-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:14px;color:var(--ink);}
    .tier-head strong{color:var(--green-ink);font-size:14px;white-space:nowrap;}
    .pct-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;}
    .pct{border:1.5px solid var(--line2);background:var(--card);border-radius:100px;padding:6px 11px;font-family:inherit;font-size:12px;font-weight:700;color:var(--ink2);cursor:pointer;}
    .pct.on{background:var(--green);border-color:var(--green);color:#fff;}
    .tier-input.on{border-color:var(--green);}
    .pct:disabled{opacity:0.35;cursor:not-allowed;}
    .tier-input input{width:44px;border:none;outline:none;background:transparent;font-size:16px;font-weight:700;color:var(--ink);font-family:inherit;}
    .tip{font-size:12px;color:var(--y800);background:var(--y100);border-radius:10px;padding:8px 10px;margin-bottom:8px;}
    .pill-kit{background:var(--inverse);border-radius:100px;padding:3px 10px;font-size:10px;font-weight:700;color:#fff;}
    .metro-m{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#E4002B;color:#fff;font-size:9px;font-weight:700;flex-shrink:0;}

    /* Calendar */
    .cal{background:var(--soft);border-radius:14px;padding:14px;}
    .cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;}
    .cal-w{font-size:10px;color:var(--muted2);text-align:center;font-weight:600;padding-bottom:4px;}
    .cal-day{aspect-ratio:1;border:none;background:var(--card);border-radius:8px;font-family:'DM Sans','Inter',sans-serif;font-size:13px;color:var(--ink);cursor:pointer;transition:background 0.12s;font-variant-numeric:tabular-nums;}
    .cal-day:hover:not(:disabled){background:var(--g100);}
    .cal-day:disabled{background:transparent;color:var(--muted2);cursor:not-allowed;}
    .cal-day.blocked,.cal-day.blocked:hover:not(:disabled){background:#EF4444;color:#fff;font-weight:700;}
    .cal-day.booked{text-decoration:line-through;color:var(--muted2);background:var(--soft2);}
    .cal-day.today{box-shadow:inset 0 0 0 1.5px #111;}
    .cal-day.in,.cal-day.in:hover:not(:disabled){background:var(--g100);color:var(--g800);border-radius:0;}
    .cal-day.edge,.cal-day.edge:hover:not(:disabled){background:var(--green);color:#fff;font-weight:700;}
    .cal-nav{width:30px;height:30px;border-radius:50%;border:1.5px solid var(--line2);background:var(--card);cursor:pointer;font-size:16px;}
    .cal-nav:disabled{opacity:0.35;cursor:default;}
    .cal-key{display:inline-block;width:10px;height:10px;border-radius:3px;vertical-align:-1px;margin-right:4px;}

    /* Toggle chips */
    .chip{border:1.5px solid var(--line2);border-radius:100px;padding:7px 14px;background:var(--card);cursor:pointer;font-family:'DM Sans','Inter',sans-serif;font-size:12px;font-weight:600;color:var(--ink2);transition:all 0.15s;}
    .chip.on{background:var(--g50);border-color:var(--green);color:var(--green-ink);}
    .sel{border:1.5px solid var(--line2);border-radius:100px;padding:7px 30px 7px 14px;background:var(--card);font-family:'DM Sans','Inter',sans-serif;font-size:12px;font-weight:600;color:var(--ink2);cursor:pointer;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239CA3AF' stroke-width='1.5' fill='none'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;}

    /* Photo upload slots */
    .slot{position:relative;aspect-ratio:4/3;border:2px dashed var(--line2);border-radius:14px;background:var(--soft);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;overflow:hidden;font-size:12px;color:var(--muted);transition:all 0.15s;text-align:center;padding:6px;}
    .slot:hover{border-color:var(--green);background:var(--g50);}
    .slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
    .slot input{position:absolute;inset:0;opacity:0;cursor:pointer;}

    button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--green);outline-offset:2px;}
    @media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important;}}

    @media(max-width:1024px){ .hero-float{display:none!important;} }
    html,body{overflow-x:hidden;}
    @media(max-width:768px){
      .nav{padding:12px 16px;}
      .hide-mobile{display:none!important;}
      .show-mobile{display:flex!important;}
      .stack-mobile{grid-template-columns:1fr!important;gap:24px!important;}
      .hero{min-height:0!important;padding-top:104px!important;padding-bottom:56px!important;}
    }
  `;

  const BG = "var(--bg)";

  // ── CHAT WITH OWNER ───────────────────────────────────────────────────────
  // Demo: owners answer automatically. Owner messages are stored as English keys and translated when shown.
  const QUICK = [
    { key:"q-free",     ask:"Is it free on my dates?",            reply:"Yes, those dates are free. Book them and I'll confirm right away." },
    { key:"q-deliver",  ask:"Can you deliver?",                   reply:"Yes, I can bring it to you for ₼{fee} anywhere in Baku." },
    { key:"q-tonight",  ask:"Can I pick it up tonight?",          reply:"Sure, after 19:00 near {metro} metro works for me." },
    { key:"q-discount", ask:"Any discount for a week?",           reply:"Yes! From 7 days my weekly price applies automatically 🙂" },
  ];
  const sendChat = (item, msg) => {
    const id = item.id;
    setChats(c => ({ ...c, [id]: [...(c[id] || []), { from:"me", ...msg }] }));
    const q = msg.quick && QUICK.find(x => x.key === msg.quick);
    setTimeout(() => setChats(c => ({ ...c, [id]: [...(c[id] || []),
      { from:"owner", key: q ? q.reply : "Thanks for your message! I'll answer properly in a few minutes.", vars:{ fee:DELIVERY_FEE, metro:item.metro || item.city } }] })), 1100);
  };
  const openChat = (item, renterId = null, renterName = null) => {
    if (LIVE && !item.real) { showNotif("This is an example item, so there is no owner to message.", "error"); return; }
    if (!user) { setAuthMode("signup"); setShowAuth(true); return; }
    if (LIVE && item.real) {
      if (item.ownerId === user.id && !renterId) { showNotif("This is your own item", "error"); return; }
      setRealMsgs([]);
      setChatWith({ ...item, _renterId:renterId || user.id, _renterName:renterName });
    } else setChatWith(item);
    setChatInput("");
  };
  useEffect(() => {
    if (!LIVE || !chatWith?.real || !user) return;
    const rid = chatWith._renterId;
    const load = () => api.fetchMessages(chatWith.dbId, rid).then(setRealMsgs).catch(()=>{});
    load();
    const stop = api.watchMessages(chatWith.dbId, rid, m => setRealMsgs(ms => ms.some(x => x.id === m.id) ? ms : [...ms, m]));
    const timer = setInterval(load, 4000); // backup when live updates are blocked
    return () => { stop(); clearInterval(timer); };
  }, [chatWith?.id, chatWith?._renterId, user?.id]);
  const chatText = m => m.key ? t(m.key, m.vars ? { ...m.vars, metro:t(m.vars.metro) } : undefined) : m.text;
  const renderChat = () => {
    if (!chatWith) return null;
    const item = chatWith.real ? chatWith : (findItem(chatWith.id) || chatWith);
    const real = LIVE && chatWith.real;
    const iAmOwner = real && item.ownerId === user?.id;
    const msgs = real ? realMsgs.map(m => ({ from: m.sender_id === user?.id ? "me" : "owner", text:m.body })) : (chats[item.id] || []);
    const sendReal = body => api.sendMessage(item.dbId, item._renterId, body)
      .then(() => api.fetchMessages(item.dbId, item._renterId).then(setRealMsgs))
      .catch(e => showNotif(e.message, "error"));
    const submit = () => { const v = chatInput.trim(); if (!v) return; real ? sendReal(v) : sendChat(item, { text:v }); setChatInput(""); };
    const otherName = iAmOwner ? (item._renterName || t("Renter")) : item.owner;
    return (
      <div className="overlay" onClick={()=>setChatWith(null)} style={{ alignItems:"flex-end" }}>
        <div className="chat" onClick={e=>e.stopPropagation()} role="dialog" aria-label={t("Chat with {o}", { o:item.owner })}>
          <div style={{ display:"flex", alignItems:"center", gap:"12px", padding:"14px 16px", borderBottom:"1px solid var(--line)" }}>
            <Avatar name={otherName} src={iAmOwner ? null : item.ownerAvatar} size={38} bg="var(--green)" />
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontWeight:700, fontSize:"15px", color:"var(--ink)" }}>{otherName}</div>
              <div style={{ fontSize:"12px", color:"var(--muted)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{item.title}</div>
            </div>
            <button className="btn btn-ghost" onClick={()=>setChatWith(null)} aria-label={t("Close")} style={{ fontSize:"20px", padding:"4px 10px" }}>×</button>
          </div>
          <div className="chat-body">
            {!real && <div style={{ textAlign:"center", fontSize:"11px", color:"var(--muted2)", margin:"4px 0 8px" }}>{t("Demo: the owner answers automatically")}</div>}
            {msgs.length === 0 && <div style={{ textAlign:"center", fontSize:"13px", color:"var(--muted)", padding:"20px 8px" }}>{t("Ask {o} anything about the item, or tap a quick question below.", { o:item.owner })}</div>}
            {msgs.map((m,i)=>(
              <div key={i} className={`bubble ${m.from}`}>{chatText(m)}</div>
            ))}
          </div>
          <div style={{ display:"flex", gap:"6px", overflowX:"auto", padding:"8px 12px 0" }}>
            {QUICK.map(q=>(
              <button key={q.key} className="chip" style={{ flexShrink:0 }} onClick={()=> real ? sendReal(t(q.ask)) : sendChat(item, { key:q.ask, quick:q.key })}>{t(q.ask)}</button>
            ))}
          </div>
          <div style={{ display:"flex", gap:"8px", padding:"10px 12px 14px" }}>
            <label htmlFor="chat-input" className="sr-only">{t("Message")}</label>
            <input id="chat-input" className="inp" placeholder={t("Write a message...")} value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} />
            <button className="btn btn-green" onClick={submit} aria-label={t("Send")}>➤</button>
          </div>
        </div>
      </div>
    );
  };

  // ── INSTALL AS AN APP ─────────────────────────────────────────────────────
  // Phone notifications: new bookings, messages and support replies, even when LEND is closed.
  useEffect(() => { if (LIVE && user?.id) api.pushState().then(setPushOn).catch(() => {}); }, [user?.id]);
  useEffect(() => { if (LIVE && user?.id && pushOn === "on") api.updatePushLang(lang).catch(() => {}); }, [lang, pushOn]);
  const renderPush = (compact = false) => {
    if (!LIVE || !user) return null;
    if (pushOn === "unsupported") {
      if (!(isIOS && !standalone)) return null;
      return compact ? null : (
        <div className="card" style={{ padding:"16px 18px", display:"flex", gap:"12px", alignItems:"center" }}>
          <div style={{ fontSize:"24px" }}>🔔</div>
          <div style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.6 }}>{t("On iPhone, add LEND to your Home Screen first, then open it from there to turn on notifications.")}</div>
        </div>
      );
    }
    if (pushOn === "on" && compact) return null;
    return (
      <div className="card" style={{ padding:"16px 18px", display:"flex", gap:"14px", alignItems:"center", flexWrap:"wrap", background: pushOn === "off" ? "var(--g50)" : "var(--card)", border: pushOn === "off" ? "1px solid var(--g200)" : undefined }}>
        <div style={{ fontSize:"26px" }}>🔔</div>
        <div style={{ flex:"1 1 200px", minWidth:0 }}>
          <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>{pushOn === "on" ? t("Notifications are on for this device") : t("Get notified on your phone")}</div>
          <div style={{ fontSize:"12px", color:"var(--muted)", lineHeight:1.5 }}>{pushOn === "blocked" ? t("Notifications are blocked. Allow them for this site in your browser settings.") : t("When someone books your item, sends you a message, or LEND support replies.")}</div>
        </div>
        {pushOn === "off" && <button className="btn btn-green" disabled={busy} onClick={async ()=>{
          setBusy(true);
          try { await api.enablePush(lang); setPushOn("on"); showNotif(t("Notifications are on 🔔")); }
          catch (e) { if (e.message === "BLOCKED") setPushOn("blocked"); else if (e.message !== "DISMISSED") showNotif(t("Couldn't turn on notifications on this device. Please try again later."), "error"); }
          finally { setBusy(false); }
        }}>{t("Turn on")}</button>}
        {pushOn === "on" && <button className="btn btn-outline" style={{ fontSize:"12px", padding:"8px 14px" }} onClick={async ()=>{ await api.disablePush().catch(()=>{}); setPushOn("off"); }}>{t("Turn off")}</button>}
      </div>
    );
  };

  const renderInstall = () => standalone ? null : (
    <div className="card" style={{ padding:"20px", display:"flex", gap:"16px", alignItems:"center", flexWrap:"wrap" }}>
      <div style={{ width:"56px", height:"56px", borderRadius:"14px", background:"#111", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Fraunces','Lora',serif", fontWeight:700, fontSize:"26px", flexShrink:0 }}>l<span style={{ color:"var(--green-ink)" }}>.</span></div>
      <div style={{ flex:"1 1 220px", minWidth:0 }}>
        <div style={{ fontWeight:700, fontSize:"16px", color:"var(--ink)" }}>📲 {t("Install LEND on your phone")}</div>
        <div style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.6 }}>{t("Opens like a real app from your home screen. No App Store needed, nothing to download.")}</div>
        {installHelp && (
          <div style={{ marginTop:"10px", background:"var(--soft)", borderRadius:"10px", padding:"10px 12px", fontSize:"13px", color:"var(--ink2)", lineHeight:1.7 }}>
            {isIOS
              ? <>{t("On iPhone or iPad (Safari):")}<br/>1. {t("Tap the Share button ⬆️ at the bottom or top of Safari.")}<br/>2. {t("Scroll down and tap “Add to Home Screen”.")}<br/>3. {t("Tap “Add”. LEND appears on your home screen.")}</>
              : <>{t("On Android (Chrome):")}<br/>1. {t("Tap the menu ⋮ at the top right.")}<br/>2. {t("Tap “Install app” or “Add to Home screen”.")}</>}
          </div>
        )}
      </div>
      <button className="btn btn-dark" onClick={async ()=>{
        if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch {} setInstallEvt(null); }
        else setInstallHelp(v=>!v);
      }}>{installEvt ? t("Install") : t(installHelp ? "Hide steps" : "Show me how")}</button>
    </div>
  );

  // ── OVERLAYS: new password, edit listing, report, notifications ─────────
  const renderOverlays = () => <>
    {newPwOpen && (
      <div className="overlay">
        <div className="modal" role="dialog" aria-label={t("Choose a new password")}>
          <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:600, color:"var(--ink)", marginBottom:"12px" }}>{t("Choose a new password")}</div>
          <input className="inp" type="password" autoComplete="new-password" placeholder={t("New password (at least 6 characters)")} value={newPw} onChange={e=>setNewPw(e.target.value)} />
          <button className="btn btn-green btn-lg btn-full" style={{ marginTop:"12px" }} disabled={busy} onClick={async ()=>{
            if (newPw.length < 6) { showNotif("The password needs at least 6 characters.", "error"); return; }
            setBusy(true);
            try { await api.setNewPassword(newPw); setNewPwOpen(false); setNewPw(""); showNotif("Password changed ✓"); }
            catch (e) { showNotif(e.message, "error"); } finally { setBusy(false); }
          }}>{t("Save new password")}</button>
        </div>
      </div>
    )}

    {editing && editForm && (
      <div className="overlay" onClick={()=>setEditing(null)}>
        <div className="modal" style={{ maxWidth:"520px" }} onClick={e=>e.stopPropagation()} role="dialog" aria-label={t("Edit listing")}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"14px" }}>
            <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:600, color:"var(--ink)" }}>{t("Edit listing")}</div>
            <button className="btn btn-ghost" onClick={()=>setEditing(null)} aria-label={t("Close")} style={{ fontSize:"20px", padding:"4px 10px" }}>×</button>
          </div>
          <div style={{ display:"grid", gap:"12px" }}>
            <label className="slot" style={{ aspectRatio:"16/7", borderStyle:"solid" }}>
              <img src={editForm.photo || editing.photo} alt="" />
              <span className="pill-dark" style={{ position:"absolute", bottom:"8px", right:"8px", zIndex:1 }}>📷 {t("Change photo")}</span>
              <input type="file" accept="image/*" aria-label={t("Change photo")} onChange={e=>readPhoto(e.target.files?.[0], url=>setEditForm(f=>({ ...f, photo:url })))} />
            </label>
            <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)" }}>{t("Title")}
              <input className="inp" style={{ marginTop:"6px" }} value={editForm.title} onChange={e=>setEditForm(f=>({ ...f, title:e.target.value }))} /></label>
            <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)" }}>{t("Description")}
              <textarea className="inp" rows={3} style={{ marginTop:"6px" }} value={editForm.desc} onChange={e=>setEditForm(f=>({ ...f, desc:e.target.value }))} /></label>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px" }}>
              <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)" }}>{t("Daily price")} (₼)
                <input className="inp" type="number" min="1" style={{ marginTop:"6px" }} value={editForm.price} onChange={e=>setEditForm(f=>({ ...f, price:e.target.value }))} /></label>
              <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)" }}>{t("Deposit")} (₼)
                <input className="inp" type="number" min="0" style={{ marginTop:"6px" }} value={editForm.deposit} onChange={e=>setEditForm(f=>({ ...f, deposit:e.target.value }))} /></label>
            </div>
            {renderTierInputs(editForm, setEditForm)}
            {editing.city === "Baku" && <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)" }}>{t("Metro station")}
              <select className="inp" style={{ marginTop:"6px" }} value={editForm.metro} onChange={e=>setEditForm(f=>({ ...f, metro:e.target.value }))}>{METRO.map(m=><option key={m} value={m}>{t(m)}</option>)}</select></label>}
            <div>
              <div style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", marginBottom:"4px" }}>{t("Days you're not available")}</div>
              <div style={{ fontSize:"12px", color:"var(--muted)", marginBottom:"8px" }}>{t("Tap days to block them. Renters can't book blocked days.")}</div>
              <BlockCalendar blocked={editForm.blocked} booked={editForm.booked} onToggle={d=>setEditForm(f=>({ ...f, blocked: f.blocked.includes(d) ? f.blocked.filter(x=>x!==d) : [...f.blocked, d] }))} />
            </div>
            <button className="btn btn-green btn-lg btn-full" onClick={saveEdit} disabled={busy}>{busy ? t("Saving…") : t("Save changes")}</button>
          </div>
        </div>
      </div>
    )}

    {bellOpen && (
      <div className="overlay" style={{ background:"transparent", alignItems:"flex-start", justifyContent:"flex-end", padding:"64px 12px 0" }} onClick={()=>setBellOpen(false)}>
        <div className="card bell-panel" onClick={e=>e.stopPropagation()} role="dialog" aria-label={t("Notifications")}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 14px", borderBottom:"1px solid var(--line)" }}>
            <strong style={{ color:"var(--ink)" }}>🔔 {t("Notifications")}</strong>
            {unread > 0 && <button className="btn btn-ghost" style={{ fontSize:"12px", padding:"4px 8px" }} onClick={markSeen}>{t("Mark all as read")}</button>}
          </div>
          <div style={{ maxHeight:"60vh", overflowY:"auto" }}>
            {unread === 0 && <div style={{ padding:"28px 14px", textAlign:"center", fontSize:"13px", color:"var(--muted)" }}>✨ {t("You're all caught up.")}</div>}
            {activity.bookings.map(b => (
              <button key={"b"+b.id} className="bell-row" onClick={()=>{ setBellOpen(false); setDashTab("bookings"); go("dashboard"); }}>
                <span className="bell-ic" style={{ background:"var(--g100)" }}>📅</span>
                <span><strong>{t("New booking")}</strong><br/>{t("{r} booked {x}", { r:b.renter?.name || t("Renter"), x:b.listing?.title || "" })} · {fmtRange(b.start_date, b.end_date)}</span>
              </button>
            ))}
            {activity.messages.map(m => {
              const it = findItem(api.toAppId(m.listing_id));
              return (
                <button key={"m"+m.id} className="bell-row" onClick={()=>{ setBellOpen(false); if (it) openChat(it, m.renter_id); }}>
                  <span className="bell-ic" style={{ background:"var(--b50)" }}>💬</span>
                  <span><strong>{t("New message")}</strong>{it ? " · " + it.title : ""}<br/><span style={{ color:"var(--muted)" }}>{m.body.slice(0, 80)}</span></span>
                </button>
              );
            })}
            {activity.support.map(m => (
              <button key={"s"+m.id} className="bell-row" onClick={()=>{ setBellOpen(false); go("help"); }}>
                <span className="bell-ic" style={{ background:"var(--y100)" }}>🛟</span>
                <span><strong>{t("Reply from the LEND team")}</strong><br/><span style={{ color:"var(--muted)" }}>{m.body.slice(0, 80)}</span></span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )}

    {reporting && (
      <div className="overlay" onClick={()=>setReporting(null)}>
        <div className="modal" onClick={e=>e.stopPropagation()} role="dialog" aria-label={t("Report this listing")}>
          <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:600, color:"var(--ink)", marginBottom:"6px" }}>{t("Report this listing")}</div>
          <p style={{ fontSize:"13px", color:"var(--muted)", marginBottom:"12px" }}>{t("The LEND team will look at it. The owner won't see who reported it.")}</p>
          <div style={{ display:"grid", gap:"8px", marginBottom:"14px" }}>
            {["It's fake or misleading","It's a prohibited item","Wrong price or photos","The owner is rude or suspicious","Something else"].map(r=>(
              <label key={r} style={{ display:"flex", gap:"10px", alignItems:"center", padding:"10px 12px", border:`1.5px solid ${reportReason===r ? "var(--green)" : "var(--line2)"}`, borderRadius:"12px", cursor:"pointer", fontSize:"14px", color:"var(--ink)" }}>
                <input type="radio" name="report" checked={reportReason===r} onChange={()=>setReportReason(r)} style={{ accentColor:"var(--green)" }} /> {t(r)}
              </label>
            ))}
          </div>
          <button className="btn btn-red btn-lg btn-full" disabled={!reportReason || busy} style={{ opacity: reportReason ? 1 : 0.5 }} onClick={async ()=>{
            setBusy(true);
            try { if (LIVE && reporting.real) await api.reportListing(reporting.dbId, reportReason); setReporting(null); setReportReason(""); showNotif("Thanks. We'll look at it soon."); }
            catch (e) { showNotif(e.message, "error"); } finally { setBusy(false); }
          }}>{t("Send report")}</button>
        </div>
      </div>
    )}
  </>;

  // ── BOTTOM TABS (phones) ──────────────────────────────────────────────────
  const renderTabs = () => (
    <nav className={`tabs${screen==="discover" ? " dark" : ""}`} aria-label={t("Main menu")}>
      {[
        ["home","🏠","Home", ()=>go("home")],
        ["discover","▶","Discover", ()=>go("discover")],
        ["ask","💬","Ask", ()=>go("ask")],
        ["saved","❤️","Saved", ()=> user ? go("saved") : (setAuthMode("signup"), setShowAuth(true))],
        ["dashboard","👤","Profile", ()=> user ? (setDashTab("overview"), go("dashboard")) : (setAuthMode("login"), setShowAuth(true))],
      ].map(([id,icon,label,fn])=>(
        <button key={id} className={screen===id ? "on" : ""} onClick={fn} aria-current={screen===id ? "page" : undefined}>
          <span style={{ fontSize:"18px", lineHeight:1 }}>{icon}</span><span>{t(label)}</span>
        </button>
      ))}
    </nav>
  );

  // ── NOTIFICATION ──────────────────────────────────────────────────────────
  const Notif = () => <>
    {user?.banned && <div role="alert" style={{ position:"fixed", bottom:"76px", left:"12px", right:"12px", zIndex:390, background:"#991B1B", color:"#fff", fontSize:"13px", fontWeight:600, textAlign:"center", padding:"10px 14px", borderRadius:"12px" }}>{t("Your account is blocked. Contact LEND through Help if you think this is a mistake.")}</div>}
    {!online && <div role="status" style={{ position:"fixed", top:0, left:0, right:0, zIndex:400, background:"#B45309", color:"#fff", fontSize:"13px", fontWeight:600, textAlign:"center", padding:"6px 12px" }}>{t("You're offline. Changes will work again when the internet is back.")}</div>}
    {notif && (
    <div className="notif" role="status" style={{ background: notif.type==="error" ? "#DC2626" : "#111", color:"#fff" }}>
      <span className="notif-ic">{notif.type==="error" ? "!" : "✓"}</span>{t(notif.msg)}
    </div>
    )}
  </>;

  // ── AUTH MODAL ────────────────────────────────────────────────────────────
  const AuthModal = () => (
    <div className="overlay" onClick={()=>setShowAuth(false)}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"24px" }}>
          <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"26px", fontWeight:600, color:"var(--ink)" }}>
            {authMode==="reset" ? t("Reset your password") : authMode==="login" ? t("Welcome back") : t("Join lend.")}
          </div>
          <button className="btn btn-ghost" onClick={()=>setShowAuth(false)} style={{ fontSize:"20px", padding:"6px 10px" }}>×</button>
        </div>

        {authStep === 0 && (
          <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
            {authMode === "reset" && <>
              <p style={{ fontSize:"14px", color:"var(--muted)", lineHeight:1.6 }}>{t("Enter your email and we'll send you a link to choose a new password.")}</p>
              <input className="inp" placeholder={t("Email address")} type="email" autoComplete="email" value={authForm.email} onChange={e=>setAuthForm(f=>({...f,email:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&handleLogin()} />
              {authError && <div role="alert" style={{ background:"#FEE2E2", color:"#991B1B", borderRadius:"10px", padding:"10px 12px", fontSize:"13px" }}>{authError}</div>}
              <button className="btn btn-dark btn-lg btn-full" onClick={handleLogin} disabled={busy}>{busy ? "…" : t("Send reset link")}</button>
              <button className="btn btn-ghost" onClick={()=>setAuthMode("login")}>{t("← Back to log in")}</button>
            </>}
            {authMode !== "reset" && LIVE && <>
              <button className="btn btn-outline btn-lg btn-full" onClick={()=>{ if (authMode==="signup" && !adult) { setAuthError(t("Please confirm you are 18 or older.")); return; } api.signInWithGoogle().catch(e=>setAuthError(/provider is not enabled|Unsupported provider/i.test(e.message) ? t("Google sign-in is not switched on yet.") : e.message)); }} style={{ justifyContent:"center", gap:"10px" }}>
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                {t("Continue with Google")}
              </button>
              <div style={{ display:"flex", alignItems:"center", gap:"12px", margin:"2px 0" }}>
                <div style={{ flex:1, height:"1px", background:"var(--line)" }} />
                <span style={{ fontSize:"12px", color:"var(--muted2)" }}>{t("or with email")}</span>
                <div style={{ flex:1, height:"1px", background:"var(--line)" }} />
              </div>
            </>}
            {authMode==="signup" && (
              <label style={{ display:"flex", gap:"10px", alignItems:"flex-start", fontSize:"13px", color:"var(--ink2)", cursor:"pointer", lineHeight:1.5, order:-1 }}>
                <input type="checkbox" checked={adult} onChange={e=>{ setAdult(e.target.checked); setAuthError(""); }} style={{ width:"18px", height:"18px", marginTop:"1px", accentColor:"var(--green)", flexShrink:0 }} />
                <span>{t("I am 18 or older")}</span>
              </label>
            )}
            {authMode!=="reset" && <>{authMode==="signup" && (
              <input className="inp" placeholder={t("Full name")} value={authForm.name} onChange={e=>setAuthForm(f=>({...f,name:e.target.value}))} />
            )}
            <input className="inp" placeholder={t("Email address")} type="email" autoComplete="email" value={authForm.email} onChange={e=>setAuthForm(f=>({...f,email:e.target.value}))} />
            <input className="inp" placeholder={t("Password")} type="password" autoComplete={authMode==="login" ? "current-password" : "new-password"} onKeyDown={e=>e.key==="Enter"&&handleLogin()} value={authForm.password} onChange={e=>setAuthForm(f=>({...f,password:e.target.value}))} />
            {authError && <div role="alert" style={{ background:"#FEE2E2", color:"#991B1B", borderRadius:"10px", padding:"10px 12px", fontSize:"13px" }}>{authError}</div>}
            <button className="btn btn-dark btn-lg btn-full" onClick={handleLogin} disabled={busy} style={{ marginTop:"8px", opacity: busy ? 0.6 : 1 }}>
              {busy ? "…" : authMode==="login" ? t("Log in") : t("Create account")}
            </button>
            {authMode==="signup" && (
              <div style={{ fontSize:"12px", color:"var(--muted)", textAlign:"center", lineHeight:1.6 }}>
                {t("By creating an account, you agree to LEND's {terms} and {privacy}.").split(/(\{terms\}|\{privacy\})/).map((part,k)=>
                  part === "{terms}" ? <a key={k} href="#terms" onClick={e=>{ e.preventDefault(); setShowAuth(false); go("terms"); }} style={{ color:"var(--green-ink)", fontWeight:600 }}>{t("Terms of Use")}</a>
                  : part === "{privacy}" ? <a key={k} href="#privacy" onClick={e=>{ e.preventDefault(); setShowAuth(false); go("privacy"); }} style={{ color:"var(--green-ink)", fontWeight:600 }}>{t("Privacy Policy")}</a>
                  : part)}
              </div>
            )}
            <div style={{ textAlign:"center", fontSize:"13px", color:"var(--muted)" }}>
              {authMode==="login" ? (t("No account?")+" ") : (t("Already have one?")+" ")}
              <button onClick={()=>setAuthMode(m=>m==="login"?"signup":"login")} style={{ background:"none", border:"none", color:"var(--green-ink)", fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans','Inter',sans-serif", fontSize:"13px" }}>
                {authMode==="login" ? t("Sign up") : t("Log in")}
              </button>
            </div>

            {authMode==="login" && LIVE && <button className="btn btn-ghost" style={{ alignSelf:"center", fontSize:"13px", padding:"4px 8px" }} onClick={()=>{ setAuthError(""); setAuthMode("reset"); }}>{t("Forgot password?")}</button>}
            </>}
            {!LIVE && authMode!=="reset" && <><div style={{ display:"flex", alignItems:"center", gap:"12px", margin:"8px 0" }}>
              <div style={{ flex:1, height:"1px", background:"var(--line)" }} />
              <span style={{ fontSize:"12px", color:"var(--muted2)" }}>{t("or continue with")}</span>
              <div style={{ flex:1, height:"1px", background:"var(--line)" }} />
            </div>

            {["🍎 Apple","🔵 Google"].map(p=>(
              <button key={p} className="btn btn-outline btn-full" onClick={handleLogin} style={{ justifyContent:"center" }}>{p}</button>
            ))}</>}
          </div>
        )}
      </div>
    </div>
  );

  // ── HEADER ────────────────────────────────────────────────────────────────
  const Header = ({ minimal = false }) => (
    <nav className={`nav ${scrolled||minimal?"scrolled":""}`}>
      <div className="logo" onClick={()=>setScreen("home")} {...pressable(()=>setScreen("home"), "LEND home")}>lend<span>.</span></div>

      {!minimal && (
        <div className="searchbar hide-mobile" style={{ flex:1, maxWidth:"360px", margin:"0 24px" }}>
          <span style={{ fontSize:"16px", marginRight:"6px" }}>🔍</span>
          <input placeholder={t("Search items, cities...")} value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&setScreen("browse")} />
        </div>
      )}

      <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
        <button className="theme-btn" onClick={()=>setTheme(th=>th==="dark"?"light":"dark")} aria-label={t(theme==="dark" ? "Light mode" : "Dark mode")} title={t(theme==="dark" ? "Light mode" : "Dark mode")}>{theme==="dark" ? "☀️" : "🌙"}</button>
        <div className="lang" role="group" aria-label={t("Language")}>
          {LANGS.map(l=>(
            <button key={l} className={lang===l?"on":""} onClick={()=>setLang(l)} aria-pressed={lang===l}>{l.toUpperCase()}</button>
          ))}
        </div>
        {LIVE && user && <button className="theme-btn bell" onClick={()=>setBellOpen(o=>!o)} aria-label={t("Notifications")} aria-expanded={bellOpen}>
          🔔{unread > 0 && <span className="badge">{unread > 9 ? "9+" : unread}</span>}
        </button>}
        <button className="btn btn-ghost hide-mobile" onClick={()=>go("discover")}>▶ {t("Discover")}</button>
        <button className="btn btn-ghost hide-mobile" onClick={()=>go("ask")}>💬 {t("Ask Baku")}</button>
        {user && <button className="btn btn-ghost hide-mobile" onClick={()=>go("saved")} aria-label={t("Saved")}>❤️ {saved.length || ""}</button>}
        {user ? (
          <>
            <button className="btn btn-ghost hide-mobile" onClick={()=>setScreen("list")}>{t("List an item")}</button>
            <button className="btn btn-ghost hide-mobile" onClick={()=>{ setDashTab("overview"); setScreen("dashboard"); }}>
              <Avatar name={user.name} src={user.avatar} size={28} bg="var(--green)" />
              {user.name.split(" ")[0]}
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-ghost hide-mobile" onClick={()=>{ setAuthMode("login"); setShowAuth(true); }}>{t("Log in")}</button>
            <button className="btn btn-green" onClick={()=>{ setAuthMode("signup"); setShowAuth(true); }}>{t("Sign up")}</button>
          </>
        )}
      </div>
    </nav>
  );

  // ── HOME ──────────────────────────────────────────────────────────────────
  if (screen === "home") return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({})}
      {showAuth && AuthModal()}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}

      {/* Hero */}
      <div className="hero" style={{ minHeight:"min(100vh, 860px)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"120px 16px 72px", textAlign:"center", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"15%", left:"50%", transform:"translateX(-50%)", width:"700px", height:"700px", borderRadius:"50%", background:"radial-gradient(ellipse,rgba(22,163,74,0.07) 0%,transparent 65%)", pointerEvents:"none" }} />

        {/* Floating photo cards (desktop only) */}
        {[
          { id:1,  top:"20%",    left:"3%",  rot:"-4deg", delay:"0s" },
          { id:11, top:"24%",    right:"3%", rot:"3deg",  delay:"1s" },
          { id:4,  bottom:"16%", left:"5%",  rot:"3deg",  delay:"2s" },
          { id:5,  bottom:"14%", right:"5%", rot:"-3deg", delay:"0.5s" },
        ].map(f=>{
          const item = listings.find(l=>l.id===f.id) || listings.filter(l=>l.photo)[[1,11,4,5].indexOf(f.id)];
          if (!item) return null;
          return (
            <div key={f.id} className="hero-float" onClick={()=>openListing(item)} {...pressable(()=>openListing(item), item.title)} style={{ position:"absolute", ...Object.fromEntries(["top","left","right","bottom"].filter(k=>f[k]).map(k=>[k,f[k]])), animation:`float 5s ease ${f.delay} infinite`, zIndex:1, cursor:"pointer" }}>
              <div className="card" style={{ width:"190px", padding:"8px", boxShadow:"0 12px 32px rgba(0,0,0,0.12)", borderRadius:"18px", transform:`rotate(${f.rot})` }}>
                <ItemPhoto item={item} height="120px" radius="12px" />
                <div style={{ padding:"8px 4px 2px", textAlign:"left" }}>
                  <div style={{ fontWeight:600, fontSize:"12px", color:"var(--ink)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{item.title}</div>
                  <div style={{ display:"flex", justifyContent:"space-between", fontSize:"11px", marginTop:"2px" }}>
                    <span style={{ color:"var(--green-ink)", fontWeight:700 }}>₼{item.price}{t("/day")}</span>
                    <span style={{ color:"var(--muted)", display:"inline-flex" }}><MetroTag station={item.metro} city={item.city} /></span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div style={{ position:"relative", zIndex:2, maxWidth:"720px" }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:"6px", background:"var(--g100)", border:"1px solid var(--g200)", borderRadius:"100px", padding:"6px 16px", marginBottom:"24px", animation:"fadeIn 0.6s ease" }}>
            <div style={{ width:"6px", height:"6px", borderRadius:"50%", background:"var(--green)", animation:"pulse 2s ease infinite" }} />
            <span style={{ fontSize:"12px", fontWeight:600, color:"var(--green-ink)" }}>{t("Live in Baku · pick up near your metro")}</span>
          </div>

          <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(44px,9vw,96px)", fontWeight:700, lineHeight:0.92, letterSpacing:"-3px", color:"var(--ink)", marginBottom:"24px", animation:"fadeUp 0.7s ease" }}>
            {lang === "az" ? <><em style={{ fontStyle:"italic", color:"var(--green-ink)" }}>Hər şeyi</em><br/>qonşundan<br/>icarəyə götür.</>
              : lang === "ru" ? <>Бери <em style={{ fontStyle:"italic", color:"var(--green-ink)" }}>всё</em><br/>в аренду<br/>у соседей.</>
              : <>{t("Rent")} <em style={{ fontStyle:"italic", color:"var(--green-ink)" }}>anything</em><br/>from real<br/>people near you.</>}
          </h1>

          <p style={{ fontSize:"18px", fontWeight:300, color:"var(--muted)", marginBottom:"40px", lineHeight:1.7, maxWidth:"500px", margin:"0 auto 40px", animation:"fadeUp 0.7s ease 0.1s both" }}>
            {t("Cameras. Cars. Drones. Tools. Apartments. Instruments. One platform. Your neighborhood.")}
          </p>

          <div style={{ maxWidth:"520px", margin:"0 auto 32px", animation:"fadeUp 0.7s ease 0.15s both" }}>
            <div className="searchbar" style={{ padding:"10px 10px 10px 20px" }}>
              <span style={{ fontSize:"20px", marginRight:"8px" }}>🔍</span>
              <input style={{ fontSize:"16px" }} placeholder={t("What do you need?")} value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&setScreen("browse")} />
              <button className="btn btn-green btn-lg" onClick={()=>setScreen("browse")}>{t("Search")}</button>
            </div>
          </div>

          <button className="btn btn-dark" onClick={()=>go("discover")} style={{ margin:"0 auto 18px", animation:"fadeUp 0.7s ease 0.18s both" }}>▶ {t("Swipe through items")}</button>
          <div style={{ display:"flex", gap:"8px", justifyContent:"center", flexWrap:"wrap", animation:"fadeUp 0.7s ease 0.2s both" }}>
            {[[t("📷 Cameras"),"cameras"],[t("🚗 Cars"),"vehicles"],[t("🏠 Spaces"),"homes"],[t("🎸 Music"),"music"],[t("💻 Tech"),"tech"],[t("⛺ Outdoor"),"outdoor"]].map(([tag,id])=>(
              <button key={tag} className="cat" onClick={()=>{ setSearch(""); setCat(id); go("browse"); }} style={{ fontSize:"12px", padding:"6px 12px" }}>{tag}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Featured */}
      <div style={{ padding:"0 16px 80px", maxWidth:"1200px", margin:"0 auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"28px" }}>
          <div>
            <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"32px", fontWeight:700, letterSpacing:"-0.5px", color:"var(--ink)" }}>{t("Popular near you")}</h2>
            <div style={{ fontSize:"13px", color:"var(--muted2)", marginTop:"4px" }}>{samplesOn ? t("Early preview: these are example listings while we launch.") : t("Real items from people in Baku.")}</div>
          </div>
          <button className="btn btn-outline" onClick={()=>{ setCat("all"); setMetroFilter("all"); go("browse"); }}>{t("View all →")}</button>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:"16px" }}>
          {!dbLoaded && [0,1,2].map(i => <div key={"sk"+i} className="card skel-card"><div className="skel" style={{ height:"200px" }} /><div style={{ padding:"14px 16px", display:"grid", gap:"8px" }}><div className="skel" style={{ height:"14px", width:"70%" }} /><div className="skel" style={{ height:"12px", width:"45%" }} /><div className="skel" style={{ height:"22px", width:"30%" }} /></div></div>)}
          {listings.slice(0,6).map(renderCard)}
        </div>
      </div>

      {/* Recently viewed */}
      {recent.map(id => findItem(id)).filter(Boolean).length > 0 && (
        <div style={{ padding:"0 16px 64px", maxWidth:"1200px", margin:"0 auto" }}>
          <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:700, color:"var(--ink)", marginBottom:"14px" }}>👀 {t("Recently viewed")}</h2>
          <div className="recent-row">
            {recent.map(id => findItem(id)).filter(Boolean).map(it => (
              <button key={it.id} type="button" className="recent-card" onClick={()=>openListing(it)}>
                <ItemPhoto item={it} height="96px" radius="12px" emojiSize={32} />
                <span style={{ fontSize:"13px", fontWeight:600, color:"var(--ink)", display:"block", marginTop:"6px", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{it.title}</span>
                <span style={{ fontSize:"12px", color:"var(--green-ink)", fontWeight:700 }}>₼{it.price}{t("/day")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* How it works */}
      <div style={{ padding:"80px 16px", maxWidth:"1000px", margin:"0 auto" }}>
        <div style={{ textAlign:"center", marginBottom:"56px" }}>
          <div style={{ fontSize:"12px", fontWeight:600, color:"var(--green-ink)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"10px" }}>{t("Simple by design")}</div>
          <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(32px,5vw,52px)", fontWeight:700, letterSpacing:"-1px", color:"var(--ink)" }}>{t("How lend. works")}</h2>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))", gap:"16px" }}>
          {[
            { icon:"🔍", title:t("Find"), desc:t("Browse items near you. Filter by category, price, or date.") },
            { icon:"💬", title:t("Ask"), desc:t("Message the owner in the app before you book. Ask anything.") },
            { icon:"📅", title:t("Book"), desc:t("Pick your dates and see the full price. Pay the owner at pickup.") },
            { icon:"🤝", title:t("Meet"), desc:t("Pick up, use, return. Leave a review. Build your rental reputation.") },
            { icon:"💰", title:t("Earn"), desc:t("List your idle items and earn while they sit. No fees while LEND is in testing.") },
          ].map((s,i)=>(
            <div key={i} className="card how-card" style={{ animation:`fadeUp 0.5s ease ${i*0.08}s both`, minWidth:0 }}>
              <div style={{ fontSize:"32px", marginBottom:"12px" }}>{s.icon}</div>
              <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(17px,4.6vw,20px)", fontWeight:600, color:"var(--ink)", marginBottom:"8px", overflowWrap:"anywhere", hyphens:"auto" }}>{s.title}</div>
              <div style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.7 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Ready kits */}
      {kits.length > 0 && (
      <div style={{ padding:"0 16px 80px", maxWidth:"1200px", margin:"0 auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", gap:"16px", flexWrap:"wrap", marginBottom:"24px" }}>
          <div>
            <div style={{ fontSize:"12px", fontWeight:600, color:"var(--green-ink)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"10px" }}>🎁 {t("Ready kits")}</div>
            <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(26px,4vw,40px)", fontWeight:700, letterSpacing:"-0.5px", color:"var(--ink)", lineHeight:1.1, textWrap:"balance" }}>{t("One booking for the whole occasion.")}</h2>
            <p style={{ fontSize:"15px", color:"var(--muted)", lineHeight:1.7, marginTop:"10px", maxWidth:"560px" }}>{t("Ski weekend, wedding, Novruz at home: we bundle items from different neighbours into one kit, {p}% cheaper than renting them one by one.", { p:KIT_DISCOUNT*100 })}</p>
          </div>
          <button className="btn btn-outline" onClick={()=>{ setSearch(""); setMetroFilter("all"); setCat("kits"); go("browse"); }}>{t("All kits →")}</button>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:"16px" }}>
          {kits.slice(0,4).map(renderCard)}
        </div>
      </div>
      )}

      {/* Ask Baku */}
      <div style={{ padding:"0 16px 80px", maxWidth:"1200px", margin:"0 auto" }}>
        <div style={{ background:"var(--inverse)", color:"#fff", borderRadius:"24px", padding:"clamp(24px,4vw,40px)", display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))", gap:"24px", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:"12px", fontWeight:600, color:"#4ADE80", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"10px" }}>💬 {t("Ask Baku")}</div>
            <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(26px,4vw,40px)", fontWeight:700, letterSpacing:"-0.5px", lineHeight:1.1, textWrap:"balance" }}>{t("Can't find it? Ask the neighbourhood.")}</h2>
            <p style={{ fontSize:"15px", color:"rgba(255,255,255,0.6)", lineHeight:1.7, marginTop:"10px" }}>{t("Post what you need, when, and near which metro. Owners nearby who have it will answer.")}</p>
            <button className="btn btn-green btn-lg" style={{ marginTop:"20px" }} onClick={()=>go("ask")}>{t("Post a request →")}</button>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
            {allRequests.slice(0,3).map(r=>(
              <div key={r.id} style={{ background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"14px", padding:"12px 14px" }}>
                <div style={{ fontWeight:600, fontSize:"14px" }}>{t(r.what)}</div>
                <div style={{ fontSize:"12px", color:"rgba(255,255,255,0.55)", marginTop:"4px", display:"flex", gap:"6px", alignItems:"center", flexWrap:"wrap" }}>
                  <MetroTag station={r.metro} city="Baku" light /> · {t(r.when)} · {t("up to ₼{n}/day", { n:r.budget })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Install */}
      <div style={{ padding:"0 16px 80px", maxWidth:"1200px", margin:"0 auto" }}>{renderInstall()}</div>

      {/* Metro pickup */}
      <div style={{ padding:"0 16px 80px", maxWidth:"1200px", margin:"0 auto" }}>
        <div className="card" style={{ padding:"clamp(24px,4vw,40px)", display:"grid", gap:"20px" }}>
          <div>
            <div style={{ fontSize:"12px", fontWeight:600, color:"var(--red-ink)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"10px", display:"flex", alignItems:"center", gap:"8px" }}><span className="metro-m">M</span> {t("Metro pickup")}</div>
            <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(26px,4vw,40px)", fontWeight:700, letterSpacing:"-0.5px", color:"var(--ink)", lineHeight:1.1, textWrap:"balance" }}>{t("Pick it up on your way home.")}</h2>
            <p style={{ fontSize:"15px", color:"var(--muted)", lineHeight:1.7, marginTop:"10px", maxWidth:"560px" }}>{t("Every Baku listing shows its nearest metro station. Choose yours and see what you can grab without a taxi.")}</p>
          </div>
          <MetroMap
            counts={Object.fromEntries(METRO.map(m=>[m, listings.filter(l=>l.metro===m).length]))}
            active={null}
            onPick={m=>{ setSearch(""); setCat("all"); setMetroFilter(m); go("browse"); }} />
          <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
            {METRO.filter(m=>listings.some(l=>l.metro===m)).map(m=>(
              <button key={m} className="cat" onClick={()=>{ setSearch(""); setCat("all"); setMetroFilter(m); go("browse"); }}>
                <span className="metro-m">M</span> {t(m)}
                <span style={{ color:"var(--muted2)", fontWeight:400 }}>{listings.filter(l=>l.metro===m).length}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Insurance section */}
      <div style={{ background:"var(--card)", padding:"80px 32px", borderTop:"1px solid var(--line)", borderBottom:"1px solid var(--line)" }}>
        <div style={{ maxWidth:"900px", margin:"0 auto" }}>
          <div className="stack-mobile" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"64px", alignItems:"center" }}>
            <div>
              <div style={{ fontSize:"12px", fontWeight:600, color:"var(--green-ink)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"12px" }}>{t("Fair for both sides")}</div>
              <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(28px,4vw,44px)", fontWeight:700, letterSpacing:"-0.5px", color:"var(--ink)", marginBottom:"20px", lineHeight:1.1 }}>{t("Every rental has")}<br/><em style={{ fontStyle:"italic" }}>{t("a clear record.")}</em></h2>
              <p style={{ fontSize:"15px", color:"var(--muted)", lineHeight:1.8, marginBottom:"28px" }}>
                {t("Owners can ask for a deposit, every booking has a QR handover code, and you both take photos of the item at pickup. If something goes wrong, there's a clear record of what happened.")}
              </p>
              {[
                { icon:"💳", title:t("Deposits set by the owner"), desc:t("Paid at pickup, given back after a safe return") },
                { icon:"🔐", title:t("QR handover code"), desc:t("Pickup and return are confirmed in the app") },
                { icon:"📸", title:t("Pickup photo check"), desc:t("Condition photos from both sides at handover") },
                { icon:"⭐", title:t("Ratings after every rental"), desc:t("Renters rate the item and the owner") },
              ].map(f=>(
                <div key={f.title} style={{ display:"flex", gap:"14px", alignItems:"flex-start", marginBottom:"16px" }}>
                  <div style={{ width:"36px", height:"36px", borderRadius:"10px", background:"var(--g50)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"18px", flexShrink:0 }}>{f.icon}</div>
                  <div>
                    <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)", marginBottom:"2px" }}>{f.title}</div>
                    <div style={{ fontSize:"13px", color:"var(--muted)" }}>{f.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
              {[
                { label:t("Owners keep of every booking"), value:"100%", icon:"💰", color:"var(--g50)" },
                { label:t("To list an item"), value:"₼0", icon:"📦", color:"var(--y100)" },
                { label:t("Photos at every pickup"), value:"3", icon:"📸", color:"var(--b50)" },
                { label:t("Digit pickup code"), value:"6", icon:"🔐", color:"var(--p50)" },
              ].map(s=>(
                <div key={s.label} className="card" style={{ padding:"24px", background:s.color, border:"none" }}>
                  <div style={{ fontSize:"28px", marginBottom:"8px" }}>{s.icon}</div>
                  <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)", marginBottom:"4px" }}>{s.value}</div>
                  <div style={{ fontSize:"12px", color:"var(--muted)", fontWeight:400 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div style={{ background:"var(--inverse)", padding:"80px 32px", textAlign:"center" }}>
        <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(36px,6vw,64px)", fontWeight:700, letterSpacing:"-1px", color:"#fff", marginBottom:"16px", lineHeight:1.05 }}>
          {t("Start earning")}<br/>{t("from what you own.")}
        </h2>
        <p style={{ fontSize:"18px", color:"rgba(255,255,255,0.7)", marginBottom:"36px", fontWeight:300 }}>{t("Your camera earns ₼35/day sitting in your bag. List it in 3 minutes.")}</p>
        <div style={{ display:"flex", gap:"12px", justifyContent:"center", flexWrap:"wrap" }}>
          <button className="btn btn-green btn-xl" onClick={()=>setScreen("list")}>{t("List your first item →")}</button>
          <button className="btn btn-outline btn-xl" onClick={()=>setScreen("browse")} style={{ color:"#fff", background:"transparent", borderColor:"rgba(255,255,255,0.4)" }}>{t("Browse items")}</button>
        </div>
      </div>

      {/* Footer */}
      <div style={{ background:"#0A0A0A", padding:"40px 32px" }}>
        <div className="stack-mobile" style={{ maxWidth:"1100px", margin:"0 auto", display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr", gap:"40px", marginBottom:"40px" }}>
          <div>
            <div className="logo" style={{ color:"#fff", marginBottom:"12px", display:"block" }}>lend<span>.</span></div>
            <div style={{ fontSize:"13px", color:"rgba(255,255,255,0.6)", lineHeight:1.7, fontStyle:"italic", fontFamily:"'Fraunces','Lora',serif" }}>{t("Making ownership optional, one rental at a time.")}</div>
          </div>
          {[
            [t("Rent"), [[t("Browse all"),()=>{ setCat("all"); setScreen("browse"); }],[t("Cameras"),()=>{ setCat("cameras"); setScreen("browse"); }],[t("Vehicles"),()=>{ setCat("vehicles"); setScreen("browse"); }],[t("Tools"),()=>{ setCat("tools"); setScreen("browse"); }]]],
            [t("Earn"), [[t("List an item"),()=>setScreen("list")],[t("Owner dashboard"),()=>{ if (!user) { setAuthMode("signup"); setShowAuth(true); } else { setDashTab("overview"); setScreen("dashboard"); } }]]],
            [t("Help"), [[t("Help center"),()=>go("help")],[t("Privacy Policy"),()=>go("privacy")],[t("Terms of Use"),()=>go("terms")]]],
          ].map(([title,links])=>(
            <div key={title}>
              <div style={{ fontSize:"11px", fontWeight:600, color:"rgba(255,255,255,0.7)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"14px" }}>{title}</div>
              {links.map(([l,fn])=><button key={l} onClick={()=>{ fn(); window.scrollTo(0,0); }} style={{ display:"block", background:"none", border:"none", padding:0, fontFamily:"inherit", textAlign:"left", fontSize:"13px", color:"rgba(255,255,255,0.65)", marginBottom:"10px", cursor:"pointer" }}>{l}</button>)}
            </div>
          ))}
        </div>
        <div style={{ borderTop:"1px solid rgba(255,255,255,0.06)", paddingTop:"24px", display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:"12px" }}>
          <span style={{ fontSize:"12px", color:"rgba(255,255,255,0.6)" }}>© {new Date().getFullYear()} {t("lend. · Baku, Azerbaijan")}</span>
          <span style={{ display:"flex", gap:"14px", flexWrap:"wrap" }}>
            {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} style={{ fontSize:"12px", color:"rgba(255,255,255,0.7)" }}>✉️ {CONTACT_EMAIL}</a>}
            <a href="#privacy" onClick={e=>{ e.preventDefault(); go("privacy"); }} style={{ fontSize:"12px", color:"rgba(255,255,255,0.7)" }}>{t("Privacy Policy")}</a>
            <a href="#terms" onClick={e=>{ e.preventDefault(); go("terms"); }} style={{ fontSize:"12px", color:"rgba(255,255,255,0.7)" }}>{t("Terms of Use")}</a>
            <a href="#help" onClick={e=>{ e.preventDefault(); go("help"); }} style={{ fontSize:"12px", color:"rgba(255,255,255,0.7)" }}>{t("Help center")}</a>
          </span>
          <span style={{ fontSize:"12px", color:"rgba(255,255,255,0.6)" }}>{t("Product photos from Unsplash")}</span>
        </div>
      </div>
    </div>
  );

  // ── BROWSE ────────────────────────────────────────────────────────────────
  if (screen === "browse") return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({ minimal:true })}
      {showAuth && AuthModal()}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
      <div style={{ maxWidth:"1200px", margin:"0 auto", padding:"90px 16px 60px" }}>
        <div style={{ marginBottom:"20px" }}>
          <div className="searchbar" style={{ maxWidth:"520px" }}>
            <span style={{ fontSize:"18px", marginRight:"6px" }}>🔍</span>
            <input placeholder={t("Search anything...")} value={search} onChange={e=>setSearch(e.target.value)} />
            {search && <button onClick={()=>setSearch("")} style={{ background:"none", border:"none", cursor:"pointer", color:"var(--muted2)", fontSize:"18px", padding:"0 8px" }}>×</button>}
          </div>
        </div>

        <div style={{ display:"flex", gap:"8px", overflowX:"auto", paddingBottom:"8px", marginBottom:"24px" }}>
          {CATS.map(c=><button key={c.id} className={`cat ${cat===c.id?"active":""}`} onClick={()=>setCat(c.id)}>{c.icon} {t(c.label)}</button>)}
        </div>

        {/* Filters */}
        <div style={{ display:"flex", gap:"8px", flexWrap:"wrap", alignItems:"center", marginBottom:"16px" }}>
          <label className="sr-only" htmlFor="f-metro">{t("Metro station")}</label>
          <select id="f-metro" className="sel" value={metroFilter} onChange={e=>setMetroFilter(e.target.value)} style={metroFilter!=="all"?{ borderColor:"#E4002B", color:"var(--red-ink)" }:undefined}>
            <option value="all">{t("Any metro station")}</option>
            {METRO.map(m=><option key={m} value={m}>{t("{m} metro", { m:t(m) })}</option>)}
          </select>
          <label className="sr-only" htmlFor="f-price">{t("Max price per day")}</label>
          <select id="f-price" className="sel" value={maxPrice} onChange={e=>setMaxPrice(Number(e.target.value))}>
            <option value={0}>{t("Any price")}</option>
            {[10,25,50,100].map(p=><option key={p} value={p}>{t("Up to ₼{p}/day", { p })}</option>)}
          </select>
          <button className={`chip ${insuredOnly?"on":""}`} onClick={()=>setInsuredOnly(v=>!v)} aria-pressed={insuredOnly}>{t("🔒 With deposit only")}</button>
          <button className={`chip ${monthlyOnly?"on":""}`} onClick={()=>setMonthlyOnly(v=>!v)} aria-pressed={monthlyOnly}>📆 {t("Monthly rentals")}</button>
          <div style={{ flex:1 }} />
          <label className="sr-only" htmlFor="f-sort">{t("Sort by")}</label>
          <select id="f-sort" className="sel" value={sort} onChange={e=>setSort(e.target.value)}>
            <option value="popular">{t("Most rented")}</option>
            <option value="rating">{t("Top rated")}</option>
            <option value="price-asc">{t("Price: low to high")}</option>
            <option value="price-desc">{t("Price: high to low")}</option>
          </select>
        </div>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"20px", gap:"12px", flexWrap:"wrap" }}>
          <div style={{ fontSize:"14px", color:"var(--muted)" }}>
            <strong style={{ color:"var(--ink)" }}>{filtered.length}</strong> {t(filtered.length===1 ? "item" : "items")}
            {search && <> {t("for “{q}”", { q:search })}</>}
            {metroFilter!=="all" && <> · <strong style={{ color:"var(--ink)" }}>{t("{m} metro", { m:t(metroFilter) })}</strong></>}
            {samplesOn && <span style={{ color:"var(--muted2)" }}> · {t("example listings")}</span>}
          </div>
          {(metroFilter!=="all"||insuredOnly||monthlyOnly||maxPrice||cat!=="all"||search) && (
            <button className="btn btn-ghost" style={{ padding:"6px 10px", fontSize:"12px" }} onClick={()=>{ setMetroFilter("all"); setInsuredOnly(false); setMonthlyOnly(false); setMaxPrice(0); setCat("all"); setSearch(""); }}>{t("Clear filters")}</button>
          )}
        </div>

        {filtered.length > 0 && renderAlertBar()}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:"16px" }}>
          {filtered.map(renderCard)}
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign:"center", padding:"64px 16px" }}>
            <div style={{ fontSize:"48px", marginBottom:"16px" }}>🔍</div>
            <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", color:"var(--ink)", marginBottom:"8px" }}>{t("Nothing found")}</div>
            <div style={{ fontSize:"14px", color:"var(--muted2)", marginBottom:"24px" }}>{t("Try another metro station or clear the filters, or be the first to list it.")}</div>
            <div style={{ display:"flex", gap:"10px", justifyContent:"center", flexWrap:"wrap" }}>
              {renderAlertBar(true)}
              <button className="btn btn-green btn-lg" onClick={()=>setScreen("list")}>{t("List it yourself")}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ── LISTING DETAIL ────────────────────────────────────────────────────────
  if (screen === "listing" && selected) {
    const item = findItem(selected.id) || selected;
    const qt = quote(item, days, delivery);
    const rentWeek = quote(item, 7).total;
    const similar = (item.isKit ? kits : listings).filter(l=>l.cat===item.cat && l.id!==item.id).slice(0,3);
    return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({ minimal:true })}
      {showAuth && AuthModal()}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
      <div style={{ maxWidth:"1100px", margin:"0 auto", padding:"90px 16px 60px" }}>
        <button className="btn btn-ghost" onClick={()=>go("browse")} style={{ marginBottom:"20px" }}>{t("← Back to browse")}</button>

        <div className="stack-mobile" style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) 380px", gap:"48px", alignItems:"start" }}>
          {/* Left */}
          <div style={{ minWidth:0 }}>
            <ItemPhoto item={item} height="clamp(260px,45vw,440px)" radius="24px" emojiSize={110}>
              <div className="ph-shade" style={{ position:"absolute", inset:0 }} />
            </ItemPhoto>

            <div style={{ display:"flex", gap:"8px", margin:"24px 0 16px", flexWrap:"wrap" }}>
              {item.example ? <Badge label={t("Example")} color="var(--soft2)" text="var(--muted)" />
              : <Badge label={item.availability} color={item.availability===t("Available now")?"var(--g100)":"var(--y100)"} text={item.availability===t("Available now")?"var(--green-ink)":"var(--amber-ink)"} />}
              <Badge label={t(CATS.find(c=>c.id===item.cat)?.label || "") || ""} color="var(--b50)" text="var(--blue-ink)" />
              {item.deposit > 0 && <Badge label={t("₼{n} deposit", { n:item.deposit })} color="var(--p50)" text="var(--purple-ink)" />}
            </div>

            <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(28px,4vw,38px)", fontWeight:700, letterSpacing:"-0.5px", color:"var(--ink)", marginBottom:"8px", lineHeight:1.1, textWrap:"balance" }}>{item.title}</h1>
            <div style={{ fontSize:"14px", color:"var(--muted)", marginBottom:"20px", display:"flex", gap:"8px", alignItems:"center", flexWrap:"wrap" }}>
              {item.metro ? <>{t("Pickup near")} <MetroTag station={item.metro} city={item.city} /> {t("metro, {city}", { city:t(item.city) })}</> : <>📍 {t("Pickup in {city}", { city:t(item.city) })}</>}
            </div>

            {/* Owner's video */}
            {item.video && (
              <div style={{ marginBottom:"24px" }}>
                <div style={{ fontSize:"12px", fontWeight:600, color:"var(--ink2)", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:"8px" }}>▶ {t("Owner's video: see it working")}</div>
                <video src={item.video} controls playsInline style={{ width:"100%", borderRadius:"18px", background:"#000", aspectRatio:"16/9" }} />
              </div>
            )}

            {/* Rent vs buy */}
            {item.retail && (
              <div className="card" style={{ padding:"20px", marginBottom:"24px", display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:"16px", alignItems:"center" }}>
                <div>
                  <div style={{ fontSize:"11px", fontWeight:600, color:"var(--muted2)", textTransform:"uppercase", letterSpacing:"1px", marginBottom:"4px" }}>{t("Buying new")}</div>
                  <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"26px", fontWeight:700, color:"var(--muted2)", textDecoration:"line-through", fontVariantNumeric:"tabular-nums" }}>₼{item.retail.toLocaleString("en")}</div>
                </div>
                <div>
                  <div style={{ fontSize:"11px", fontWeight:600, color:"var(--green-ink)", textTransform:"uppercase", letterSpacing:"1px", marginBottom:"4px" }}>{t("Renting for a week")}</div>
                  <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"26px", fontWeight:700, color:"var(--ink)", fontVariantNumeric:"tabular-nums" }}>₼{rentWeek}</div>
                </div>
                <div style={{ background:"var(--g50)", borderRadius:"12px", padding:"12px 14px", fontSize:"13px", color:"var(--g800)", lineHeight:1.5 }}>
                  {t("You save")} <strong>₼{(item.retail - rentWeek).toLocaleString("en")}</strong>. {t("That's {p}% less than buying.", { p:Math.round((1 - rentWeek/item.retail)*100) })}
                </div>
              </div>
            )}

            {/* Kit contents */}
            {item.isKit && (
              <div style={{ marginBottom:"28px" }}>
                <h3 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:600, color:"var(--ink)", marginBottom:"12px" }}>{t("In this kit")}</h3>
                <div className="card" style={{ padding:"6px 16px" }}>
                  {item.kitItems.map((k,i)=>(
                    <button key={k.id} type="button" onClick={()=>openListing(k)} style={{ display:"flex", alignItems:"center", gap:"12px", width:"100%", padding:"10px 0", background:"none", border:"none", borderBottom: i<item.kitItems.length-1?"1px solid var(--line)":"none", cursor:"pointer", textAlign:"left", fontFamily:"inherit" }}>
                      <div style={{ width:"56px", flexShrink:0 }}><ItemPhoto item={k} height="44px" radius="10px" emojiSize={22} /></div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>{k.title}</div>
                        <div style={{ fontSize:"12px", color:"var(--muted)", display:"flex", gap:"6px", alignItems:"center", flexWrap:"wrap" }}><MetroTag station={k.metro} city={k.city} />{!k.example && <> · {k.owner}</>}</div>
                      </div>
                      <div style={{ fontSize:"13px", fontWeight:600, color:"var(--ink)" }}>₼{k.price}<span style={{ color:"var(--muted2)", fontWeight:400 }}>{t("/day")}</span></div>
                    </button>
                  ))}
                </div>
                <div style={{ fontSize:"12px", color:"var(--muted)", marginTop:"8px" }}>{t(item.example ? "An example of how a kit works. It cannot be booked yet." : "Each owner confirms their item. Pick up each one near its metro, or choose delivery.")}</div>
              </div>
            )}

            {/* Owner */}
            {!item.isKit && !item.example && <div className="card" style={{ padding:"16px 20px", marginBottom:"28px", display:"flex", alignItems:"center", gap:"14px", flexWrap:"wrap" }}>
              <Avatar name={item.owner} src={item.ownerAvatar} size={48} bg="var(--green)" />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:600, fontSize:"15px", color:"var(--ink)", display:"flex", gap:"6px", alignItems:"center", flexWrap:"wrap" }}>{item.owner}{isSuper(item) && <span className="super">★ {t("Super Lender")}</span>}</div>
                <div style={{ fontSize:"12px", color:"var(--muted2)" }}>{(item.real ? item.ownerRentals : item.reviews) ? t("Member since {y} · {n} rentals", { y:item.ownerJoined, n:item.real ? item.ownerRentals : item.reviews }) : t("Member since {y} · new on LEND", { y:item.ownerJoined })}</div>
                <button className="btn btn-ghost" style={{ padding:"4px 0", fontSize:"12px", color:"var(--green-ink)", fontWeight:600 }} onClick={()=>{ setOwnerView(item.owner); go("owner"); }}>{t("View profile →")}</button>
              </div>
              {(item.real ? item.ownerReviews : item.reviews) > 0 && <div style={{ textAlign:"right" }}>
                <Stars r={item.ownerRating} />
                <div style={{ fontSize:"12px", color:"var(--muted)" }}>{t("{r} rating", { r:item.ownerRating })}</div>
              </div>}
            </div>}

            <h3 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:600, color:"var(--ink)", marginBottom:"12px" }}>{t(item.isKit ? "About this kit" : "About this item")}</h3>
            <p style={{ fontSize:"15px", color:"var(--ink2)", lineHeight:1.8, marginBottom:"28px", maxWidth:"65ch" }}>{item.desc}</p>

            {/* Rules */}
            {item.rules?.length > 0 && <>
              <h3 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:600, color:"var(--ink)", marginBottom:"12px" }}>{t("Rental rules")}</h3>
              <div className="card" style={{ padding:"20px", marginBottom:"28px" }}>
                {item.rules.map((r,i)=>(
                  <div key={i} style={{ display:"flex", gap:"10px", alignItems:"center", marginBottom: i<item.rules.length-1?"10px":0, fontSize:"14px", color:"var(--ink2)" }}>
                    <span style={{ color:"var(--green-ink)", fontWeight:700 }}>✓</span> {r}
                  </div>
                ))}
              </div>
            </>}

            {/* Insurance details */}
            {item.deposit > 0 && (
              <div style={{ background:"var(--g50)", border:"1px solid var(--g200)", borderRadius:"16px", padding:"20px", marginBottom:"28px" }}>
                <div style={{ fontWeight:600, fontSize:"14px", color:"var(--g800)", marginBottom:"10px" }}>{t("🛡 How this rental is protected")}</div>
                <div style={{ fontSize:"13px", color:"var(--g800)", lineHeight:1.7 }}>
                  {t("The owner holds a ₼{n} deposit that comes back after a safe return. At pickup, you and the owner both photograph the item, so any damage question is settled from the photos.", { n:item.deposit })}
                </div>
              </div>
            )}

            {!item.isKit && (RELATED[item.id] || []).length > 0 && <>
              <h3 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:600, color:"var(--ink)", marginBottom:"12px" }}>{t("Often rented together")}</h3>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:"14px", marginBottom:"28px" }}>
                {RELATED[item.id].map(id=>findItem(id)).filter(Boolean).map(renderCard)}
              </div>
            </>}
            {similar.length > 0 && <>
              <h3 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:600, color:"var(--ink)", marginBottom:"12px" }}>{t(item.isKit ? "More kits" : "Similar items")}</h3>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:"14px" }}>
                {similar.map(renderCard)}
              </div>
            </>}
          </div>

          {!item.example && !(user && item.ownerId === user.id) && (
            <div className={`book-bar${bookSeen ? " off" : ""}`}>
              <div style={{ minWidth:0 }}>
                <span style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:700, color:"var(--ink)" }}>₼{item.price}</span>
                <span style={{ fontSize:"12px", color:"var(--muted)" }}>{t("/ day")}</span>
              </div>
              <button className="btn btn-green" tabIndex={bookSeen ? -1 : 0} onClick={()=>document.getElementById("book-card")?.scrollIntoView({ behavior:"smooth", block:"start" })}>{t("Choose dates")}</button>
            </div>
          )}

          {/* Booking card */}
          <div id="book-card" style={{ position:"sticky", top:"90px", scrollMarginTop:"84px" }}>
            {item.example ? (
            <div className="card" style={{ padding:"24px", boxShadow:"0 8px 32px rgba(0,0,0,0.08)" }}>
              <div style={{ fontSize:"11px", fontWeight:700, letterSpacing:"1.5px", textTransform:"uppercase", color:"var(--amber-ink)", marginBottom:"8px" }}>👀 {t("Example listing")}</div>
              <div style={{ display:"flex", alignItems:"baseline", gap:"4px", marginBottom:"10px" }}>
                <span style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"40px", fontWeight:700, color:"var(--ink)" }}>₼{item.price}</span>
                <span style={{ fontSize:"14px", color:"var(--muted2)" }}>{t("/ day")}</span>
              </div>
              <p style={{ fontSize:"14px", color:"var(--ink2)", lineHeight:1.7, marginBottom:"16px" }}>{t("This shows how LEND works. It is not a real item, so it cannot be booked. List one like it, or ask your neighbours for it.")}</p>
              <button className="btn btn-green btn-lg btn-full" style={{ marginBottom:"10px" }} onClick={()=>{ if (!item.isKit) setListForm(f => ({ ...f, cat:item.cat })); go("list"); }}>{t("List yours and earn")}</button>
              <button className="btn btn-outline btn-full" onClick={()=>{ setAskForm(f => ({ ...f, what:item.title.slice(0,80) })); go("ask"); }}>💬 {t("Ask neighbours for it")}</button>
            </div>
            ) : (
            <div className="card" style={{ padding:"24px", boxShadow:"0 8px 32px rgba(0,0,0,0.08)" }}>
              <div style={{ display:"flex", alignItems:"baseline", gap:"4px", marginBottom:"4px" }}>
                <span style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"40px", fontWeight:700, color:"var(--ink)" }}>₼{item.price}</span>
                <span style={{ fontSize:"14px", color:"var(--muted2)" }}>{t("/ day")}</span>
                {item.isKit && <span style={{ fontSize:"13px", color:"var(--muted2)", textDecoration:"line-through", marginLeft:"6px" }}>₼{item.fullPrice}</span>}
              </div>
              {(weekRate(item) < item.price || item.monthly) && (
                <div className="tiers">
                  {weekRate(item) < item.price && <span><strong>₼{weekRate(item)}</strong>{t("/day")} · {t("from 7 days")} <em className="off">−{offOf(item, weekRate(item))}%</em></span>}
                  {item.monthly && <span><strong>₼{monthRate(item) * 30}</strong>/{t("month")} · {t("up to 3 months")} <em className="off">−{offOf(item, monthRate(item))}%</em></span>}
                </div>
              )}
              <div style={{ display:"flex", alignItems:"center", gap:"4px", marginBottom:"18px" }}>
                {item.reviews > 0 ? <><Stars r={item.rating} />
                <span style={{ fontSize:"13px", color:"var(--muted)" }}>{item.rating.toFixed(1)} · {item.reviews === 1 ? t("1 review") : `${item.reviews} ${t("reviews")}`}</span></>
                : <span style={{ fontSize:"13px", color:"var(--muted)" }}>{t("New on LEND · no reviews yet")}</span>}
              </div>

              <div style={{ fontSize:"12px", fontWeight:600, color:"var(--ink2)", marginBottom:"8px", textTransform:"uppercase", letterSpacing:"0.5px", display:"flex", justifyContent:"space-between" }}>
                <span>{t("Your dates")}</span>
                <span style={{ color: range.start ? "var(--green)" : "var(--muted2)", textTransform:"none", letterSpacing:0 }}>
                  {range.start ? `${fmtRange(range.start, range.end||range.start)} · ${daysLabel(days)}` : t("Tap a start date")}
                </span>
              </div>
              <RangeCalendar booked={item.bookedDates} range={range} onChange={setRange} />
              {range.start && !range.end && <div style={{ fontSize:"12px", color:"var(--muted)", marginTop:"8px" }}>{t("Tap an end date, or book just this one day.")}</div>}

              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px", margin:"14px 0" }}>
                {[[false,t("Pick up"), item.metro ? t("{m} metro", { m:t(item.metro) }) : t(item.city)],[true,t("Delivery"), t("+₼{n} to your door", { n:DELIVERY_FEE })]].map(([v,l,sub])=>(
                  <button key={l} type="button" onClick={()=>setDelivery(v)} aria-pressed={delivery===v}
                    style={{ textAlign:"left", padding:"10px 12px", borderRadius:"12px", border:`1.5px solid ${delivery===v?"var(--green)":"var(--line2)"}`, background: delivery===v?"var(--g50)":"var(--card)", cursor:"pointer", fontFamily:"'DM Sans','Inter',sans-serif" }}>
                    <div style={{ fontSize:"13px", fontWeight:600, color:"var(--ink)" }}>{l}</div>
                    <div style={{ fontSize:"11px", color:"var(--muted)" }}>{sub}</div>
                  </button>
                ))}
              </div>

              {/* Split with friends */}
              <div style={{ border:"1.5px solid var(--line2)", borderRadius:"12px", padding:"10px 12px", marginBottom:"14px" }}>
                <label style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:"8px", cursor:"pointer" }}>
                  <span style={{ fontSize:"13px", fontWeight:600, color:"var(--ink)" }}>👥 {t("Split with friends")}</span>
                  <input type="checkbox" checked={split>1} onChange={e=>setSplit(e.target.checked?2:1)} style={{ width:"18px", height:"18px", accentColor:"var(--green)" }} />
                </label>
                {split>1 && (
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:"10px", gap:"8px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                      <button type="button" className="cal-nav" onClick={()=>setSplit(n=>Math.max(2,n-1))} aria-label="−">−</button>
                      <span style={{ fontSize:"14px", fontWeight:700, color:"var(--ink)" }}>{t("{n} people", { n:split })}</span>
                      <button type="button" className="cal-nav" onClick={()=>setSplit(n=>Math.min(8,n+1))} aria-label="+">+</button>
                    </div>
                    <span style={{ fontSize:"13px", fontWeight:700, color:"var(--green-ink)" }}>{t("₼{n} each", { n:Math.ceil(qt.total/split) })}</span>
                  </div>
                )}
              </div>

              {/* Price breakdown */}
              <div style={{ background:"var(--soft)", borderRadius:"12px", padding:"16px", marginBottom:"16px", fontVariantNumeric:"tabular-nums" }}>
                {[
                  [`₼${item.price} × ${daysLabel(days)}`, `₼${qt.base}`],
                  ...(qt.discount ? [[t(days>=28 && item.monthly ? "Monthly price (₼{r}/day)" : "Weekly price (₼{r}/day)", { r:qt.rate }), `−₼${qt.discount}`, true]] : []),
                  ...(qt.fee ? [[t("Service fee (10%)"), `₼${qt.fee}`]] : []),
                  ...(qt.insurance ? [[t("Protection fee"), `₼${qt.insurance}`]] : []),
                  ...(delivery ? [[t("Delivery"), `₼${qt.deliveryFee}`]] : []),
                ].map(([l,v,green])=>(
                  <div key={l} style={{ display:"flex", justifyContent:"space-between", fontSize:"13px", color: green?"var(--green)":"var(--ink2)", marginBottom:"8px", fontWeight: green?600:400 }}>
                    <span>{l}</span><span style={{ fontWeight:500 }}>{v}</span>
                  </div>
                ))}
                <div style={{ height:"1px", background:"var(--line2)", margin:"12px 0" }} />
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:"15px", fontWeight:700, color:"var(--ink)" }}>
                  <span>{t("Due now")}</span>
                  <span>₼{qt.total}</span>
                </div>
                {item.deposit > 0 && <div style={{ fontSize:"11px", color:"var(--muted2)", marginTop:"4px", textAlign:"right" }}>{t("+ ₼{n} deposit, held and returned after a safe return", { n:item.deposit })}</div>}
                {!qt.discount && weekRate(item) < item.price && <div style={{ fontSize:"11px", color:"var(--green-ink)", marginTop:"6px" }}>{t("Book 7+ days for ₼{w}/day.", { w:weekRate(item) })}{item.monthly ? " " + t("Monthly: ₼{m}/month.", { m:monthRate(item) * 30 }) : ""}</div>}
              </div>

              <button className="btn btn-green btn-lg btn-full" onClick={handleBook} style={{ marginBottom:"10px" }}>
                {!user ? t("Sign up to book") : range.start ? t("Book {d} · ₼{total}", { d:daysLabel(days), total:qt.total }) : t("Pick dates to book")}
              </button>


              {item.example && <div style={{ background:"var(--soft2)", borderRadius:"10px", padding:"10px 12px", fontSize:"12px", color:"var(--muted)", marginBottom:"10px" }}>{t("This is an example item, so booking it is only a demo.")}</div>}
              {!item.isKit && <button className="btn btn-outline btn-full" style={{ marginBottom:"10px" }} onClick={()=>openChat(item)}>💬 {t("Message {o}", { o:item.owner })}</button>}
              {!item.isKit && <div style={{ display:"flex", gap:"8px", marginBottom:"10px" }}>
                <button className="btn btn-ghost" style={{ flex:1, justifyContent:"center", fontSize:"12px" }} onClick={()=>shareItem(item)}>🔗 {t("Share")}</button>
                {!(user && item.ownerId === user.id) && <button className="btn btn-ghost" style={{ flex:1, justifyContent:"center", fontSize:"12px" }} onClick={()=>{ if (!user) { setAuthMode("signup"); setShowAuth(true); return; } setReportReason(""); setReporting(item); }}>⚑ {t("Report")}</button>}
              </div>}
              <div style={{ textAlign:"center", fontSize:"12px", color:"var(--muted2)" }}>{t("No fees while we test · Pay the owner at pickup")}</div>
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
    );
  }

  // ── ASK BAKU ──────────────────────────────────────────────────────────────
  const postRequest = async () => {
    if (!askForm.what.trim()) { showNotif(t("Write what you need first"), "error"); return; }
    if (LIVE) {
      if (!user) { setAuthMode("signup"); setShowAuth(true); return; }
      try {
        await api.postRequest({ what:askForm.what.trim(), when_key:askForm.when, metro:askForm.metro, budget:parseInt(askForm.budget) || 0 });
        setAskForm(f => ({ ...f, what:"", budget:"" })); loadRequests(); showNotif("Request posted! Owners nearby will see it.");
      } catch (e) { showNotif(e.message, "error"); }
      return;
    }
    const who = user ? user.name.split(" ")[0] : t("You");
    setRequests(rs => [{ id:Date.now(), who, what:askForm.what.trim(), when:askForm.when, metro:askForm.metro, budget:parseInt(askForm.budget) || 0, answers:0, mine:true }, ...rs]);
    setAskForm(f => ({ ...f, what:"", budget:"" }));
    showNotif(t("Request posted! Owners nearby will see it."));
  };

  // ── HELP CENTER + CONTACT LEND ────────────────────────────────────────────
  if (screen === "help") {
    const faq = FAQ[lang] || FAQ.en;
    return (
      <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
        {Header({ minimal:true })}
        {showAuth && AuthModal()}
        {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
        <div style={{ maxWidth:"760px", margin:"0 auto", padding:"96px 16px 60px" }}>
          <div style={{ fontSize:"12px", fontWeight:600, color:"var(--green-ink)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"10px" }}>🛟 {t("Help center")}</div>
          <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(30px,5vw,44px)", fontWeight:700, color:"var(--ink)", lineHeight:1.1, marginBottom:"22px" }}>{t("How can we help?")}</h1>
          <div className="card" style={{ padding:"4px 18px", marginBottom:"28px" }}>
            {faq.map(([q, a], i) => (
              <div key={q} style={{ borderBottom: i < faq.length-1 ? "1px solid var(--line)" : "none" }}>
                <button type="button" onClick={()=>setHelpOpen(o => o === i ? null : i)} aria-expanded={helpOpen === i}
                  style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", gap:"12px", padding:"16px 0", background:"none", border:"none", cursor:"pointer", textAlign:"left", fontFamily:"inherit", fontSize:"15px", fontWeight:600, color:"var(--ink)" }}>
                  {q}<span style={{ color:"var(--muted2)", transform: helpOpen === i ? "rotate(45deg)" : "none", transition:"transform 0.2s", fontSize:"20px", lineHeight:1 }}>+</span>
                </button>
                {helpOpen === i && <p style={{ fontSize:"14px", color:"var(--ink2)", lineHeight:1.7, paddingBottom:"16px", animation:"fadeIn 0.2s ease" }}>{a}</p>}
              </div>
            ))}
          </div>

          <div className="card" style={{ overflow:"hidden" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"12px", padding:"16px 18px", borderBottom:"1px solid var(--line)" }}>
              <div style={{ width:"42px", height:"42px", borderRadius:"12px", background:"#111", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Fraunces','Lora',serif", fontWeight:700, fontSize:"20px" }}>l<span style={{ color:"var(--green-ink)" }}>.</span></div>
              <div>
                <div style={{ fontWeight:700, color:"var(--ink)" }}>{t("Contact the LEND team")}</div>
                <div style={{ fontSize:"12px", color:"var(--muted)" }}>{t("Real people. We usually answer within a day.")}</div>
              </div>
            </div>
            <div className="chat-body" style={{ minHeight:"160px", maxHeight:"360px" }}>
              {supportMsgs.length === 0 && <div style={{ textAlign:"center", fontSize:"13px", color:"var(--muted)", padding:"24px 8px" }}>{user ? t("Write your question below.") : t("Log in to write to us.")}</div>}
              {supportMsgs.map(m => <div key={m.id} className={`bubble ${m.from_team ? "owner" : "me"}`}>{m.body}</div>)}
            </div>
            <div style={{ display:"flex", gap:"8px", padding:"10px 12px 14px" }}>
              <label htmlFor="support-input" className="sr-only">{t("Message")}</label>
              <input id="support-input" className="inp" placeholder={t("Write a message...")} value={supportInput} onChange={e=>setSupportInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendSupportMsg()} />
              <button className="btn btn-green" onClick={sendSupportMsg} aria-label={t("Send")}>➤</button>
            </div>
          </div>
          {CONTACT_EMAIL && (
            <p style={{ fontSize:"14px", color:"var(--muted)", textAlign:"center", marginTop:"18px" }}>
              ✉️ {t("Prefer email? Write to us:")} <a href={`mailto:${CONTACT_EMAIL}`} style={{ color:"var(--green-ink)", fontWeight:600, wordBreak:"break-all" }}>{CONTACT_EMAIL}</a>
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── ADMIN (LEND team only) ────────────────────────────────────────────────
  // Block or unblock an account. Asks first, because a block also pauses all their listings.
  const banButton = (userId, name, banned = bannedIds.includes(userId)) => userId === user?.id ? null : (
    <button className={`btn ${banned ? "btn-outline" : "btn-red"}`} style={{ fontSize:"12px", padding:"6px 12px" }}
      onClick={async ()=>{
        if (!banned && !window.confirm(t("Block {n}? They won't be able to list, book or send messages, and their listings will be paused.", { n:name }))) return;
        try { await api.setBanned(userId, !banned); setBannedIds(ids => banned ? ids.filter(x=>x!==userId) : [...ids, userId]);
          if (!banned) setDbItems(xs => xs.filter(x => x.ownerId !== userId));
          showNotif(banned ? t("{n} is unblocked", { n:name }) : t("{n} is blocked", { n:name })); loadAdmin(); }
        catch (e) { showNotif(e.message, "error"); }
      }}>{banned ? t("Unblock") : t("🚫 Block user")}</button>
  );
  if (screen === "admin" && user?.isAdmin) {
    const open = adminReports.filter(r => !r.resolved);
    return (
      <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
        {Header({ minimal:true })}
        {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
        <div style={{ maxWidth:"960px", margin:"0 auto", padding:"96px 16px 60px" }}>
          <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"34px", fontWeight:700, color:"var(--ink)", marginBottom:"6px" }}>🛡 {t("Admin")}</h1>
          <p style={{ fontSize:"14px", color:"var(--muted)", marginBottom:"18px" }}>{t("Only you can see this page.")}</p>
          <div className="no-scrollbar" style={{ display:"flex", gap:"8px", marginBottom:"18px", overflowX:"auto", whiteSpace:"nowrap", paddingBottom:"2px" }}>
            <button className={`chip ${adminTab==="support"?"on":""}`} onClick={()=>setAdminTab("support")}>💬 {t("Support")} ({adminInbox.length})</button>
            <button className={`chip ${adminTab==="reports"?"on":""}`} onClick={()=>setAdminTab("reports")}>⚑ {t("Reports")} ({open.length})</button>
            <button className={`chip ${adminTab==="stats"?"on":""}`} onClick={()=>{ setAdminTab("stats"); api.adminStats().then(setStats).catch(e=>showNotif(e.message)); }}>📊 {t("Stats & launch")}</button>
          </div>

          {adminTab === "stats" && (
            <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
              <div className="card" style={{ padding:"20px", display:"flex", gap:"16px", alignItems:"center", flexWrap:"wrap" }}>
                <div style={{ flex:"1 1 260px" }}>
                  <div style={{ fontWeight:700, fontSize:"16px", color:"var(--ink)", marginBottom:"4px" }}>🚀 {t("Show example items")}</div>
                  <div style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.6 }}>{t("The 27 example items, kits and Ask Baku examples make LEND look full while you test. Turn them off when real people have listed enough things. Everyone sees the change.")}</div>
                </div>
                <button role="switch" aria-checked={showSamples} className={`btn ${showSamples ? "btn-green" : "btn-outline"}`}
                  onClick={async ()=>{ const v = !showSamples; try { await api.setSetting("show_samples", v); setShowSamples(v); showNotif(v ? t("Example items are shown") : t("Example items are hidden")); } catch (e) { showNotif(e.message); } }}>
                  {showSamples ? t("On — tap to hide") : t("Off — tap to show")}
                </button>
              </div>
              {!stats ? <div style={{ color:"var(--muted)" }}>…</div> : <>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))", gap:"12px" }}>
                  {[
                    [t("Visits today"), stats.visits.d1],
                    [t("Visits, 7 days"), stats.visits.d7],
                    [t("Visits, 30 days"), stats.visits.d30],
                    [t("Item views, 7 days"), stats.views.d7],
                    [t("People signed up"), stats.users.all, t("+{n} this week", { n:stats.users.d7 })],
                    [t("Real listings"), stats.listings.all, t("+{n} this week", { n:stats.listings.d7 })],
                    [t("Bookings"), stats.bookings.all, t("+{n} this week", { n:stats.bookings.d7 })],
                    [t("Ask Baku requests"), stats.requests.all],
                  ].map(([l, n, sub]) => (
                    <div key={l} className="card" style={{ padding:"16px" }}>
                      <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"30px", fontWeight:700, color:"var(--ink)" }}>{n}</div>
                      <div style={{ fontSize:"12px", color:"var(--muted)" }}>{l}</div>
                      {sub && <div style={{ fontSize:"11px", color:"var(--green-ink)", fontWeight:600, marginTop:"2px" }}>{sub}</div>}
                    </div>
                  ))}
                </div>
                {stats.daily.length > 0 && (
                  <div className="card" style={{ padding:"20px" }}>
                    <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)", marginBottom:"14px" }}>{t("Visits per day (last 14 days)")}</div>
                    <div style={{ display:"flex", alignItems:"flex-end", gap:"6px", height:"120px" }}>
                      {stats.daily.map(d => {
                        const max = Math.max(...stats.daily.map(x => x.n));
                        return (
                          <div key={d.day} title={`${d.day}: ${d.n}`} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:"4px", height:"100%", justifyContent:"flex-end" }}>
                            <div style={{ fontSize:"10px", color:"var(--muted)" }}>{d.n}</div>
                            <div style={{ width:"100%", maxWidth:"28px", height:`${Math.max(4, d.n / max * 90)}px`, background:"var(--green)", borderRadius:"4px 4px 0 0" }} />
                            <div style={{ fontSize:"10px", color:"var(--muted)" }}>{d.day.slice(8)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div style={{ fontSize:"12px", color:"var(--muted)" }}>{t("Counted without cookies or IP addresses. Each browser tab counts as one visit.")}</div>
              </>}
            </div>
          )}

          {adminTab === "support" && (
            <div className="stack-mobile" style={{ display:"grid", gridTemplateColumns:"280px minmax(0,1fr)", gap:"16px", alignItems:"start" }}>
              <div className="card" style={{ padding:"6px 12px" }}>
                {adminInbox.length === 0 && <div style={{ padding:"16px 4px", fontSize:"13px", color:"var(--muted)" }}>{t("No support messages yet.")}</div>}
                {adminInbox.map(c => (
                  <button key={c.user_id} type="button" onClick={()=>{ setAdminThread({ userId:c.user_id, name:c.person?.name || "?" }); api.fetchSupport(c.user_id).then(setSupportMsgs); }}
                    style={{ display:"flex", gap:"10px", alignItems:"center", width:"100%", padding:"10px 4px", background: adminThread?.userId===c.user_id ? "var(--soft)" : "none", border:"none", borderRadius:"10px", cursor:"pointer", textAlign:"left", fontFamily:"inherit" }}>
                    <Avatar name={c.person?.name || "?"} src={c.person?.avatar_url} size={34} bg="var(--green)" />
                    <div style={{ minWidth:0 }}>
                      <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>{c.person?.name || "?"} {!c.from_team && <span style={{ color:"#EF4444" }}>●</span>}</div>
                      <div style={{ fontSize:"12px", color:"var(--muted)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{c.from_team ? t("You") + ": " : ""}{c.body}</div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="card" style={{ overflow:"hidden" }}>
                {!adminThread ? <div style={{ padding:"30px", textAlign:"center", fontSize:"14px", color:"var(--muted)" }}>{t("Choose a conversation.")}</div> : <>
                  <div style={{ padding:"10px 12px 10px 16px", borderBottom:"1px solid var(--line)", fontWeight:700, color:"var(--ink)", display:"flex", justifyContent:"space-between", alignItems:"center", gap:"8px" }}>
                    <span>{adminThread.name}</span>
                    {banButton(adminThread.userId, adminThread.name)}
                  </div>
                  <div className="chat-body" style={{ minHeight:"220px", maxHeight:"420px" }}>
                    {supportMsgs.map(m => <div key={m.id} className={`bubble ${m.from_team ? "me" : "owner"}`}>{m.body}</div>)}
                  </div>
                  <div style={{ display:"flex", gap:"8px", padding:"10px 12px 14px" }}>
                    <input className="inp" aria-label={t("Reply")} placeholder={t("Reply as the LEND team...")} value={supportInput} onChange={e=>setSupportInput(e.target.value)}
                      onKeyDown={async e=>{ if (e.key==="Enter" && supportInput.trim()) { const v = supportInput.trim(); setSupportInput(""); await api.sendSupport(adminThread.userId, v, true).catch(err=>showNotif(err.message,"error")); loadAdmin(); } }} />
                    <button className="btn btn-green" aria-label={t("Send")} onClick={async ()=>{ const v = supportInput.trim(); if (!v) return; setSupportInput(""); await api.sendSupport(adminThread.userId, v, true).catch(err=>showNotif(err.message,"error")); loadAdmin(); }}>➤</button>
                  </div>
                </>}
              </div>
            </div>
          )}

          {adminTab === "reports" && (
            <div style={{ display:"grid", gap:"10px" }}>
              {adminReports.length === 0 && <div className="card" style={{ padding:"24px", textAlign:"center", fontSize:"14px", color:"var(--muted)" }}>{t("No reports. All good 👍")}</div>}
              {adminReports.map(r => (
                <div key={r.id} className="card" style={{ padding:"14px 16px", display:"flex", gap:"14px", alignItems:"center", flexWrap:"wrap", opacity: r.resolved ? 0.55 : 1 }}>
                  {r.listing?.photo_url && <img src={r.listing.photo_url} alt="" style={{ width:"64px", height:"52px", objectFit:"cover", borderRadius:"10px" }} />}
                  <div style={{ flex:"1 1 220px", minWidth:0 }}>
                    <div style={{ fontWeight:600, color:"var(--ink)" }}>{r.listing?.title} <span style={{ fontWeight:400, color:"var(--muted)" }}>· {r.listing?.owner?.name}</span></div>
                    <div style={{ fontSize:"13px", color:"#EF4444" }}>⚑ {t(r.reason)}</div>
                    <div style={{ fontSize:"12px", color:"var(--muted2)" }}>{t("Reported by {n}", { n:r.reporter?.name || "?" })} · {fmtDate(r.created_at.slice(0,10))}{r.listing && !r.listing.active ? " · " + t("Paused") : ""}</div>
                  </div>
                  {!r.resolved && <div style={{ display:"flex", gap:"6px", flexWrap:"wrap" }}>
                    {r.listing?.active && <button className="btn btn-red" onClick={()=>api.setListingActive(r.listing_id, false).then(()=>{ setDbItems(xs=>xs.filter(x=>x.dbId!==r.listing_id)); showNotif("Listing paused. Renters can't see it now."); loadAdmin(); }).catch(e=>showNotif(e.message,"error"))}>{t("Pause listing")}</button>}
                    <button className="btn btn-outline" onClick={()=>api.resolveReport(r.id).then(loadAdmin).catch(e=>showNotif(e.message,"error"))}>{t("Mark as handled")}</button>
                    {r.listing?.owner_id && banButton(r.listing.owner_id, r.listing.owner?.name || "?", r.listing.owner?.banned)}
                  </div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── PRIVACY POLICY / TERMS OF USE ─────────────────────────────────────────
  if (screen === "privacy" || screen === "terms") {
    const doc = LEGAL[screen][lang] || LEGAL[screen].en;
    return (
      <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
        {Header({ minimal:true })}
        {showAuth && AuthModal()}
        {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
        <article style={{ maxWidth:"720px", margin:"0 auto", padding:"96px 16px 60px" }}>
          <button className="btn btn-ghost" onClick={()=>go("home")} style={{ marginBottom:"16px" }}>{t("← Back")}</button>
          <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(30px,5vw,44px)", fontWeight:700, color:"var(--ink)", lineHeight:1.1, marginBottom:"8px" }}>{doc.title}</h1>
          <div style={{ fontSize:"13px", color:"var(--muted2)", marginBottom:"20px" }}>{doc.updated}: {LEGAL_UPDATED[lang] || LEGAL_UPDATED.en}</div>
          <div style={{ display:"flex", gap:"8px", marginBottom:"24px", flexWrap:"wrap" }}>
            <button className={`chip ${screen==="privacy"?"on":""}`} onClick={()=>go("privacy")}>{LEGAL.privacy[lang]?.title || LEGAL.privacy.en.title}</button>
            <button className={`chip ${screen==="terms"?"on":""}`} onClick={()=>go("terms")}>{LEGAL.terms[lang]?.title || LEGAL.terms.en.title}</button>
          </div>
          <p style={{ fontSize:"16px", color:"var(--ink2)", lineHeight:1.75, marginBottom:"28px", maxWidth:"65ch" }}>{doc.intro}</p>
          {doc.sections.map(([h, ps]) => (
            <section key={h} style={{ marginBottom:"26px", maxWidth:"65ch" }}>
              <h2 style={{ fontSize:"18px", fontWeight:700, color:"var(--ink)", marginBottom:"8px" }}>{h}</h2>
              {ps.map((para, i) => <p key={i} style={{ fontSize:"15px", color:"var(--ink2)", lineHeight:1.75, marginBottom:"10px" }}>{para}</p>)}
            </section>
          ))}
          <section className="card" style={{ padding:"18px 20px", maxWidth:"65ch" }}>
            <h2 style={{ fontSize:"18px", fontWeight:700, color:"var(--ink)", marginBottom:"6px" }}>{doc.contactLabel}</h2>
            {CONTACT_EMAIL
              ? <a href={`mailto:${CONTACT_EMAIL}`} style={{ fontSize:"15px", color:"var(--green-ink)", fontWeight:600, wordBreak:"break-all" }}>{CONTACT_EMAIL}</a>
              : <div style={{ fontSize:"14px", color:"var(--muted)" }}>{doc.noEmail}</div>}
          </section>
        </article>
      </div>
    );
  }

  // ── SAVED ─────────────────────────────────────────────────────────────────
  if (screen === "saved") {
    const items = saved.map(id => findItem(id)).filter(Boolean);
    return (
      <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
        {Header({ minimal:true })}
        {showAuth && AuthModal()}
        {Notif()}
        <div style={{ maxWidth:"1200px", margin:"0 auto", padding:"96px 16px 60px" }}>
          <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(30px,5vw,44px)", fontWeight:700, color:"var(--ink)", marginBottom:"20px" }}>❤️ {t("Saved")}</h1>
          {items.length === 0 ? (
            <div className="card" style={{ padding:"40px 20px", textAlign:"center" }}>
              <div style={{ fontSize:"40px", marginBottom:"10px" }}>🤍</div>
              <div style={{ fontWeight:600, color:"var(--ink)", marginBottom:"6px" }}>{t("Nothing saved yet")}</div>
              <div style={{ fontSize:"14px", color:"var(--muted)", marginBottom:"18px" }}>{t("Tap the heart on any item to keep it here for later.")}</div>
              <button className="btn btn-green" onClick={()=>go("discover")}>▶ {t("Swipe through items")}</button>
            </div>
          ) : (
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:"16px" }}>{items.map(renderCard)}</div>
          )}
        </div>
      </div>
    );
  }

  // ── OWNER PROFILE ─────────────────────────────────────────────────────────
  if (screen === "owner" && ownerView) {
    const items = listings.filter(l => l.owner === ownerView);
    const first = items[0] || {};
    const rentals = first.real ? (first.ownerRentals || 0) : items.reduce((a, l) => a + l.reviews, 0);
    const showStars = !first.real || first.ownerReviews > 0;
    const h = hash(ownerView);
    const reviews = [0,1,2].map(i => ({ who:REVIEWERS[(h + i*3) % REVIEWERS.length], text:REVIEW_TEXTS[(h + i) % REVIEW_TEXTS.length], stars: i===2 && first.ownerRating < 4.9 ? 4 : 5 }));
    return (
      <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
        {Header({ minimal:true })}
        {showAuth && AuthModal()}
        {Notif()}
        <div style={{ maxWidth:"1000px", margin:"0 auto", padding:"96px 16px 60px" }}>
          <button className="btn btn-ghost" onClick={()=>history.length && selected ? go("listing") : go("browse")} style={{ marginBottom:"16px" }}>{t("← Back")}</button>
          <div className="card" style={{ padding:"24px", display:"flex", gap:"20px", alignItems:"center", flexWrap:"wrap", marginBottom:"28px" }}>
            <Avatar name={ownerView} size={80} bg="var(--green)" />
            <div style={{ flex:"1 1 220px", minWidth:0 }}>
              <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"30px", fontWeight:700, color:"var(--ink)", display:"flex", gap:"10px", alignItems:"center", flexWrap:"wrap" }}>{ownerView}{first.id && isSuper(first) && <span className="super" style={{ fontSize:"12px" }}>★ {t("Super Lender")}</span>}</h1>
              <div style={{ fontSize:"14px", color:"var(--muted)", marginTop:"4px" }}>{t("Member since {y}", { y:first.ownerJoined })} · {t("{n} rentals", { n:rentals })} · <MetroTag station={first.metro} city={first.city} /></div>
              {showStars && <div style={{ display:"flex", gap:"6px", alignItems:"center", marginTop:"6px" }}><Stars r={first.ownerRating || 5} /><span style={{ fontSize:"13px", color:"var(--muted)" }}>{t("{r} rating", { r:first.ownerRating })}</span></div>}
            </div>
            {first.id && <button className="btn btn-green" onClick={()=>openChat(first)}>💬 {t("Message {o}", { o:ownerView })}</button>}
          </div>
          <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:700, color:"var(--ink)", marginBottom:"14px" }}>{t("Items from {o}", { o:ownerView })}</h2>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:"16px", marginBottom:"32px" }}>{items.map(renderCard)}</div>
          {!first.real && <>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:"14px" }}>
            <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:700, color:"var(--ink)" }}>{t("Reviews")}</h2>
            <span style={{ fontSize:"12px", color:"var(--muted2)" }}>{t("example reviews")}</span>
          </div>
          <div style={{ display:"grid", gap:"10px" }}>
            {reviews.map((r,i)=>(
              <div key={i} className="card" style={{ padding:"16px 18px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", gap:"8px", marginBottom:"6px" }}>
                  <strong style={{ color:"var(--ink)", fontSize:"14px" }}>{r.who}</strong><Stars r={r.stars} />
                </div>
                <div style={{ fontSize:"14px", color:"var(--ink2)", lineHeight:1.6 }}>{t(r.text)}</div>
              </div>
            ))}
          </div>
          </>}
        </div>
      </div>
    );
  }

  // ── DISCOVER (vertical swipe feed) ────────────────────────────────────────
  if (screen === "discover") {
    const feed = [];
    listings.forEach((l, i) => { feed.push(l); if (i % 5 === 4 && kits[Math.floor(i/5)]) feed.push(kits[Math.floor(i/5)]); });
    return (
      <div className="feed-wrap"><style>{css}</style>
        {Notif()}
        <div className="feed-top">
          <button className="feed-btn" onClick={()=>go("home")} aria-label={t("← Back")}>←</button>
          <strong>{t("Discover")}</strong>
          <span style={{ fontSize:"12px", opacity:0.8 }}>{t("Swipe up")} ↑</span>
        </div>
        <div className="feed">
          {feed.map((it,i)=>(
            <section key={it.id} className="feed-slide">
              <div className="feed-media">
                {it.photos ? <div className="collage" style={{ position:"absolute", inset:0 }}>{it.photos.map((p,j)=><img key={j} src={p} alt="" />)}</div>
                  : <img src={it.photo} alt={it.title} loading={i < 2 ? "eager" : "lazy"} />}
              </div>
              <div className="feed-shade" />
              <div className="feed-side">
                <button className="feed-btn" onClick={e=>toggleSave(it.id,e)} aria-label={t("Save")}>{saved.includes(it.id) ? "❤️" : "🤍"}</button>
                {!it.isKit && !it.example && <button className="feed-btn" onClick={()=>openChat(it)} aria-label={t("Message {o}", { o:it.owner })}>💬</button>}
              </div>
              <div className="feed-info">
                {it.isKit && <span className="pill-kit">🎁 {t("Ready kit")} · −{KIT_DISCOUNT*100}%</span>}
                <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, lineHeight:1.1, margin:"8px 0 6px", textWrap:"balance" }}>{it.title}</div>
                <div style={{ fontSize:"13px", opacity:0.9, display:"flex", gap:"6px", alignItems:"center", flexWrap:"wrap" }}><MetroTag station={it.metro} city={it.city} light /> · {it.example ? t("Example") : it.owner}{isSuper(it) && <span className="super">★ {t("Super Lender")}</span>}</div>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:"12px", marginTop:"14px" }}>
                  <div><span style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"30px", fontWeight:700 }}>₼{it.price}</span><span style={{ opacity:0.8 }}>{t("/day")}</span></div>
                  <button className="btn btn-green btn-lg" onClick={()=>openListing(it)}>{t("See dates →")}</button>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    );
  }

  if (screen === "ask") return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({ minimal:true })}
      {showAuth && AuthModal()}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
      <div style={{ maxWidth:"720px", margin:"0 auto", padding:"96px 16px 60px" }}>
        <div style={{ fontSize:"12px", fontWeight:600, color:"var(--green-ink)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:"10px" }}>💬 {t("Ask Baku")}</div>
        <h1 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(30px,5vw,44px)", fontWeight:700, letterSpacing:"-0.5px", color:"var(--ink)", lineHeight:1.1, textWrap:"balance", marginBottom:"10px" }}>{t("Can't find it? Ask the neighbourhood.")}</h1>
        <p style={{ fontSize:"15px", color:"var(--muted)", lineHeight:1.7, marginBottom:"24px" }}>{t("Post what you need, when, and near which metro. Owners nearby who have it will answer.")}</p>

        <div className="card" style={{ padding:"20px", display:"grid", gap:"12px", marginBottom:"32px" }}>
          <label htmlFor="ask-what" style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)" }}>{t("What do you need?")}</label>
          <input id="ask-what" className="inp" placeholder={t("e.g. Projector for a birthday party")} value={askForm.what} onChange={e=>setAskForm(f=>({...f,what:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&postRequest()} />
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:"10px" }}>
            <div>
              <label htmlFor="ask-when" style={{ fontSize:"12px", fontWeight:600, color:"var(--muted)", display:"block", marginBottom:"6px" }}>{t("When?")}</label>
              <select id="ask-when" className="inp" value={askForm.when} onChange={e=>setAskForm(f=>({...f,when:e.target.value}))}>
                {WHEN.map(w=><option key={w} value={w}>{t(w)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ask-metro" style={{ fontSize:"12px", fontWeight:600, color:"var(--muted)", display:"block", marginBottom:"6px" }}>{t("Metro station")}</label>
              <select id="ask-metro" className="inp" value={askForm.metro} onChange={e=>setAskForm(f=>({...f,metro:e.target.value}))}>
                {METRO.map(m=><option key={m} value={m}>{t(m)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ask-budget" style={{ fontSize:"12px", fontWeight:600, color:"var(--muted)", display:"block", marginBottom:"6px" }}>{t("Max ₼ per day")}</label>
              <input id="ask-budget" className="inp" type="number" min="0" placeholder="20" value={askForm.budget} onChange={e=>setAskForm(f=>({...f,budget:e.target.value}))} />
            </div>
          </div>
          <button className="btn btn-green btn-lg btn-full" onClick={postRequest}>{t("Post request")}</button>
        </div>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:"12px" }}>
          <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:700, color:"var(--ink)" }}>{t("Open requests")}</h2>
          <span style={{ fontSize:"12px", color:"var(--muted2)" }}>{t("example requests")}</span>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
          {allRequests.map(r=>{
            const did = r.real ? r.offeredByMe : offered.includes(r.id);
            return (
              <div key={r.id} className="card" style={{ padding:"16px 18px", display:"flex", gap:"14px", alignItems:"center", flexWrap:"wrap", animation:"fadeUp 0.3s ease both" }}>
                <Avatar name={r.who} size={40} bg={r.mine ? "var(--green)" : "#111"} />
                <div style={{ flex:"1 1 200px", minWidth:0 }}>
                  <div style={{ fontWeight:600, fontSize:"15px", color:"var(--ink)" }}>{t(r.what)}</div>
                  <div style={{ fontSize:"12px", color:"var(--muted)", marginTop:"4px", display:"flex", gap:"6px", alignItems:"center", flexWrap:"wrap" }}>
                    <span>{r.who}</span> · <MetroTag station={r.metro} city="Baku" /> · <span>{t(r.when)}</span>{r.budget ? <> · <span>{t("up to ₼{n}/day", { n:r.budget })}</span></> : null}
                  </div>
                  {r.example ? <div style={{ fontSize:"12px", color:"var(--muted2)", marginTop:"4px" }}>{t("Example")}</div> : <div style={{ fontSize:"12px", color: r.answers ? "var(--green)" : "var(--muted2)", marginTop:"4px", fontWeight:600 }}>
                    {r.real ? (r.answers ? t("{n} owners answered", { n:r.answers }) : t("No answers yet"))
                      : r.answers ? t("{n} owners answered", { n:r.answers + (did?1:0) }) : did ? t("{n} owners answered", { n:1 }) : t("No answers yet")}
                  </div>}
                </div>
                {r.example ? null : r.mine
                  ? <Badge label={t("Your request")} />
                  : <button className={`btn ${did ? "btn-outline" : "btn-dark"}`} disabled={did}
                      onClick={()=>{ if (!user) { setAuthMode("signup"); setShowAuth(true); return; }
                        if (!r.real) { setOffered(o=>[...o, r.id]); showNotif(t("We told {who} you can help 👍", { who:r.who })); return; }
                        if (myListings.length === 0) { setListForm(f=>({ ...f, title:t(r.what).slice(0,60) })); setScreen("list"); showNotif("List your item first, then offer it here 👍"); return; }
                        if (myListings.length > 1) { setOfferPick(offerPick === r.id ? null : r.id); return; }
                        api.offerHelp(r.dbId, myListings[0].dbId).then(()=>{ loadRequests(); showNotif(t("We told {who} you can help 👍", { who:r.who })); }).catch(e=>showNotif(e.message,"error")); }}>
                      {did ? t("✓ You offered") : t("I have this")}
                    </button>}
                {offerPick === r.id && !did && (
                  <div style={{ flexBasis:"100%", display:"flex", gap:"8px", flexWrap:"wrap", alignItems:"center" }}>
                    <span style={{ fontSize:"13px", color:"var(--muted)" }}>{t("Which item?")}</span>
                    {myListings.map(l=>(
                      <button key={l.id} className="chip" onClick={()=>{ setOfferPick(null);
                        api.offerHelp(r.dbId, l.dbId).then(()=>{ loadRequests(); showNotif(t("We told {who} you can help 👍", { who:r.who })); }).catch(e=>showNotif(e.message,"error")); }}>{l.title}</button>
                    ))}
                  </div>
                )}
                {r.real && r.mine && r.offers.length > 0 && (
                  <div style={{ flexBasis:"100%", display:"flex", flexDirection:"column", gap:"8px", borderTop:"1px solid var(--line)", paddingTop:"10px" }}>
                    {r.offers.map(o=>(
                      <div key={o.user_id} style={{ display:"flex", gap:"10px", alignItems:"center", flexWrap:"wrap" }}>
                        <Avatar name={o.helper?.name || "L"} size={30} bg="#111" />
                        <div style={{ flex:"1 1 160px", minWidth:0, fontSize:"13px", color:"var(--ink)" }}>
                          <strong>{o.helper?.name || "LEND"}</strong>{o.listing ? <> · {o.listing.title} · ₼{o.listing.price}/{t("day")}</> : <> · {t("can help")}</>}
                        </div>
                        {o.listing?.active && <button className="btn btn-green" style={{ fontSize:"13px", padding:"8px 14px" }} onClick={()=>{
                          const it = findItem(100000 + o.listing.id); if (it) openListing(it); else location.hash = "item-" + (100000 + o.listing.id);
                        }}>{t("See item")}</button>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // ── VERIFY IDENTITY ───────────────────────────────────────────────────────
  if (screen === "verify") return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({ minimal:true })}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
      <div style={{ maxWidth:"560px", margin:"0 auto", padding:"100px 24px 60px" }}>
        <div style={{ textAlign:"center", marginBottom:"40px" }}>
          <div style={{ width:"64px", height:"64px", borderRadius:"20px", background:"var(--g50)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px", fontSize:"28px" }}>🛡</div>
          <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"32px", fontWeight:700, color:"var(--ink)", marginBottom:"8px" }}>{t("Verify your identity")}</h2>
          <p style={{ fontSize:"15px", color:"var(--muted)", lineHeight:1.7 }}>{t("One-time check. Keeps everyone safe.")}</p>
        </div>

        {/* Progress */}
        <div style={{ display:"flex", gap:"4px", marginBottom:"36px" }}>
          {[t("ID Document"),t("Selfie"),t("Complete")].map((s,i)=>(
            <div key={i} style={{ flex:1, textAlign:"center" }}>
              <div style={{ height:"4px", borderRadius:"100px", background: i<=verifyStep?"var(--green)":"var(--line2)", marginBottom:"6px", transition:"background 0.3s" }} />
              <div style={{ fontSize:"11px", color: i<=verifyStep?"var(--green)":"var(--muted2)", fontWeight: i===verifyStep?600:400 }}>{s}</div>
            </div>
          ))}
        </div>

        {verifyStep === 0 && (
          <div style={{ animation:"fadeUp 0.4s ease" }}>
            <div className="verify-box" onClick={()=>setVerifyStep(1)}>
              <div style={{ fontSize:"48px", marginBottom:"16px" }}>🪪</div>
              <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"20px", fontWeight:600, color:"var(--ink)", marginBottom:"8px" }}>{t("Upload your ID")}</div>
              <div style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.7 }}>{t("Passport, national ID, or driving license. Your data is encrypted and never shared.")}</div>
              <div className="btn btn-dark" style={{ marginTop:"20px", display:"inline-flex" }}>{t("Choose file →")}</div>
            </div>
          </div>
        )}

        {verifyStep === 1 && (
          <div style={{ animation:"fadeUp 0.4s ease" }}>
            <div className="verify-box done" style={{ marginBottom:"16px" }}>
              <div style={{ fontSize:"32px", marginBottom:"8px" }}>✅</div>
              <div style={{ fontWeight:600, color:"var(--green-ink)" }}>{t("ID uploaded")}</div>
            </div>
            <div className="verify-box" onClick={()=>setVerifyStep(2)}>
              <div style={{ fontSize:"48px", marginBottom:"16px" }}>🤳</div>
              <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"20px", fontWeight:600, color:"var(--ink)", marginBottom:"8px" }}>{t("Take a selfie")}</div>
              <div style={{ fontSize:"13px", color:"var(--muted)" }}>{t("We'll match it to your ID automatically. Takes 10 seconds.")}</div>
              <div className="btn btn-dark" style={{ marginTop:"20px", display:"inline-flex" }}>{t("Open camera →")}</div>
            </div>
          </div>
        )}

        {verifyStep === 2 && (
          <div style={{ animation:"fadeUp 0.4s ease", textAlign:"center" }}>
            <div style={{ width:"80px", height:"80px", border:"4px solid var(--line)", borderTop:"4px solid var(--green)", borderRadius:"50%", margin:"0 auto 24px", animation:"spin 1s linear infinite" }} />
            <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"24px", fontWeight:600, color:"var(--ink)", marginBottom:"8px" }}>{t("Verifying...")}</div>
            <div style={{ fontSize:"14px", color:"var(--muted)", marginBottom:"32px" }}>{t("Checking your documents")}</div>
            <button className="btn btn-green btn-lg btn-full" onClick={handleVerifyDone}>
              {t("Verification complete ✓")}
            </button>
          </div>
        )}

        <div style={{ marginTop:"24px", background:"var(--soft)", borderRadius:"14px", padding:"16px", fontSize:"13px", color:"var(--muted)", lineHeight:1.7 }}>
          🔒 <strong style={{ color:"var(--ink)" }}>{t("Your privacy is protected.")}</strong> {t("Your documents are encrypted and only used to confirm who you are.")}</div>
      </div>
    </div>
  );

  // ── BOOKED ────────────────────────────────────────────────────────────────
  if (screen === "booked" && booking) {
    const b = { ...booking, item:booking.item.isKit ? findItem(booking.item.id) : localize(booking.item) };
    const shots = pickupPhotos.filter(Boolean).length;
    return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({ minimal:true })}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
      <div style={{ maxWidth:"560px", margin:"0 auto", padding:"96px 16px 60px" }}>
        <div style={{ textAlign:"center" }}>
          <div style={{ width:"80px", height:"80px", borderRadius:"50%", background:"var(--g100)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px", fontSize:"36px", color:"var(--green-ink)", animation:"pop 0.5s cubic-bezier(0.34,1.56,0.64,1)" }}>✓</div>
          <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"clamp(30px,6vw,40px)", fontWeight:700, color:"var(--ink)", marginBottom:"10px" }}>{t("Booking confirmed!")}</h2>
          <p style={{ fontSize:"16px", color:"var(--muted)" }}>
            {b.real ? t(b.delivery ? "Next step: message {o} to agree a delivery time." : "Next step: message {o} to agree the exact meeting spot.", { o:b.item.owner })
              : <><strong style={{ color:"var(--ink)" }}>{b.item.owner}</strong> {t("will confirm within 2 hours and message you {x}.", { x:t(b.delivery ? "a delivery time" : "the exact pickup spot") })}</>}
          </p>
          {b.real && <button className="btn btn-dark btn-lg" style={{ marginTop:"14px" }} onClick={()=>openChat(findItem(b.item.id) || b.item)}>💬 {t("Message {o}", { o:b.item.owner })}</button>}
        </div>

        <div className="card" style={{ overflow:"hidden", margin:"24px 0" }}>
          <ItemPhoto item={b.item} height="140px" />
          <div style={{ padding:"8px 20px 12px", fontVariantNumeric:"tabular-nums" }}>
            {[
              [t("Item"), b.item.title],
              [t("Dates"), `${fmtRange(b.start, b.end)} · ${daysLabel(b.days)}`],
              [t("Handover"), b.delivery ? t("Delivered to your door") : b.item.metro ? t("Pickup near {m} metro", { m:t(b.item.metro) }) : t("Pickup in {city}", { city:t(b.item.city) })],
              ...(b.discount ? [[t("Discount"), `−₼${b.discount}`]] : []),
              [b.real ? t("To pay at pickup") : t("Total paid"), `₼${b.total}`],
              [b.real ? t("Deposit at pickup") : t("Deposit held"), b.item.deposit ? t("₼{n}, returned after a safe return", { n:b.item.deposit }) : t("None")],
            ].map(([l,v])=>(
              <div key={l} style={{ display:"flex", justifyContent:"space-between", gap:"16px", fontSize:"14px", padding:"9px 0", borderBottom:"1px solid var(--line)" }}>
                <span style={{ color:"var(--muted2)", flexShrink:0 }}>{l}</span>
                <span style={{ fontWeight:500, color:"var(--ink)", textAlign:"right" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Split with friends */}
        {booking.split > 1 && (() => {
          const share = Math.ceil(booking.total / booking.split);
          const paidCount = booking.paid.filter(Boolean).length;
          const invite = t("Join my LEND booking: {item}, {dates}. Your share is ₼{n}.", { item:b.item.title, dates:fmtRange(booking.start, booking.end), n:share });
          return (
            <div className="card" style={{ padding:"20px", marginBottom:"16px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:"8px", marginBottom:"6px" }}>
                <div style={{ fontWeight:700, fontSize:"16px", color:"var(--ink)" }}>👥 {t("Split with friends")}</div>
                {!booking.real && <div style={{ fontSize:"12px", fontWeight:600, color: paidCount===booking.split?"var(--green)":"var(--muted2)" }}>{t("{a} of {b} paid", { a:paidCount, b:booking.split })}</div>}
              </div>
              <p style={{ fontSize:"13px", color:"var(--muted)", marginBottom:"12px" }}>{t("Everyone pays ₼{n}. Send the invite to your friends.", { n:share })}</p>
              {!booking.real && <div style={{ display:"flex", flexDirection:"column", gap:"8px", marginBottom:"12px" }}>
                {booking.paid.map((pd,i)=>(
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                    <Avatar name={i===0 ? (user?.name || "Y") : String(i+1)} size={32} bg={pd ? "var(--green)" : "#9CA3AF"} />
                    <div style={{ flex:1, fontSize:"14px", color:"var(--ink)" }}>{i===0 ? t("You") : t("Friend {n}", { n:i })}</div>
                    {pd ? <Badge label={t("Paid ₼{n}", { n:share })} />
                      : <button className="btn btn-ghost" style={{ padding:"4px 10px", fontSize:"12px" }} onClick={()=>setBooking(bk=>({ ...bk, paid:bk.paid.map((x,j)=>j===i?true:x) }))}>{t("Demo: mark paid")}</button>}
                  </div>
                ))}
              </div>}
              <div style={{ background:"var(--soft)", borderRadius:"10px", padding:"10px 12px", fontSize:"13px", color:"var(--ink2)", marginBottom:"10px" }} id="invite-text">{invite}</div>
              <button className="btn btn-outline btn-full" onClick={()=>{
                const done = () => showNotif("Invite copied. Paste it in WhatsApp 📋");
                try { navigator.clipboard.writeText(invite).then(done, ()=>showNotif("Select the text above and copy it", "error")); } catch { showNotif("Select the text above and copy it", "error"); }
              }}>📋 {t("Copy invite")}</button>
            </div>
          );
        })()}

        {/* Handover with QR codes */}
        <div className="card" style={{ padding:"20px", marginBottom:"16px" }}>
          <div style={{ fontWeight:700, fontSize:"16px", color:"var(--ink)", marginBottom:"14px" }}>🔁 {t("Handover")}</div>
          <div className="timeline">
            {[["booked",t("Booked")],["active","Picked up"],["returned","Returned"],["closed","Deposit back"]].map(([st,label],i)=>{
              const order = ["booked","active","returned","closed"];
              const done = order.indexOf(booking.status) >= i;
              return <div key={st} className={`tl-step${done?" done":""}`}><span className="tl-dot">{done?"✓":i+1}</span><span>{t(label)}</span></div>;
            })}
          </div>
          {(booking.status === "booked" || booking.status === "active") && (
            <div style={{ display:"flex", gap:"18px", alignItems:"center", flexWrap:"wrap", marginTop:"16px" }}>
              <QR text={`LEND-${booking.status === "booked" ? "PICKUP" : "RETURN"}-${booking.code}`} />
              <div style={{ flex:"1 1 180px", minWidth:0 }}>
                <div style={{ fontWeight:600, fontSize:"15px", color:"var(--ink)", marginBottom:"4px" }}>
                  {booking.status === "booked" ? t("Show this code at pickup") : t("Show this code when you return it")}
                </div>
                <div style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.6, marginBottom:"10px" }}>
                  {booking.status === "booked"
                    ? t(booking.real ? "{o} types this code into LEND to start the rental, so the times are always clear." : "{o} scans it to start the rental. No scan, no handover, so the times are always clear.", { o:b.item.owner })
                    : t("Rental started at {time}. Return by {date}.", { time:booking.pickupAt, date:fmtDate(booking.end) })}
                </div>
                <div style={{ fontFamily:"monospace", fontSize:"20px", fontWeight:700, letterSpacing:"4px", color:"var(--ink)", marginBottom:"10px" }}>{booking.code.slice(0,3)} {booking.code.slice(3)}</div>
                {booking.real ? (
                  <div style={{ fontSize:"13px", color:"var(--muted)", display:"flex", alignItems:"center", gap:"8px" }}>
                    <span style={{ width:"8px", height:"8px", borderRadius:"50%", background:"#F59E0B", animation:"pulse 1.5s ease infinite" }} />
                    {t("Waiting for {o} to enter this code. This page updates by itself.", { o:b.item.owner })}
                  </div>
                ) : <button className="btn btn-dark" onClick={()=>{
                  if (booking.status === "booked") { setBooking(bk=>({ ...bk, status:"active", pickupAt:new Date().toTimeString().slice(0,5) })); showNotif("Pickup confirmed. Enjoy! 🙌"); }
                  else { setBooking(bk=>({ ...bk, status:"closed" })); addPoints(50); showNotif("Returned on time: +50 points. Deposit released ✓"); }
                }}>{t(booking.status === "booked" ? "Demo: owner scans pickup code" : "Demo: owner scans return code")}</button>}
              </div>
            </div>
          )}
          {booking.status === "closed" && (
            <div style={{ marginTop:"14px", background:"var(--g50)", borderRadius:"12px", padding:"14px" }}>
              <div style={{ fontWeight:600, color:"var(--g800)", marginBottom:"8px" }}>
                {t(booking.late ? "Returned. Thank you!" : "Returned on time. Thank you!")}
                {b.item.deposit > 0 && <> {booking.real ? t("Get your ₼{n} deposit back from {o}.", { n:b.item.deposit, o:b.item.owner }) : t("Your ₼{n} deposit is on its way back.", { n:b.item.deposit })}</>}
              </div>
              <div style={{ fontSize:"13px", color:"var(--g800)", marginBottom:"6px" }}>{t("Rate {o}", { o:b.item.owner })}</div>
              <div style={{ display:"flex", gap:"4px" }}>
                {[1,2,3,4,5].map(n=>(
                  <button key={n} onClick={()=>{
                    const prev = booking.rating; setBooking(bk=>({ ...bk, rating:n }));
                    if (!booking.real) { showNotif("Thanks for your review! ⭐"); return; }
                    api.rateBooking(booking.dbId, n).then(()=>{ showNotif("Thanks for your review! ⭐"); api.listingStats().then(setRatingStats).catch(()=>{}); })
                      .catch(e=>{ setBooking(bk=>({ ...bk, rating:prev })); showNotif(e.message, "error"); });
                  }} aria-label={t(n===1 ? "1 star" : "{n} stars", { n })} aria-pressed={(booking.rating||0) === n}
                    style={{ background:"none", border:"none", fontSize:"26px", cursor:"pointer", color: (booking.rating||0) >= n ? "#F59E0B" : "var(--muted2)" }}>★</button>
                ))}
              </div>
            </div>
          )}
          <div style={{ fontSize:"12px", color:"var(--green-ink)", fontWeight:600, marginTop:"12px" }}>{t("+{n} points for this booking", { n:booking.points })}</div>
        </div>

        {/* Pickup photo check */}
        <div className="card" style={{ padding:"20px", marginBottom:"24px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:"8px", marginBottom:"6px" }}>
            <div style={{ fontWeight:700, fontSize:"16px", color:"var(--ink)" }}>{t("📸 Pickup photo check")}</div>
            <div style={{ fontSize:"12px", fontWeight:600, color: shots===3?"var(--green-ink)":"var(--muted2)" }}>{shots}/3</div>
          </div>
          <p style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.6, marginBottom:"14px" }}>
            {t("When you get the item, take 3 photos of its condition. The owner sees them too, so nobody can blame you for damage that was already there.")}
          </p>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"8px" }}>
            {[t("Front"),t("Back"),t("Any marks")].map((label,i)=>(
              <label key={label} className="slot" style={pickupPhotos[i]?{ borderStyle:"solid", borderColor:"var(--green)" }:undefined}>
                {photoBusy === i ? <span className="spin" aria-label={t("Saving…")} /> : pickupPhotos[i] ? <img src={pickupPhotos[i]} alt={label} /> : <><span style={{ fontSize:"22px" }}>＋</span>{label}</>}
                <input type="file" accept="image/*" capture="environment" aria-label={label}
                  disabled={photoBusy !== null || (booking.real && !["booked","active"].includes(booking.status))}
                  onChange={e=>readPhoto(e.target.files?.[0], async url=>{
                    if (booking.real) {
                      setPhotoBusy(i);
                      try {
                        const saved = await api.uploadMedia(user.id, url);
                        await api.setPickupPhoto(booking.dbId, i, saved);
                        setPickupPhotos(ps=>ps.map((p,j)=>j===i?saved:p));
                        showNotif("Photo saved. The owner can see it ✓");
                      } catch (err) { showNotif(err.message, "error"); } finally { setPhotoBusy(null); }
                      return;
                    }
                    setPickupPhotos(ps=>{
                      const next = ps.map((p,j)=>j===i?url:p);
                      if (next.every(Boolean) && !booking.photoPoints) { setBooking(bk=>({ ...bk, photoPoints:true })); addPoints(20); showNotif("+20 points for the photo check 📸"); }
                      return next;
                    });
                  })} />
              </label>
            ))}
          </div>
          <label className="slot" style={{ aspectRatio:"auto", minHeight:"64px", marginTop:"8px", flexDirection:"row", gap:"10px", ...(pickupVideo?{ borderStyle:"solid", borderColor:"var(--green)", padding:0 }:{}) }}>
            {pickupVideo
              ? <video src={pickupVideo} muted playsInline controls style={{ width:"100%", maxHeight:"220px", background:"#000" }} />
              : <><span style={{ fontSize:"20px" }}>🎥</span><span><strong style={{ color:"var(--ink)" }}>{t("Add a short video (optional)")}</strong><br/>{t("Turn it on and show it works, like a phone or speaker playing.")}</span></>}
            {!pickupVideo && <input type="file" accept="video/*" capture="environment" aria-label={t("Add a short video (optional)")} onChange={e=>{ const f=e.target.files?.[0]; if (f && f.type.startsWith("video/")) setPickupVideo(URL.createObjectURL(f)); }} />}
          </label>
          {shots===3 && <div style={{ marginTop:"12px", background:"var(--g50)", borderRadius:"10px", padding:"10px 12px", fontSize:"12px", color:"var(--g800)" }}>{t("✓ Condition recorded and shared with {o}.", { o:b.item.owner })}</div>}
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
          <button className="btn btn-green btn-lg btn-full" onClick={()=>go("browse")}>{t("Browse more items")}</button>
          <button className="btn btn-outline btn-lg btn-full" onClick={()=>{ setDashTab("bookings"); go("dashboard"); }}>{t("View my bookings")}</button>
        </div>
      </div>
    </div>
    );
  }

  // ── LIST AN ITEM ──────────────────────────────────────────────────────────
  if (screen === "list") return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({ minimal:true })}
      {showAuth && AuthModal()}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
      <div style={{ maxWidth:"600px", margin:"0 auto", padding:"100px 24px 60px" }}>
        {!user && (
          <div style={{ background:"var(--y100)", border:"1px solid var(--y200)", borderRadius:"16px", padding:"16px 20px", marginBottom:"24px", display:"flex", alignItems:"center", gap:"12px" }}>
            <span style={{ fontSize:"20px" }}>⚠️</span>
            <div style={{ fontSize:"14px", color:"var(--y800)" }}>
              <strong>{t("Sign up first")}</strong> {t("to list an item. It only takes a minute.")}
              <button onClick={()=>{ setAuthMode("signup"); setShowAuth(true); }} style={{ background:"none", border:"none", color:"var(--amber-ink)", fontWeight:700, cursor:"pointer", marginLeft:"8px", fontFamily:"'DM Sans','Inter',sans-serif", fontSize:"14px" }}>{t("Sign up →")}</button>
            </div>
          </div>
        )}

        {listStep < 4 ? (
          <>
            <div style={{ display:"flex", gap:"4px", marginBottom:"36px" }}>
              {[t("Details"),t("Description"),t("Pricing"),t("Review")].map((s,i)=>(
                <div key={i} style={{ flex:1 }}>
                  <div style={{ height:"4px", borderRadius:"100px", background: i<=listStep?"var(--green)":"var(--line2)", marginBottom:"5px", transition:"background 0.3s" }} />
                  <div style={{ fontSize:"10px", color: i<=listStep?"var(--green)":"var(--muted2)", fontWeight: i===listStep?600:400, textAlign:"center" }}>{s}</div>
                </div>
              ))}
            </div>

            {listStep === 0 && (
              <div style={{ animation:"fadeUp 0.4s ease" }}>
                <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"32px", fontWeight:700, color:"var(--ink)", marginBottom:"6px" }}>{t("What are you listing?")}</h2>
                <p style={{ fontSize:"15px", color:"var(--muted)", marginBottom:"28px" }}>{t("Give it a name that makes it easy to find.")}</p>
                <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
                  <div>
                    <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("Item name *")}</label>
                    <input className="inp" placeholder={t("e.g. Sony A7III Camera with 50mm lens")} value={listForm.title} onChange={e=>setListForm(f=>({...f,title:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("Category *")}</label>
                    <select className="inp" value={listForm.cat} onChange={e=>setListForm(f=>({...f,cat:e.target.value}))}>
                      {CATS.filter(c=>c.id!=="all" && c.id!=="kits").map(c=><option key={c.id} value={c.id}>{c.icon} {t(c.label)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="l-city" style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("City *")}</label>
                    <select id="l-city" className="inp" value={listForm.city} onChange={e=>setListForm(f=>({...f,city:e.target.value}))}>
                      {["Baku","Sumqayit","Ganja","Lankaran","Mingachevir","Shaki","Quba"].map(c=><option key={c} value={c}>{t(c)}</option>)}
                    </select>
                  </div>
                  {listForm.city === "Baku" && (
                    <div>
                      <label htmlFor="l-metro" style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("Nearest metro station for pickup")}</label>
                      <select id="l-metro" className="inp" value={listForm.metro} onChange={e=>setListForm(f=>({...f,metro:e.target.value}))}>
                        {METRO.map(m=><option key={m} value={m}>{t(m)}</option>)}
                      </select>
                      <div style={{ fontSize:"12px", color:"var(--muted2)", marginTop:"6px" }}>{t("Renters filter by metro. Listings with a station get more bookings.")}</div>
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", marginBottom:"8px" }}>{t("Photo")}</div>
                    <label className="slot" style={{ aspectRatio:"16/9", ...(listForm.photo?{ borderStyle:"solid", borderColor:"var(--green)" }:{}) }}>
                      {listForm.photo
                        ? <img src={listForm.photo} alt={t("Your item")} />
                        : <><span style={{ fontSize:"28px" }}>📷</span><strong style={{ color:"var(--ink)" }}>{t("Add a photo of your item")}</strong><span>{t("Real photos help renters trust your listing")}</span></>}
                      <input type="file" accept="image/*" aria-label={t("Add a photo of your item")} onChange={e=>readPhoto(e.target.files?.[0], url=>setListForm(f=>({...f,photo:url})))} />
                    </label>
                    {listForm.photo && <button className="btn btn-ghost" style={{ marginTop:"6px", fontSize:"12px", padding:"6px 10px" }} onClick={()=>setListForm(f=>({...f,photo:null}))}>{t("Remove photo")}</button>}
                  </div>
                  <div>
                    <div style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", marginBottom:"8px" }}>{t("Video (optional)")}</div>
                    {listForm.video
                      ? <video src={listForm.video} controls playsInline muted style={{ width:"100%", borderRadius:"14px", background:"#000", aspectRatio:"16/9" }} />
                      : <label className="slot" style={{ aspectRatio:"16/5" }}>
                          <span style={{ fontSize:"24px" }}>🎥</span>
                          <strong style={{ color:"var(--ink)" }}>{t("Show it working")}</strong>
                          <span>{t("A 10-second video of the drone flying or the speaker playing builds trust.")}</span>
                          <input type="file" accept="video/*" aria-label={t("Show it working")} onChange={e=>{ const f=e.target.files?.[0]; if (f && f.type.startsWith("video/")) setListForm(x=>({...x, video:URL.createObjectURL(f)})); }} />
                        </label>}
                    {listForm.video && <button className="btn btn-ghost" style={{ marginTop:"6px", fontSize:"12px", padding:"6px 10px" }} onClick={()=>setListForm(f=>({...f,video:null}))}>{t("Remove video")}</button>}
                  </div>
                </div>
              </div>
            )}

            {listStep === 1 && (
              <div style={{ animation:"fadeUp 0.4s ease" }}>
                <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"32px", fontWeight:700, color:"var(--ink)", marginBottom:"6px" }}>{t("Describe your item")}</h2>
                <p style={{ fontSize:"15px", color:"var(--muted)", marginBottom:"28px" }}>{t("A clear description helps renters choose your item.")}</p>
                <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
                  <div>
                    <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("Description")}</label>
                    <textarea className="inp" rows={5} placeholder={t("Condition, what's included, any important details...")} value={listForm.desc} onChange={e=>setListForm(f=>({...f,desc:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("Rental rules (one per line)")}</label>
                    <textarea className="inp" rows={3} placeholder={t("Return fully charged\nNo commercial use\nClean before returning")} value={listForm.rules} onChange={e=>setListForm(f=>({...f,rules:e.target.value}))} />
                  </div>
                </div>
              </div>
            )}

            {listStep === 2 && (
              <div style={{ animation:"fadeUp 0.4s ease" }}>
                <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"32px", fontWeight:700, color:"var(--ink)", marginBottom:"6px" }}>{t("Set your price")}</h2>
                <p style={{ fontSize:"15px", color:"var(--muted)", marginBottom:"28px" }}>{t("You keep 100%. LEND takes no fee while we're testing.")}</p>
                <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
                  <div>
                    <label htmlFor="l-retail" style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("What would it cost to buy new? (₼)")}</label>
                    <div style={{ position:"relative" }}>
                      <div style={{ position:"absolute", left:"16px", top:"50%", transform:"translateY(-50%)", fontFamily:"'Fraunces','Lora',serif", fontSize:"20px", color:"var(--muted)", pointerEvents:"none" }}>₼</div>
                      <input id="l-retail" className="inp" style={{ paddingLeft:"34px", fontSize:"20px", fontFamily:"'Fraunces','Lora',serif" }} placeholder="0" type="number" min="0" value={listForm.retail} onChange={e=>setListForm(f=>({...f,retail:e.target.value}))} />
                    </div>
                    {parseInt(listForm.retail) > 0 && (() => {
                      const sug = Math.max(3, Math.round(parseInt(listForm.retail) * 0.03));
                      const dep = Math.round(parseInt(listForm.retail) * 0.1 / 10) * 10;
                      return (
                        <div style={{ marginTop:"10px", background:"var(--inverse)", color:"#fff", borderRadius:"14px", padding:"14px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:"12px", flexWrap:"wrap" }}>
                          <div style={{ fontSize:"13px", lineHeight:1.5 }}>
                            <div style={{ fontWeight:600 }}>{t("Suggested: ₼{s}/day, ₼{d} deposit", { s:sug, d:dep })}</div>
                            <div style={{ color:"rgba(255,255,255,0.55)", fontSize:"12px" }}>{t("A common starting point is about 3% of the item's price per day.")}</div>
                          </div>
                          <button className="btn btn-green" onClick={()=>setListForm(f=>({...f,price:String(sug),deposit:String(dep)}))}>{t("Use these")}</button>
                        </div>
                      );
                    })()}
                  </div>
                  <div>
                    <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("Daily price (₼) *")}</label>
                    <div style={{ position:"relative" }}>
                      <div style={{ position:"absolute", left:"16px", top:"50%", transform:"translateY(-50%)", fontFamily:"'Fraunces','Lora',serif", fontSize:"20px", color:"var(--muted)", pointerEvents:"none" }}>₼</div>
                      <input className="inp" style={{ paddingLeft:"34px", fontSize:"20px", fontFamily:"'Fraunces','Lora',serif" }} placeholder="0" type="number" value={listForm.price} onChange={e=>setListForm(f=>({...f,price:e.target.value}))} />
                    </div>
                  </div>
                  {parseInt(listForm.price) > 0 && renderTierInputs(listForm, setListForm)}
                  <div>
                    <label style={{ fontSize:"13px", fontWeight:600, color:"var(--ink2)", display:"block", marginBottom:"8px" }}>{t("Security deposit (₼) — optional")}</label>
                    {listForm.monthly && <div className="tip">💡 {t("For monthly rentals we recommend a deposit. It's your choice.")}</div>}
                    <div style={{ position:"relative" }}>
                      <div style={{ position:"absolute", left:"16px", top:"50%", transform:"translateY(-50%)", fontFamily:"'Fraunces','Lora',serif", fontSize:"20px", color:"var(--muted)", pointerEvents:"none" }}>₼</div>
                      <input className="inp" style={{ paddingLeft:"34px", fontSize:"20px", fontFamily:"'Fraunces','Lora',serif" }} placeholder="0" type="number" value={listForm.deposit} onChange={e=>setListForm(f=>({...f,deposit:e.target.value}))} />
                    </div>
                    <div style={{ fontSize:"12px", color:"var(--muted2)", marginTop:"6px" }}>{t("Held during the rental and returned when the item comes back safely.")}</div>
                  </div>

                  {listForm.price && (
                    <div style={{ background:"var(--g100)", borderRadius:"14px", padding:"18px" }}>
                      <div style={{ fontSize:"13px", color:"var(--g800)", fontWeight:600, marginBottom:"8px" }}>{t("💰 Your earnings breakdown")}</div>
                      {[
                        [t("Per rental (1 day)"), `₼${Math.round(parseInt(listForm.price)*OWNER_SHARE)}`],
                        [t("Per week"), `₼${Math.round(formTiers(listForm).w*OWNER_SHARE*7)}`],
                        ...(listForm.monthly ? [[t("Per monthly rental"), `₼${Math.round(formTiers(listForm).m*OWNER_SHARE*30)}`]] : []),
                      ].map(([l,v])=>(
                        <div key={l} style={{ display:"flex", justifyContent:"space-between", fontSize:"13px", color:"var(--g800)", marginBottom:"4px" }}>
                          <span>{l}</span><strong>{v}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {listStep === 3 && (
              <div style={{ animation:"fadeUp 0.4s ease" }}>
                <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"32px", fontWeight:700, color:"var(--ink)", marginBottom:"6px" }}>{t("Review your listing")}</h2>
                <p style={{ fontSize:"15px", color:"var(--muted)", marginBottom:"28px" }}>{t("Looks good? Hit publish.")}</p>
                <div className="card" style={{ padding:"24px", marginBottom:"20px" }}>
                  <div style={{ marginBottom:"16px" }}>
                    <ItemPhoto item={{ title:listForm.title, photo:listForm.photo, color:"#1A1A2E", emoji:CATS.find(c=>c.id===listForm.cat)?.icon || "📦" }} height="180px" radius="14px" />
                  </div>
                  {[
                    [t("Title"), listForm.title || "—"],
                    [t("Category"), t(CATS.find(c=>c.id===listForm.cat)?.label || "")],
                    [t("Pickup"), listForm.city === "Baku" ? t("{m} metro, Baku", { m:t(listForm.metro) }) : t(listForm.city)],
                    [t("Daily price"), listForm.price ? `₼${listForm.price}` : "—"],
                    [t("Weekly price"), `₼${formTiers(listForm).w}${t("/day")} (−${formTiers(listForm).wOff}%)`],
                    [t("Monthly rentals"), listForm.monthly ? `₼${formTiers(listForm).m * 30}/${t("month")} (−${formTiers(listForm).mOff}%)` : t("Off")],
                    [t("Deposit"), listForm.deposit ? `₼${listForm.deposit}` : t("None")],
                  ].map(([l,v])=>(
                    <div key={l} style={{ display:"flex", justifyContent:"space-between", fontSize:"14px", padding:"8px 0", borderBottom:"1px solid var(--line)" }}>
                      <span style={{ color:"var(--muted2)" }}>{l}</span>
                      <span style={{ fontWeight:500, color:"var(--ink)" }}>{v}</span>
                    </div>
                  ))}
                </div>
                <div style={{ background:"var(--g50)", border:"1px solid var(--g200)", borderRadius:"14px", padding:"14px 16px", fontSize:"13px", color:"var(--g800)" }}>
                  {t("✓ Renters pay a deposit and photograph your item at pickup, so you have a record of its condition.")}
                </div>
              </div>
            )}

            <div style={{ display:"flex", gap:"10px", marginTop:"28px" }}>
              {listStep > 0 && <button className="btn btn-outline btn-lg" style={{ flex:1 }} onClick={()=>setListStep(s=>s-1)}>{t("← Back")}</button>}
              <button
                className="btn btn-green btn-lg"
                style={{ flex:2 }}
                onClick={()=>{ listStep < 3 ? setListStep(s=>s+1) : submitListing(); }}
                disabled={listStep===0&&!listForm.title}
              >
                {listStep < 3 ? t("Continue →") : busy ? t("Publishing…") : t("Publish listing 🎉")}
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign:"center", animation:"fadeUp 0.5s ease" }}>
            <div style={{ width:"80px", height:"80px", borderRadius:"50%", background:"var(--g100)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px", fontSize:"36px", animation:"pop 0.5s cubic-bezier(0.34,1.56,0.64,1)" }}>🎉</div>
            <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"36px", fontWeight:700, color:"var(--ink)", marginBottom:"8px" }}>{t("You're live!")}</h2>
            <p style={{ fontSize:"16px", color:"var(--muted)", marginBottom:"6px" }}><strong style={{ color:"var(--ink)" }}>{listForm.title}</strong> {t("is now visible to renters.")}</p>
            <p style={{ fontSize:"14px", color:"var(--muted2)", marginBottom:"32px" }}>{t("You'll get notified when someone books.")}</p>
            <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
              <button className="btn btn-green btn-lg btn-full" onClick={()=>{ setDashTab("listings"); setScreen("dashboard"); }}>{t("Manage in dashboard")}</button>
              <button className="btn btn-outline btn-lg btn-full" onClick={()=>{ setListStep(0); setListForm(EMPTY_LIST_FORM); }}>{t("List another item")}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ── DASHBOARD ─────────────────────────────────────────────────────────────
  if (screen === "dashboard" && user) return (
    <div style={{ minHeight:"100vh", background:BG }}><style>{css}</style>
      {Header({ minimal:true })}
      {Notif()}{renderChat()}{renderTabs()}{renderOverlays()}
      <div className="stack-mobile" style={{ maxWidth:"1100px", margin:"0 auto", padding:"90px 24px 60px", display:"grid", gridTemplateColumns:"220px 1fr", gap:"32px", alignItems:"start" }}>

        {/* Sidebar */}
        <div className="card dash-side" style={{ padding:"20px", position:"sticky", top:"90px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"24px", paddingBottom:"20px", borderBottom:"1px solid var(--line)" }}>
            <Avatar name={user.name} src={user.avatar} size={44} bg="var(--green)" />
            <div>
              <div style={{ fontWeight:600, fontSize:"15px", color:"var(--ink)" }}>{user.name}</div>
              <div style={{ fontSize:"12px", color:"var(--muted2)" }}>{t("Member since {y}", { y:user.joined })}</div>
            </div>
          </div>
          <div className="dash-tabs no-scrollbar">
          {[
            { id:"overview",  icon:"◈", label:t("Overview") },
            { id:"bookings",  icon:"📅", label:t("My Bookings") },
            { id:"listings",  icon:"📦", label:t("My Listings") },
            { id:"messages",  icon:"💬", label:t("Messages") },
            { id:"earnings",  icon:"💰", label:t("Earnings") },
            { id:"settings",  icon:"⚙️", label:t("Settings") },
          ].map(item=>(
            <button key={item.id} className={`dash-nav-btn ${dashTab===item.id?"active":""}`} onClick={()=>setDashTab(item.id)}>
              <span>{item.icon}</span> {item.label}
            </button>
          ))}
          </div>
          <div className="dash-extra" style={{ marginTop:"16px", paddingTop:"16px", borderTop:"1px solid var(--line)" }}>
            <button className="dash-nav-btn" onClick={()=>go("help")}><span>🛟</span> {t("Help & support")}</button>
            {user.isAdmin && <button className="dash-nav-btn" onClick={()=>go("admin")}><span>🛡</span> {t("Admin")}</button>}
            <button className="dash-nav-btn" onClick={()=>{ if (LIVE) api.signOut(); setUser(null); setScreen("home"); showNotif(t("Logged out")); }}>
              <span>←</span> {t("Log out")}
            </button>
          </div>
        </div>

        {/* Main content */}
        <div>
          {dashTab === "overview" && (
            <div style={{ animation:"fadeUp 0.3s ease" }}>
              {pushOn === "off" && <div style={{ marginBottom:"16px" }}>{renderPush(true)}</div>}
              <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)", marginBottom:"24px" }}>
                {t("Good morning, {n} 👋", { n:user.name.split(" ")[0] })}
              </h2>

              {(() => {
                const pts = user.points || 0, lv = levelOf(pts), nx = nextLevel(pts);
                const pct = nx ? Math.round((pts - lv.min) / (nx.min - lv.min) * 100) : 100;
                return (
                  <div className="card" style={{ padding:"20px", marginBottom:"20px", display:"flex", gap:"18px", alignItems:"center", flexWrap:"wrap" }}>
                    <div style={{ width:"56px", height:"56px", borderRadius:"16px", background: lv.name==="Gold" ? "#F59E0B" : lv.name==="Silver" ? "#9CA3AF" : "#B45309", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"26px" }}>🏅</div>
                    <div style={{ flex:"1 1 200px", minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize:"16px", color:"var(--ink)" }}>{t("{lv} member", { lv:t(lv.name) })} · {t("{n} points", { n:pts })}</div>
                      <div style={{ fontSize:"12px", color:"var(--muted)", margin:"2px 0 8px" }}>{nx ? t("{n} more points to {lv}: {perk}", { n:nx.min - pts, lv:t(nx.name), perk:t(nx.perk) }) : t(lv.perk)}</div>
                      <div style={{ height:"8px", borderRadius:"100px", background:"var(--soft2)", overflow:"hidden" }}><div style={{ width:`${pct}%`, height:"100%", background:"var(--green)", transition:"width 0.4s" }} /></div>
                      <div style={{ fontSize:"11px", color:"var(--muted2)", marginTop:"6px" }}>{t("Points: 10 per rental day, 20 for the photo check, 50 for an on-time return, 100 for listing an item.")}</div>
                    </div>
                  </div>
                );
              })()}

              <div className="dash-stats" style={{ display:"grid", gridTemplateColumns:"repeat(3,minmax(0,1fr))", gap:"14px", marginBottom:"28px" }}>
                {[
                  { label:t("Active bookings"), value: LIVE ? String(myRentalsList.filter(r => r.status === "booked" || r.status === "active").length) : "1", icon:"📅", color:"var(--b50)" },
                  { label:t("Items listed"), value:`${myListings.length}`, icon:"📦", color:"var(--g50)" },
                  { label:t("Total earned"), value: LIVE ? `₼${earned}` : "₼117", icon:"💰", color:"var(--y100)" },
                ].map(s=>(
                  <div key={s.label} className="card" style={{ padding:"20px", background:s.color, border:"none" }}>
                    <div style={{ fontSize:"24px", marginBottom:"8px" }}>{s.icon}</div>
                    <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)", marginBottom:"4px" }}>{s.value}</div>
                    <div style={{ fontSize:"12px", color:"var(--muted)" }}>{s.label}</div>
                  </div>
                ))}
              </div>

              <h3 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"20px", fontWeight:600, color:"var(--ink)", marginBottom:"16px" }}>{t("Recent activity")}</h3>
              <div className="card" style={{ padding:"20px" }}>
                {ownerRows().length === 0 && <div style={{ fontSize:"13px", color:"var(--muted)", padding:"8px 0" }}>{t("No rentals of your items yet.")}</div>}
                {ownerRows().slice(0,3).map((b,i)=>(
                  <div key={b.id} style={{ display:"flex", alignItems:"center", gap:"14px", padding:"12px 0", borderBottom: i<2?"1px solid var(--line)":"none" }}>
                    <Avatar name={b.avatar} size={38} bg={b.status==="active"?"var(--green)":b.status==="pending"?"#F59E0B":"var(--muted)"} />
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:500, fontSize:"14px", color:"var(--ink)" }}>{t("{r} booked", { r:b.renter })} <em>{t(b.item)}</em></div>
                      <div style={{ fontSize:"12px", color:"var(--muted2)" }}>{b.date} · {daysLabel(b.days)}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>₼{b.total}</div>
                      <Badge label={t(b.status)} color={b.status==="active"?"var(--g100)":b.status==="pending"?"var(--y100)":"var(--soft2)"} text={b.status==="active"?"var(--green-ink)":b.status==="pending"?"var(--amber-ink)":"var(--muted)"} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {dashTab === "bookings" && (
            <div style={{ animation:"fadeUp 0.3s ease" }}>
              <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)", marginBottom:"24px" }}>{t("My Bookings")}</h2>
              {LIVE && (
                <div style={{ display:"flex", flexDirection:"column", gap:"12px", marginBottom:"28px" }}>
                  {myRentalsList.map(r=>{
                    const it = localize(fromDb(r.listing));
                    return (
                      <div key={r.id} className="card" style={{ padding:"14px 16px", display:"flex", alignItems:"center", gap:"14px", flexWrap:"wrap" }}>
                        <div style={{ width:"64px", flexShrink:0 }}><ItemPhoto item={it} height="56px" radius="12px" emojiSize={26} /></div>
                        <div style={{ flex:"1 1 180px", minWidth:0 }}>
                          <div style={{ fontWeight:600, fontSize:"15px", color:"var(--ink)" }}>{it.title}</div>
                          <div style={{ fontSize:"13px", color:"var(--muted2)" }}>{t("by {o}", { o:it.owner })} · {fmtRange(r.start_date, r.end_date)} · {daysLabel(r.days)}</div>
                        </div>
                        <div style={{ textAlign:"right" }}>
                          <div style={{ fontWeight:700, color:"var(--ink)" }}>₼{r.total}</div>
                          <Badge label={t(STATUS_LABEL[r.status])} color={r.status==="cancelled" ? "var(--soft2)" : "var(--g100)"} text={r.status==="cancelled" ? "var(--muted)" : "var(--green-ink)"} />
                          <div style={{ display:"flex", gap:"4px", justifyContent:"flex-end", marginTop:"4px" }}>
                            {r.status !== "cancelled" && <button className="btn btn-ghost" style={{ padding:"4px 8px", fontSize:"12px" }} onClick={()=>openRealBooking(r)}>{t("Show QR →")}</button>}
                            {r.status === "booked" && <button className="btn btn-ghost" style={{ padding:"4px 8px", fontSize:"12px", color:"#EF4444" }} onClick={()=>api.cancelBooking(r.id).then(()=>{ showNotif("Booking cancelled"); loadDashboard(); }).catch(e=>showNotif(e.message,"error"))}>{t("Cancel")}</button>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {myRentalsList.length === 0 && <div className="card" style={{ padding:"20px", textAlign:"center", fontSize:"14px", color:"var(--muted)" }}>{t("No bookings yet")} · <button className="btn btn-ghost" style={{ color:"var(--green-ink)", padding:"2px 6px" }} onClick={()=>go("browse")}>{t("Browse items")}</button></div>}

                  <h3 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", fontWeight:700, color:"var(--ink)", marginTop:"16px" }}>{t("Rentals of your items")}</h3>
                  <p style={{ fontSize:"13px", color:"var(--muted)", marginTop:"-6px" }}>{t("When the renter comes, type the 6-digit code from their screen. First time starts the rental, second time ends it.")}</p>
                  {ownerRentals.length === 0 && <div className="card" style={{ padding:"20px", textAlign:"center", fontSize:"14px", color:"var(--muted)" }}>{t("No rentals of your items yet.")}</div>}
                  {ownerRentals.map(r=>(
                    <div key={r.id} className="card" style={{ padding:"14px 16px", display:"grid", gap:"10px" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:"12px", flexWrap:"wrap" }}>
                        <Avatar name={r.renter?.name || "R"} size={38} bg="#111" />
                        <div style={{ flex:"1 1 180px", minWidth:0 }}>
                          <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>{r.renter?.name || t("Renter")} · <span style={{ fontWeight:400 }}>{r.listing?.title}</span></div>
                          <div style={{ fontSize:"12px", color:"var(--muted)" }}>{fmtRange(r.start_date, r.end_date)} · {daysLabel(r.days)} · ₼{r.total}{r.delivery ? " · " + t("Delivery") : ""}</div>
                        </div>
                        <Badge label={t(STATUS_LABEL[r.status])} color={r.status==="cancelled" ? "var(--soft2)" : "var(--g100)"} text={r.status==="cancelled" ? "var(--muted)" : "var(--green-ink)"} />
                      </div>
                      {(r.pickup_photos || []).some(Boolean) && (
                        <div>
                          <div style={{ fontSize:"12px", color:"var(--muted)", marginBottom:"6px" }}>📸 {t("Condition photos from the renter")}</div>
                          <div style={{ display:"flex", gap:"6px" }}>
                            {r.pickup_photos.filter(Boolean).map((u,j)=>(
                              <a key={j} href={u} target="_blank" rel="noopener noreferrer" aria-label={t("Photo {n}", { n:j+1 })}>
                                <img src={u} alt="" loading="lazy" style={{ width:"64px", height:"64px", objectFit:"cover", borderRadius:"10px", display:"block" }} />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                      {(r.status === "booked" || r.status === "active") && (
                        <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
                          <label htmlFor={`code-${r.id}`} className="sr-only">{t("Code")}</label>
                          <input id={`code-${r.id}`} className="inp" inputMode="numeric" maxLength={7} placeholder="123 456" value={codeInputs[r.id] || ""} onChange={e=>setCodeInputs(c=>({ ...c, [r.id]:e.target.value }))} style={{ flex:"1 1 120px", fontFamily:"monospace", fontSize:"18px", letterSpacing:"3px" }} />
                          <button className="btn btn-green" onClick={()=>confirmCode(r)}>{t(r.status === "booked" ? "Confirm pickup" : "Confirm return")}</button>
                          <button className="btn btn-outline" onClick={()=>openChat(localize(fromDb(r.listing)), r.renter_id, r.renter?.name)}>💬</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {!LIVE && <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
                {booking ? (
                  <div className="card" style={{ padding:"16px 20px", display:"flex", alignItems:"center", gap:"16px" }}>
                    <div style={{ width:"64px", flexShrink:0 }}><ItemPhoto item={booking.item} height="56px" radius="12px" emojiSize={26} /></div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:600, fontSize:"15px", color:"var(--ink)", marginBottom:"3px" }}>{(booking.item.isKit ? findItem(booking.item.id) : localize(booking.item)).title}</div>
                      <div style={{ fontSize:"13px", color:"var(--muted2)" }}>{t("by {o}", { o:booking.item.owner })} · {fmtRange(booking.start, booking.end)} · {daysLabel(booking.days)}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontWeight:700, color:"var(--ink)" }}>₼{booking.total}</div>
                      <Badge label={t({ booked:"Booked", active:"Picked up", returned:"Returned", closed:"Deposit back" }[booking.status] || "Active")} color="var(--g100)" text="var(--green-ink)" />
                      <div><button className="btn btn-ghost" style={{ padding:"4px 8px", fontSize:"12px", marginTop:"4px" }} onClick={()=>go("booked")}>{t("Show QR →")}</button></div>
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign:"center", padding:"60px 20px" }}>
                    <div style={{ fontSize:"40px", marginBottom:"14px" }}>📅</div>
                    <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"22px", color:"var(--ink)", marginBottom:"8px" }}>{t("No bookings yet")}</div>
                    <div style={{ fontSize:"14px", color:"var(--muted2)", marginBottom:"20px" }}>{t("Find something to rent nearby.")}</div>
                    <button className="btn btn-green btn-lg" onClick={()=>setScreen("browse")}>{t("Browse items")}</button>
                  </div>
                )}
              </div>}
            </div>
          )}

          {dashTab === "listings" && (
            <div style={{ animation:"fadeUp 0.3s ease" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"24px" }}>
                <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)" }}>{t("My Listings")}</h2>
                <button className="btn btn-green" onClick={()=>setScreen("list")}>{t("+ Add item")}</button>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
                {myListings.length === 0 && (
                  <div className="card" style={{ padding:"32px 20px", textAlign:"center" }}>
                    <div style={{ fontSize:"36px", marginBottom:"8px" }}>📦</div>
                    <div style={{ fontWeight:600, color:"var(--ink)", marginBottom:"4px" }}>{t("You haven't listed anything yet")}</div>
                    <div style={{ fontSize:"13px", color:"var(--muted)", marginBottom:"16px" }}>{t("Earn from things you don't use every day. It takes 3 minutes.")}</div>
                    <button className="btn btn-green" onClick={()=>setScreen("list")}>{t("List your first item →")}</button>
                  </div>
                )}
                {myListings.map(item=>(
                  <div key={item.id} className="card" style={{ padding:"18px 20px", display:"flex", alignItems:"center", gap:"16px" }}>
                    <div style={{ width:"64px", flexShrink:0 }}><ItemPhoto item={item} height="56px" radius="12px" emojiSize={26} /></div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:"15px", color:"var(--ink)", marginBottom:"3px" }}>{item.title}</div>
                      <div style={{ fontSize:"12px", color:"var(--muted2)", display:"flex", gap:"6px", flexWrap:"wrap", alignItems:"center" }}><MetroTag station={item.metro} city={item.city} /> · ₼{item.price}{t("/day ·")} {item.reviews} {t("reviews")}</div>
                    </div>
                    <div style={{ textAlign:"right", display:"flex", flexDirection:"column", gap:"6px", alignItems:"flex-end" }}>
                      <Badge label={item.availability} color="var(--g100)" text="var(--green-ink)" />
                      <div style={{ display:"flex", gap:"6px" }}>
                        <button className="btn btn-ghost" style={{ padding:"4px 10px", fontSize:"12px" }} onClick={()=>openEdit(item)}>{t("Edit")}</button>
                        <button className="btn btn-ghost" style={{ padding:"4px 10px", fontSize:"12px", color:"#EF4444" }} onClick={()=>{
                          if (!item.real) return;
                          api.setListingActive(item.dbId, false).then(()=>{ setDbItems(xs=>xs.filter(x=>x.id!==item.id)); showNotif("Listing paused. Renters can't see it now."); }).catch(e=>showNotif(e.message,"error"));
                        }}>{t("Pause")}</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {dashTab === "earnings" && (
            <div style={{ animation:"fadeUp 0.3s ease" }}>
              <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)", marginBottom:"24px" }}>{t("Earnings")}</h2>
              <div className="stack-mobile" style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"14px", marginBottom:"28px" }}>
                {(LIVE ? [[`₼${thisMonth}`,t("This month")],[`₼${earned}`,t("All time")],[`₼${pending}`,t("Pending payout")]] : [["₼117",t("This month")],["₼892",t("All time")],["₼35",t("Pending payout")]]).map(([v,l])=>(
                  <div key={l} className="card" style={{ padding:"20px" }}>
                    <div style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"32px", fontWeight:700, color:"var(--ink)", marginBottom:"4px" }}>{v}</div>
                    <div style={{ fontSize:"13px", color:"var(--muted)" }}>{l}</div>
                  </div>
                ))}
              </div>

              <div className="card" style={{ padding:"20px", marginBottom:"20px" }}>
                <div style={{ fontWeight:600, fontSize:"16px", color:"var(--ink)", marginBottom:"16px" }}>{t("Transaction history")}</div>
                {ownerRows().map((b,i)=>(
                  <div key={b.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 0", borderBottom: i<3?"1px solid var(--line)":"none" }}>
                    <div>
                      <div style={{ fontSize:"14px", fontWeight:500, color:"var(--ink)" }}>{b.renter} · {t(b.item)}</div>
                      <div style={{ fontSize:"12px", color:"var(--muted2)" }}>{b.date}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontWeight:700, color:"var(--green-ink)" }}>+₼{Math.round(b.total*OWNER_SHARE)}</div>
                      <div style={{ fontSize:"11px", color:"var(--muted2)" }}>{t("paid to you at pickup")}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="card" style={{ padding:"20px", background:"var(--g50)", border:"1px solid var(--g200)" }}>
                <div style={{ fontWeight:600, color:"var(--g800)", marginBottom:"6px" }}>{t("💵 How you get paid")}</div>
                <div style={{ fontSize:"13px", color:"var(--g800)", lineHeight:1.6 }}>{t("For now the renter pays you directly at pickup, usually in cash. Bank payouts will come with card payments.")}</div>
              </div>
            </div>
          )}

          {dashTab === "messages" && (
            <div style={{ animation:"fadeUp 0.3s ease" }}>
              <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)", marginBottom:"24px" }}>{t("Messages")}</h2>
              {LIVE && convos.length > 0 && (
                <div className="card" style={{ padding:"6px 16px", marginBottom:"16px" }}>
                  {convos.map((c, i)=>{
                    const it = findItem(api.toAppId(c.listing_id)); if (!it) return null;
                    const iAmRenter = c.renter_id === user?.id;
                    const other = iAmRenter ? it.owner : (c.renter?.name || t("Renter"));
                    return (
                      <button key={c.listing_id + ":" + c.renter_id} type="button" onClick={()=>openChat(it, c.renter_id, c.renter?.name)} style={{ display:"flex", alignItems:"center", gap:"12px", width:"100%", padding:"12px 0", background:"none", border:"none", borderBottom: i<convos.length-1?"1px solid var(--line)":"none", cursor:"pointer", textAlign:"left", fontFamily:"inherit" }}>
                        <Avatar name={other} size={42} bg="var(--green)" />
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>{other} · <span style={{ fontWeight:400, color:"var(--muted)" }}>{it.title}</span></div>
                          <div style={{ fontSize:"13px", color:"var(--muted)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{c.sender_id === user?.id ? t("You") + ": " : ""}{c.body}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {Object.keys(chats).length === 0 && !(LIVE && convos.length > 0) ? (
                <div className="card" style={{ padding:"32px", textAlign:"center" }}>
                  <div style={{ fontSize:"36px", marginBottom:"8px" }}>💬</div>
                  <div style={{ fontWeight:600, color:"var(--ink)", marginBottom:"4px" }}>{t("No messages yet")}</div>
                  <div style={{ fontSize:"13px", color:"var(--muted)", marginBottom:"16px" }}>{t("Open any item and tap “Message” to ask the owner a question.")}</div>
                  <button className="btn btn-green" onClick={()=>go("browse")}>{t("Browse items")}</button>
                </div>
              ) : Object.keys(chats).length > 0 && (
                <div className="card" style={{ padding:"6px 16px" }}>
                  {Object.entries(chats).map(([id, msgs], i, arr)=>{
                    const it = findItem(Number(id)); if (!it) return null;
                    const last = msgs[msgs.length-1];
                    return (
                      <button key={id} type="button" onClick={()=>openChat(it)} style={{ display:"flex", alignItems:"center", gap:"12px", width:"100%", padding:"12px 0", background:"none", border:"none", borderBottom: i<arr.length-1?"1px solid var(--line)":"none", cursor:"pointer", textAlign:"left", fontFamily:"inherit" }}>
                        <Avatar name={it.owner} size={42} bg="var(--green)" />
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>{it.owner} · <span style={{ fontWeight:400, color:"var(--muted)" }}>{it.title}</span></div>
                          <div style={{ fontSize:"13px", color:"var(--muted)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{last.from==="me" ? t("You") + ": " : ""}{chatText(last)}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {dashTab === "settings" && (
            <div style={{ animation:"fadeUp 0.3s ease" }}>
              <div style={{ marginBottom:"16px" }}>{renderInstall()}</div>
              <h2 style={{ fontFamily:"'Fraunces','Lora',serif", fontSize:"28px", fontWeight:700, color:"var(--ink)", marginBottom:"24px" }}>{t("Settings")}</h2>
              {renderPush() && <div style={{ marginBottom:"16px" }}>{renderPush()}</div>}
              {LIVE && alerts.length > 0 && (
                <div className="card" style={{ padding:"16px 18px", marginBottom:"16px" }}>
                  <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)", marginBottom:"10px" }}>🔔 {t("My alerts")}</div>
                  <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
                    {alerts.map(a=>(
                      <span key={a.id} className="chip on" style={{ display:"inline-flex", alignItems:"center", gap:"6px" }}>
                        {alertLabel(a)}
                        <button onClick={()=>api.removeAlert(a.id).then(()=>setAlerts(xs=>xs.filter(x=>x.id!==a.id))).catch(e=>showNotif(e.message,"error"))}
                          aria-label={t("Remove alert {what}", { what:alertLabel(a) })} style={{ background:"none", border:"none", color:"inherit", cursor:"pointer", fontSize:"14px", padding:0 }}>✕</button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
                {[
                  { title:t("Account"), desc:`${user.name}${user.email ? " · " + user.email : ""}`, icon:"👤" },
                  { title:t("Payments"), desc:t("For now you pay the owner directly at pickup. Card payments are coming."), icon:"💵" },
                  { title:t("Identity checks"), desc:t("ID checks are coming soon. Not needed to book for now."), icon:"🛡" },
                  { title:t("Privacy & data"), desc:t("What we save and why"), icon:"🔒", action:()=>go("privacy"), actionLabel:t("Read") },
                  { title:t("Help & support"), desc:t("Questions and the Contact LEND chat"), icon:"💬", action:()=>go("help"), actionLabel:t("Open") },
                ].map(s=>(
                  <div key={s.title} className="card" style={{ padding:"18px 20px", display:"flex", alignItems:"center", gap:"14px" }}>
                    <div style={{ width:"40px", height:"40px", borderRadius:"12px", background:"var(--soft)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"20px", flexShrink:0 }}>{s.icon}</div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:600, fontSize:"14px", color:"var(--ink)" }}>{s.title}</div>
                      <div style={{ fontSize:"12px", color:"var(--muted)", overflowWrap:"anywhere" }}>{s.desc}</div>
                    </div>
                    {s.action && <button className="btn btn-outline" style={{ fontSize:"12px", padding:"8px 14px" }} onClick={s.action}>{s.actionLabel}</button>}
                  </div>
                ))}
                {LIVE && (
                  <div className="card" style={{ padding:"18px 20px", border:"1px solid #FCA5A5" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:"14px" }}>
                      <div style={{ width:"40px", height:"40px", borderRadius:"12px", background:"#FEE2E2", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"20px", flexShrink:0 }}>🗑</div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:600, fontSize:"14px", color:"#B91C1C" }}>{t("Delete my account")}</div>
                        <div style={{ fontSize:"12px", color:"var(--muted)" }}>{t("Removes your profile, listings, photos, bookings and messages for good.")}</div>
                      </div>
                      {!delOpen && <button className="btn btn-outline" style={{ fontSize:"12px", padding:"8px 14px", color:"#B91C1C", borderColor:"#FCA5A5" }} onClick={()=>{ setDelOpen(true); setDelText(""); }}>{t("Delete")}</button>}
                    </div>
                    {delOpen && (
                      <div style={{ marginTop:"14px", display:"flex", flexDirection:"column", gap:"10px" }}>
                        <div style={{ fontSize:"13px", color:"var(--ink2)", lineHeight:1.6 }}>{t("This can't be undone. Type DELETE to confirm.")}</div>
                        <input className="inp" value={delText} onChange={e=>setDelText(e.target.value)} placeholder="DELETE" aria-label={t("Type DELETE to confirm")} autoCapitalize="characters" />
                        <div style={{ display:"flex", gap:"10px", flexWrap:"wrap" }}>
                          <button className="btn btn-ghost" onClick={()=>setDelOpen(false)}>{t("Cancel")}</button>
                          <button className="btn" disabled={delText.trim().toUpperCase() !== "DELETE" || busy} style={{ background:"#DC2626", color:"#fff", opacity: delText.trim().toUpperCase() === "DELETE" && !busy ? 1 : 0.5 }}
                            onClick={async ()=>{
                              setBusy(true);
                              try { await api.deleteMyAccount(user.id); setUser(null); setSaved([]); setDelOpen(false); go("home"); showNotif(t("Your account was deleted. Goodbye 👋")); }
                              catch (e) { showNotif(e.message || t("Something went wrong. Try again.")); }
                              finally { setBusy(false); }
                            }}>{busy ? "…" : t("Delete my account")}</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return null;
}
