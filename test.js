/* ================================================================
   ZELFCHECK GELDLOGICA — Pieter Plakt configurator
   Draaien met:  node test.js
   Test de ECHTE waarden en formules uit pieterplakt-configurator.js
   (prijzen, Golf-toeslag, m²-afronding). Faalt een check, dan stopt
   het script met een foutmelding — niets uploaden tot alles slaagt.
   ================================================================ */
const fs = require("fs");
const src = fs.readFileSync(__dirname + "/pieterplakt-configurator.js", "utf8");

// Haal een const-blok letterlijk uit de bron (zelfde code als live)
function pak(naam) {
  const m = src.match(new RegExp("const " + naam + " = ([\\s\\S]*?);"));
  if (!m) throw new Error(naam + " niet gevonden in de bron");
  return eval("(" + m[1] + ")");
}
const PRIJZEN = pak("PRIJZEN");
const MODEL_TOESLAGEN = pak("MODEL_TOESLAGEN");
const ZONNEBAND_PRIJS = pak("ZONNEBAND_PRIJS");
const CONFIG_M2 = parseFloat(src.match(/m2AfrondenOp:\s*([\d.]+)/)[1]);

// Zelfde formule als raamM2() in de widget (cm × cm → m², naar boven op stap)
const raamM2 = (b, h) => Math.ceil((b * h) / 10000 / CONFIG_M2 - 1e-9) * CONFIG_M2;

function assert(naam, werkelijk, verwacht) {
  const ok = Math.abs(werkelijk - verwacht) < 1e-9;
  console.log((ok ? "OK   " : "FOUT ") + naam + " = " + werkelijk + (ok ? "" : " (verwacht: " + verwacht + ")"));
  if (!ok) process.exitCode = 1;
}

// 1. Autoprijs mét Golf-toeslag: h5 XR+ achterportieren (325) + toeslag (50)
//    + achterruit (150) + toeslag (25) + zonneband (95) = 645
const golf = MODEL_TOESLAGEN[0].toeslag;
assert("h5 XR+ achterportieren+achterruit+zonneband incl. Golf-toeslag",
  PRIJZEN.h5.XRPLUS.achterportieren + golf.achterportieren +
  PRIJZEN.h5.XRPLUS.achterruit + golf.achterruit + ZONNEBAND_PRIJS, 645);

// 2. Bus heeft als enige zijramen, in beide pakketten
assert("bus XR zijramen", PRIJZEN.bus.XR.zijramen, 150);
assert("bus XR+ zijramen", PRIJZEN.bus.XRPLUS.zijramen, 185);

// 3. m²-afronding naar boven: 223×78 cm = 1,7394 → 1,8 m²; 100×100 = exact 1,0
assert("raamM2(223,78)", raamM2(223, 78), 1.8);
assert("raamM2(100,100)", raamM2(100, 100), 1.0);

// 4. Elk carrosserietype heeft beide pakketten met dezelfde raam-sleutels
Object.keys(PRIJZEN).forEach((b) => {
  const xr = Object.keys(PRIJZEN[b].XR).sort().join(",");
  const plus = Object.keys(PRIJZEN[b].XRPLUS).sort().join(",");
  if (xr !== plus) { console.log("FOUT prijstabel " + b + ": XR en XR+ hebben verschillende ramen"); process.exitCode = 1; }
});
console.log(process.exitCode ? "\nER ZIJN FOUTEN — niet uploaden." : "\nAlle checks geslaagd.");

// 5. GA4-meting: centrale track-functie + alle afgesproken events aanwezig
const ga4Events = ["configurator_start","configurator_category_select","configurator_step_view","configurator_step_complete","configurator_option_select","configurator_price_view","configurator_back","configurator_form_start","generate_lead"];
ga4Events.forEach((e2) => { if (src.indexOf('"' + e2 + '"') < 0) { console.log("FOUT GA4-event ontbreekt: " + e2); process.exitCode = 1; } });
if ((src.match(/function track\(/g) || []).length !== 1) { console.log("FOUT: track() niet precies 1x gedefinieerd"); process.exitCode = 1; }
if (src.indexOf('event: "offerte_aanvraag"') >= 0) { console.log("FOUT: oud event offerte_aanvraag nog aanwezig (dubbeltelling)"); process.exitCode = 1; }
console.log(process.exitCode ? "GA4-checks: FOUTEN" : "GA4-checks: OK");

// 6. Privacy: straat, huisnummer en plaats gaan nooit naar OpenStreetMap of OSRM
(async () => {
  const velden = { locStraat: "Teststraat", locNr: "987", locPc: "8911 AA", locPlaats: "Leeuwarden" };
  const urls = [];
  const adresVeld = (id) => velden[id] || "";
  const volledigAdres = () => "Teststraat 987, 8911 AA Leeuwarden";
  const metTimeout = (p) => p;
  const CONFIG = { reiskosten: { lat: 53.1922, lng: 5.9905, kmPrijs: 0.35, uurtarief: 75 } };
  let gevonden = true;
  const fetch = async (u) => {
    urls.push(decodeURIComponent(u));
    const j = u.includes("project-osrm") ? { routes: [{ distance: 20000, duration: 1200 }] } : gevonden ? [{ lat: "53.2", lon: "5.79" }] : [];
    return { json: async () => j };
  };
  const bron = src.slice(src.indexOf("async function berekenReiskosten()"), src.indexOf("async function submit()"));
  const bereken = eval("(" + bron.trim() + ")");
  const uit = await bereken();
  const ok = urls.length === 2 && !urls.some((u) => /Teststraat|987|Leeuwarden/.test(u)) && /[?&]postalcode=8911[ +]AA(&|$)/.test(urls[0]) && uit.startsWith("40 km");
  console.log((ok ? "OK   " : "FOUT ") + "alleen de postcode naar OpenStreetMap: " + uit);
  if (!ok) { console.log(urls); process.exitCode = 1; }
  gevonden = false;
  const onbekend = (await bereken()).includes("handmatig bepalen");
  console.log((onbekend ? "OK   " : "FOUT ") + "onbekende postcode: handmatig bepalen");
  if (!onbekend) process.exitCode = 1;
})();
