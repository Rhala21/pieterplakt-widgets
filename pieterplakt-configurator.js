/* ================================================================
   PIETER PLAKT — PRIJSCONFIGURATOR WIDGET
   ----------------------------------------------------------------
   Gebruik in Webflow:
   1. Host dit bestand (bijv. GitHub + jsDelivr)
   2. Plaats een Embed-element op je pagina met:

      <div id="pp-configurator"></div>
      <script src="JOUW-URL/pieterplakt-configurator.js" defer></script>

   Alle klassen hebben een "pp-" voorvoegsel en alle styling staat
   in dit bestand, dus het botst nergens met je Webflow-classes.
   ================================================================ */
(function () {
  "use strict";

  /* ================================================================
     INSTELLINGEN — PAS HIER ALLES NAAR WENS AAN
     Alle bedragen zijn in euro's, inclusief BTW en installatie.
     ================================================================ */
  const CONFIG = {
    toonTitel: true,               // false = geen "Bereken jouw prijs." kop
    telefoon: "0511 700 258",
    email: "info@pieterplakt.nl",
    plaats: "Burgum",
    vanafPrijs: 175,               // getoond als "vanaf \u20ac 175" totdat een carrosserietype is gekozen
    m2AfrondenOp: 0.1,
    reiskosten: {                  // automatische reiskosten-indicatie in de bedrijfsmail
      lat: 53.1922, lng: 5.9905,   // vertrekpunt (Burgum) \u2014 pas gerust aan naar exact bedrijfsadres
      kmPrijs: 0.35,               // \u20ac per km
      uurtarief: 75,               // \u20ac per uur reistijd, excl. btw
    },             // glasoppervlak per raam naar boven afronden op deze stap (0.1 = per 0,1 m\u00b2; 1 = hele m\u00b2)
    agenda: {                      // beschikbaarheid voor het voorkeursdatum-veld
      // Make-webhook op basis van jullie Google Agenda (zie make-setup-instructies.md, scenario 2).
      // Twee antwoordvormen worden ondersteund:
      //   {"datums":["JJJJ-MM-DD", ...]}  -> keuzelijst met ALLEEN deze dagen
      //      (agenda-afspraken met de titel "Pieter Plakt - Blinderen/Tinten")
      //   {"eersteDatum":"JJJJ-MM-DD"}    -> datumveld met deze dag als ondergrens
      // Leeg of onbereikbaar = terugvaloptie hieronder; het formulier blokkeert hier nooit op.
      beschikbaarheidUrl: "https://hook.eu1.make.com/4vm9arlf4mquzylukdhiu6blsoukq03c",
      minDagenVooruit: 3,          // terugvaloptie: eerst mogelijke datum = vandaag + dit aantal dagen
    },
    disclaimer: "Aan de getoonde prijzen kunnen geen rechten worden ontleend. Prijzen onder voorbehoud van fouten en wijzigingen.",
    // PROFESSIONELE MAILKOPPELING (aanbevolen): plak hier de webhook-URL uit Make.com
    // (zie make-setup-instructies.md). Mails gaan dan echt vanaf info@pieterplakt.nl.
    // Zolang dit leeg is, wordt de FormSubmit-terugvaloptie hieronder gebruikt.
    webhookUrl: "https://hook.eu1.make.com/l3k3ofbyejfu2ov33k4gz87npymd3ns9",
    // Terugvaloptie (FormSubmit, gratis maar met FormSubmit-opmaak):
    formEndpoint: "https://formsubmit.co/info@pieterplakt.nl",
  };

  /* ----------------------------------------------------------------
     BEDRIJFSRECLAME \u2014 indicatieve vanaf-prijzen
     LET OP: dit zijn PLACEHOLDERS \u2014 vervang door echte bedragen!
     Getoond als "indicatie vanaf \u20ac \u2026"; rijen = voertuig, kolommen = pakket.
     ---------------------------------------------------------------- */
  const RECLAME_PRIJZEN = {
    auto:    { belettering: 250, half: 950,  vol: 1950 },
    werkbus: { belettering: 300, half: 1250, vol: 2450 },
    vracht:  { belettering: 450, half: 1950, vol: 3950 },
  };

  /* ----------------------------------------------------------------
     PRIJZEN PER CARROSSERIETYPE
     Elk type heeft een eigen blok:
       voorruit   = Voorruit Standaard Ceramisch
       chameleon  = meerprijs Chameleon-folie op de voorruit
       XR / XRPLUS = prijzen per onderdeel, per foliepakket
     Prijs aanpassen = alleen het getal wijzigen in het juiste blok.
     ---------------------------------------------------------------- */
  const PRIJZEN = {
    h3: {          // Hatchback 3-deurs
      voorruit: 195, chameleon: 70,
      XR:     { voorportieren: 170, achterportieren: 175, achterruit: 125 },
      XRPLUS: { voorportieren: 170, achterportieren: 225, achterruit: 150 },
    },
    h5: {          // Hatchback 5-deurs
      voorruit: 195, chameleon: 70,
      XR:     { voorportieren: 170, achterportieren: 275, achterruit: 125 },
      XRPLUS: { voorportieren: 170, achterportieren: 325, achterruit: 150 },
    },
    coupe: {       // Coupé
      voorruit: 195, chameleon: 70,
      XR:     { voorportieren: 170, achterportieren: 295, achterruit: 125 },
      XRPLUS: { voorportieren: 170, achterportieren: 350, achterruit: 165 },
    },
    sedan: {       // Sedan
      voorruit: 195, chameleon: 70,
      XR:     { voorportieren: 170, achterportieren: 375, achterruit: 125 },
      XRPLUS: { voorportieren: 170, achterportieren: 450, achterruit: 165 },
    },
    suv5: {        // Station / SUV
      voorruit: 195, chameleon: 70,
      XR:     { voorportieren: 170, achterportieren: 350, achterruit: 125 },
      XRPLUS: { voorportieren: 170, achterportieren: 450, achterruit: 150 },
    },
    pickup: {      // Pick-up
      voorruit: 225, chameleon: 70,
      XR:     { voorportieren: 175, achterportieren: 175, achterruit: 125 },
      XRPLUS: { voorportieren: 175, achterportieren: 175, achterruit: 165 },
    },
    bus: {         // Bus (met zijramen achterpaneel)
      voorruit: 225, chameleon: 70,
      XR:     { voorportieren: 175, achterportieren: 150, zijramen: 150, achterruit: 125 },
      XRPLUS: { voorportieren: 175, achterportieren: 185, zijramen: 185, achterruit: 150 },
    },
    tesla3: {      // Tesla Model 3
      voorruit: 225, chameleon: 95,
      XR:     { voorportieren: 160, achterportieren: 495, achterruit: 280 },
      XRPLUS: { voorportieren: 160, achterportieren: 495, achterruit: 280 },
    },
  };

  const ZONNEBAND_PRIJS = 95;       // extra optie zonneband voorruit

  /* ----------------------------------------------------------------
     MODELTOESLAGEN — uitzonderingen op de regel
     Wordt automatisch toegepast via de kentekencheck (RDW).
     Nieuwe uitzondering? Kopieer een blok en pas de waarden aan.
     ---------------------------------------------------------------- */
  const MODEL_TOESLAGEN = [
    {
      label: "VW Golf (type 5 t/m 8)",
      merkModel: ["VOLKSWAGEN GOLF"],
      vanafBouwjaar: 2003,            // Golf 5 en nieuwer
      toeslag: { achterportieren: 50, achterruit: 25 },
    },
  ];

  /* ----------------------------------------------------------------
     AUTOMATISCHE TYPE-HERKENNING via kenteken
     Herkent modellen met een eigen prijstabel.
     ---------------------------------------------------------------- */
  const MODEL_TYPES = [
    { merkModel: ["TESLA MODEL 3"], body: "tesla3" },
  ];
  /* ================================================================ */

  const CATS = [
    { id: "auto",    name: "Auto's",                  tag: "Bereken jouw prijs", items: ["Blindering van ramen", "Warmtewerend folie", "Verschillende tintpercentages"] },
    { id: "bus",     name: "Werkbussen",              tag: "Offerte aanvragen",  items: ["Blindering van ramen", "Warmtewerend folie", "Verschillende tintpercentages"] },
    { id: "machine", name: "Machines & Vrachtwagens", tag: "Offerte aanvragen",  items: ["Blindering van ramen", "Warmtewerend folie", "Op locatie"] },
    { id: "pand",    name: "Woning & Bedrijfspand",   tag: "Offerte aanvragen",  items: ["Blindering van ramen", "Warmtewerend folie", "Op locatie"] },
    { id: "reclame", name: "Bedrijfsreclame",         tag: "Prijsindicatie",     items: ["Standaard belettering", "Halve wrap", "Volledige wrap"] },
  ];

  const BODIES = [
    { id: "h3",     name: "Hatchback 3-deurs" },
    { id: "h5",     name: "Hatchback 5-deurs" },
    { id: "coupe",  name: "Coupé" },
    { id: "sedan",  name: "Sedan" },
    { id: "suv5",   name: "Station / SUV" },
    { id: "pickup", name: "Pick-up" },
    { id: "bus",    name: "Bus" },
    { id: "tesla3", name: "Tesla Model 3" },
  ];

  const WINDOWS = {
    voorportieren:   "Voorportieren links & rechts",
    achterportieren: "Achterportieren / achterklep",
    zijramen:        "Zijramen achterpaneel",
    achterruit:      "Enkel achterruit",
  };
  const NAAM_ANDERS = {              // afwijkende benaming per carrosserietype
    pickup: { achterportieren: "Achterportieren links & rechts" },
    bus:    { achterportieren: "Achterportieren links & rechts" },
  };
  const bodyWindows = (body) => body === "bus"
    ? ["voorportieren", "achterportieren", "zijramen", "achterruit"]
    : ["voorportieren", "achterportieren", "achterruit"];
  const winNaam = (body, w) => (NAAM_ANDERS[body] && NAAM_ANDERS[body][w]) || WINDOWS[w];

  const CHAMELEON_ITEMS = [
    "Kleurverloop: blauw, rood/oranje, groen/oranje & paars/roze",
    "Unieke uitstraling",
    "Warmtewering",
  ];

  const PKGS = [
    { id: "XR", name: "Pakket XR", tint: 0.55, items: [
      "Houdt 85% warmtestraling tegen",
      "Blokkeert tot 99% schadelijke UV-straling",
      "Minder airco nodig, bespaart brandstof",
      "Zonder dot-matrix afwerking"] },
    { id: "XRPLUS", name: "Pakket XR+", tint: 0.82, badge: "Meest gekozen", items: [
      "Houdt 85% warmtestraling tegen",
      "Blokkeert tot 99% schadelijke UV-straling",
      "Minder airco nodig, bespaart brandstof",
      "Met dot-matrix afwerking"] },
  ];

  /* ================================================================
     LIVEBEELD — Audi-silhouet met tintbare raamvlakken
     ================================================================ */
  /* ----------------------------------------------------------------
     AUTOMODELLEN — worden per stuk geladen uit de map "cars/" naast
     dit bestand (of vooraf meegegeven via window.PP_CARS).
     Nieuw model? Voeg cars/<naam>.json toe en koppel hem hieronder.
     ---------------------------------------------------------------- */
  const CAR_VOOR_TYPE = {
    h3: "h3", h5: "h5", coupe: "coupe", sedan: "sedan",
    suv5: "station", pickup: "pickup", bus: "bus", tesla3: "tesla3",
  };
  const STANDAARD_AUTO = "station";
  const CAR_BASE = (typeof document !== "undefined" && document.currentScript && document.currentScript.src)
    ? document.currentScript.src.replace(/[^/]*(\?.*)?$/, "") : "";
  const CAR_CACHE = (typeof window !== "undefined" && window.PP_CARS) ? window.PP_CARS : {};
  const CAR_LADEN = {};
  function laadAuto(n) {
    if (CAR_CACHE[n]) return Promise.resolve(CAR_CACHE[n]);
    if (!CAR_LADEN[n]) {
      CAR_LADEN[n] = fetch(CAR_BASE + "cars/" + n + ".json")
        .then((r) => r.json())
        .then((d) => { CAR_CACHE[n] = d; return d; });
    }
    return CAR_LADEN[n];
  }
  /* ================================================================
     STYLING — huisstijl Pieter Plakt, volledig gescoped op .pp-w
     ================================================================ */
  const FONT_URL = "https://api.fontshare.com/v2/css?f[]=clash-display@400,500,600,700&display=swap";
  const CSS = `
.pp-w{--pp-black:#000;--pp-white:#fff;--pp-yellow:#ffb700;--pp-yellow-soft:rgba(255,183,0,.12);
  --pp-text-body:#555;--pp-main-grey:#f6f8fd;--pp-grey:#e3e7f1;--pp-radius:20px;--pp-pill:999px;
  font-family:"Clash Display","Inter",system-ui,sans-serif;font-size:15px;line-height:1.6;color:var(--pp-black);
  background:var(--pp-main-grey);border-radius:var(--pp-radius);padding:28px 20px 0;position:relative;}
.pp-w *,.pp-w *::before,.pp-w *::after{box-sizing:border-box;margin:0;padding:0}
@media (prefers-reduced-motion:reduce){.pp-w *{transition:none!important;animation:none!important}}

.pp-h1{font-weight:600;letter-spacing:-.01em;font-size:clamp(26px,4vw,40px);line-height:1.08}
.pp-h1 em{font-style:normal;color:var(--pp-yellow)}
.pp-sub{color:var(--pp-text-body);margin-top:8px;max-width:560px;font-weight:400}

.pp-steps{display:flex;gap:6px;margin:24px 0 28px;height:6px;max-height:6px;overflow:hidden}
.pp-steps .pp-s{flex:1 1 0;height:6px!important;max-height:6px!important;min-height:0;padding:0!important;border:0;border-radius:var(--pp-pill);background:var(--pp-grey);transition:background .3s}
.pp-steps .pp-s.pp-done{background:var(--pp-yellow)}
.pp-steps .pp-s.pp-active{background:linear-gradient(90deg,var(--pp-yellow) 50%,var(--pp-grey) 50%)}
.pp-step-label{display:inline-block;background:var(--pp-black);color:var(--pp-white);font-weight:500;
  font-size:11px;letter-spacing:.1em;text-transform:uppercase;padding:5px 14px;border-radius:var(--pp-pill);margin-bottom:12px}
.pp-step-title{font-weight:600;letter-spacing:-.01em;font-size:clamp(21px,3vw,28px);margin-bottom:6px}
.pp-step-sub{color:var(--pp-text-body);margin-bottom:22px;max-width:620px}
.pp-group-title{font-weight:600;font-size:19px;margin:28px 0 4px}
.pp-group-sub{color:var(--pp-text-body);font-size:14px;margin-bottom:14px}

.pp-panel{display:none}
.pp-panel.pp-visible{display:block;animation:ppfade .35s ease}
@keyframes ppfade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

.pp-grid{display:grid;gap:14px}
.pp-grid.pp-c2{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
.pp-grid.pp-c3{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}
.pp-grid.pp-c4{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}

.pp-card{background:var(--pp-white);border:1.5px solid var(--pp-grey);border-radius:var(--pp-radius);
  padding:20px;cursor:pointer;transition:border-color .2s,box-shadow .2s,transform .15s;position:relative}
.pp-card:hover{border-color:#c9d2e4;transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.05)}
.pp-card:focus-visible{outline:2.5px solid var(--pp-yellow);outline-offset:2px}
.pp-card.pp-selected{border-color:var(--pp-yellow);box-shadow:0 0 0 3px var(--pp-yellow-soft),0 8px 24px rgba(0,0,0,.05)}
.pp-card .pp-name{font-weight:600;font-size:17px;letter-spacing:-.005em;padding-right:28px}
.pp-card .pp-tag{font-size:12px;color:var(--pp-text-body);margin-top:2px}
.pp-card .pp-price{font-weight:700;font-size:19px;margin-top:12px}
.pp-card ul{margin:12px 0 0;padding-left:17px;color:var(--pp-text-body);font-size:13px;list-style:disc}
.pp-card ul li{margin-bottom:4px}
.pp-badge{position:absolute;top:-11px;right:16px;background:var(--pp-yellow);color:var(--pp-black);
  font-size:11px;font-weight:600;letter-spacing:.04em;padding:4px 12px;border-radius:var(--pp-pill)}
.pp-check{position:absolute;top:16px;right:16px;width:22px;height:22px;border-radius:50%;
  border:1.5px solid var(--pp-grey);display:grid;place-items:center;font-size:12px;color:var(--pp-black);
  transition:all .2s;background:var(--pp-white)}
.pp-card.pp-selected .pp-check{background:var(--pp-yellow);border-color:var(--pp-yellow)}
.pp-card.pp-selected .pp-check::after{content:"\\2713";font-weight:700}

.pp-preview{background:var(--pp-white);border:1.5px solid var(--pp-grey);border-radius:var(--pp-radius);
  padding:16px 16px 6px;margin-bottom:22px}
.pp-preview .pp-hint{font-size:12px;color:var(--pp-text-body);text-align:center;padding-bottom:10px}
.pp-preview{perspective:1200px;overflow:hidden}
.pp-preview svg{width:100%;height:190px;display:block;margin:0 auto;transform-origin:center;
  transition:transform .42s cubic-bezier(.33,.9,.35,1),opacity .42s cubic-bezier(.33,.9,.35,1)}
@media(max-width:560px){.pp-preview svg{height:150px}}
.pp-preview svg.pp-notrans{transition:none!important}
.pp-preview svg.pp-out-l{transform:rotateY(-72deg) translateZ(-70px) scale(.94);opacity:0}
.pp-preview svg.pp-out-r{transform:rotateY(72deg) translateZ(-70px) scale(.94);opacity:0}
.pp-car{fill:var(--pp-black)}
.pp-win{transition:fill .35s;pointer-events:none}
.pp-zb{fill:var(--pp-yellow);opacity:0;transition:opacity .35s;stroke:var(--pp-yellow);stroke-width:0;stroke-linejoin:round}
svg[data-view="side"] .pp-zb{stroke-width:1.4}
.pp-zb.pp-on{opacity:.96}
.pp-zbm{opacity:0;transition:opacity .35s;pointer-events:none}
.pp-zbm.pp-on{opacity:1}

.pp-kenteken{display:flex;gap:0;max-width:340px;margin-bottom:8px;border-radius:12px;overflow:hidden;border:1.5px solid var(--pp-grey)}
.pp-kenteken .pp-nl{background:#003399;color:#fff;font-weight:600;font-size:12px;display:grid;place-items:center;padding:0 12px}
.pp-kenteken input{flex:1;border:0;background:var(--pp-yellow);color:var(--pp-black);
  font-family:inherit;font-weight:700;font-size:22px;letter-spacing:.15em;text-transform:uppercase;padding:12px 14px;min-width:0}
.pp-kenteken input::placeholder{color:var(--pp-black);opacity:.35}
.pp-kenteken input:focus{outline:none}
.pp-rdw{font-size:13px;color:var(--pp-text-body);margin:2px 0 6px;min-height:18px}
.pp-rdw strong{color:var(--pp-black);font-weight:600}
.pp-field{margin-bottom:14px}
.pp-field label{display:block;font-size:13px;color:var(--pp-text-body);margin-bottom:6px;font-weight:500}
.pp-field input,.pp-field select,.pp-field textarea{width:100%;background:var(--pp-white);border:1.5px solid var(--pp-grey);
  color:var(--pp-black);border-radius:14px;padding:12px 14px;font-family:inherit;font-size:14px}
.pp-field input:focus,.pp-field select:focus,.pp-field textarea:focus{outline:none;border-color:var(--pp-yellow);box-shadow:0 0 0 3px var(--pp-yellow-soft)}
.pp-field-hint{font-size:12px;color:var(--pp-text-body);margin-top:5px;min-height:1em}
.pp-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
@media(max-width:560px){.pp-form-grid{grid-template-columns:1fr}}

.pp-toggle{display:flex;align-items:flex-start;gap:12px;background:var(--pp-white);border:1.5px solid var(--pp-grey);
  border-radius:var(--pp-radius);padding:18px 20px;cursor:pointer;margin-top:18px;transition:border-color .2s}
.pp-toggle:hover{border-color:#c9d2e4}
.pp-toggle input{margin-top:3px;accent-color:var(--pp-yellow);width:17px;height:17px;flex:none}
.pp-toggle .pp-t-title{font-weight:600}
.pp-toggle .pp-t-sub{font-size:13px;color:var(--pp-text-body)}
.pp-toggle ul{margin:6px 0 0;padding-left:16px;font-size:13px;color:var(--pp-text-body);list-style:disc}
.pp-toggle ul li{margin-bottom:2px}

.pp-icon svg{display:block;width:38px;height:38px}
.pp-raam{display:flex;align-items:center;gap:8px;background:var(--pp-white);border:1.5px solid var(--pp-grey);
  border-radius:14px;padding:10px 12px;margin-bottom:8px;flex-wrap:wrap}
.pp-raam .pp-raam-nr{font-weight:600;font-size:13px;white-space:nowrap;min-width:58px}
.pp-raam input{background:var(--pp-main-grey);border:1.5px solid var(--pp-grey);border-radius:10px;
  padding:8px 10px;font-family:inherit;font-size:13px;color:var(--pp-black)}
.pp-raam input:focus{outline:none;border-color:var(--pp-yellow)}
.pp-raam .pp-ref{flex:1;min-width:150px}
.pp-raam .pp-dim{width:72px;text-align:center}
.pp-raam .pp-m2{font-size:13px;color:var(--pp-text-body);white-space:nowrap;min-width:78px}
.pp-raam .pp-x{border:0;background:none;color:var(--pp-text-body);font-size:16px;cursor:pointer;padding:2px 6px}
.pp-raam .pp-x:hover{color:var(--pp-black)}
.pp-raam .pp-dup{border:0;background:none;color:var(--pp-text-body);font-size:15px;cursor:pointer;padding:2px 4px;line-height:1}
.pp-raam .pp-dup:hover{color:var(--pp-black)}
.pp-x-floor{border:0;background:none;color:var(--pp-text-body);font-size:16px;cursor:pointer;padding:2px 7px;vertical-align:1px}
.pp-x-floor:hover{color:var(--pp-black)}
.pp-btn.pp-mini{padding:9px 18px;font-size:13px;background:var(--pp-white);color:var(--pp-black);border-color:var(--pp-grey);margin-top:2px}
.pp-btn.pp-mini:hover{border-color:var(--pp-yellow);opacity:1}
.pp-bar{position:sticky;bottom:0;z-index:20;margin:26px -20px 0;
  background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border-top:1px solid var(--pp-grey);
  border-radius:0 0 var(--pp-radius) var(--pp-radius)}
.pp-bar-in{padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.pp-total .pp-lbl{font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:var(--pp-text-body);font-weight:500}
.pp-total .pp-amt{font-weight:700;font-size:24px;letter-spacing:-.005em;font-variant-numeric:tabular-nums}
.pp-total .pp-btw{font-size:11px;color:var(--pp-text-body)}
.pp-btns{display:flex;gap:10px}
.pp-btn{font-family:inherit;font-weight:500;font-size:14px;border-radius:var(--pp-pill);padding:13px 26px;
  cursor:pointer;border:1.5px solid var(--pp-black);background:var(--pp-black);color:var(--pp-white);transition:all .2s}
.pp-btn:hover{opacity:.85}
.pp-btn:focus-visible{outline:2.5px solid var(--pp-yellow);outline-offset:2px}
.pp-btn.pp-primary{background:var(--pp-yellow);border-color:var(--pp-yellow);color:var(--pp-black);font-weight:600}
.pp-btn.pp-primary:hover{filter:brightness(1.05);opacity:1}
.pp-btn:disabled{opacity:.3;cursor:not-allowed}

.pp-summary{background:var(--pp-white);border:1.5px solid var(--pp-grey);border-radius:var(--pp-radius);padding:24px;margin-bottom:22px}
.pp-summary h3{font-weight:600;font-size:17px;letter-spacing:-.005em;margin-bottom:14px}
.pp-row{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px dashed var(--pp-grey);font-size:14px;color:var(--pp-text-body)}
.pp-row:last-of-type{border-bottom:0}
.pp-row .pp-r-price{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--pp-black);font-weight:600}
.pp-row.pp-total-row{border-top:1.5px solid var(--pp-grey);border-bottom:0;margin-top:6px;padding-top:14px;font-weight:700;font-size:18px;color:var(--pp-black)}
.pp-row.pp-total-row .pp-r-price{background:var(--pp-yellow);padding:2px 14px;border-radius:var(--pp-pill)}
.pp-note{font-size:12px;color:var(--pp-text-body);margin-top:10px}

.pp-status{counter-reset:ppst;list-style:none;margin-top:6px}
.pp-status li{counter-increment:ppst;position:relative;padding:0 0 18px 42px;font-size:14px;color:var(--pp-text-body)}
.pp-status li::before{content:counter(ppst);position:absolute;left:0;top:-3px;width:28px;height:28px;border-radius:50%;
  border:1.5px solid var(--pp-grey);display:grid;place-items:center;font-weight:600;font-size:12px;color:var(--pp-black);background:var(--pp-white)}
.pp-status li::after{content:"";position:absolute;left:13.5px;top:28px;bottom:0;width:1.5px;background:var(--pp-grey)}
.pp-status li:last-child::after{display:none}
.pp-status li:first-child::before{background:var(--pp-yellow);border-color:var(--pp-yellow)}

.pp-contact{display:flex;flex-wrap:wrap;gap:8px 24px;font-size:13px;color:var(--pp-text-body);margin-top:18px}
.pp-contact strong{color:var(--pp-black);font-weight:600}

.pp-done{text-align:center;padding:56px 20px}
.pp-done-msg{max-width:520px;margin:24px auto 0;background:var(--pp-yellow-soft);border:1.5px solid var(--pp-yellow);
  border-radius:var(--pp-radius);padding:18px 22px;font-size:14px;color:var(--pp-black)}
.pp-done-msg strong{white-space:nowrap}
.pp-done .pp-ring{width:68px;height:68px;border-radius:50%;background:var(--pp-yellow);
  display:grid;place-items:center;margin:0 auto 20px;font-size:32px;color:var(--pp-black);font-weight:700}
.pp-hidden{display:none!important}
`;

  /* ================================================================
     MARKUP
     ================================================================ */
  const HTML = `
  ${CONFIG.toonTitel ? `
  <h2 class="pp-h1">Bereken jouw prijs<em>.</em></h2>
  <p class="pp-sub">Stel in een paar stappen jouw blindering samen en zie direct de totaalprijs, inclusief installatie.</p>` : ""}

  <div class="pp-steps" data-pp="stepBar" aria-hidden="true"></div>

  <section class="pp-panel" data-pp="p1">
    <div class="pp-step-label">Stap 1 van 4</div>
    <h3 class="pp-step-title">Wat wil je laten blinderen?</h3>
    <p class="pp-step-sub">Voor auto's berekenen we direct jouw prijs. Voor overige categorie\u00ebn stellen we een offerte op maat op.</p>
    <div class="pp-grid pp-c4" data-pp="catGrid"></div>
  </section>

  <section class="pp-panel" data-pp="p2">
    <div class="pp-step-label">Stap 2 van 4</div>
    <h3 class="pp-step-title">Voertuiggegevens</h3>
    <p class="pp-step-sub">Vul je kenteken in en we halen automatisch je voertuiggegevens op. Kies daarna het type dat bij jouw voertuig past.</p>
    <div class="pp-kenteken">
      <div class="pp-nl">NL</div>
      <input data-pp="kenteken" placeholder="XX-999-X" maxlength="8" aria-label="Kenteken">
    </div>
    <p class="pp-rdw" data-pp="rdwStatus"></p>
    <div class="pp-grid pp-c4" data-pp="bodyGrid" style="margin-top:16px"></div>
  </section>

  <section class="pp-panel" data-pp="p3">
    <div class="pp-step-label">Stap 3 van 4</div>
    <h3 class="pp-step-title">Kies jouw foliepakket</h3>
    <p class="pp-step-sub">Het pakket geldt voor de zijruiten en achterruit. Alle pakketten zijn inclusief installatie en montage.</p>
    <div class="pp-preview">
      <svg data-pp="carSvg2" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Livebeeld tintniveau"></svg>
      <div class="pp-hint">Livebeeld van het tintniveau van jouw pakket \u00b7 v3.15</div>
    </div>
    <div class="pp-grid pp-c2" data-pp="pkgGrid"></div>
  </section>

  <section class="pp-panel" data-pp="p4">
    <div class="pp-step-label">Stap 4 van 4</div>
    <h3 class="pp-step-title">Welke ruiten wil je laten blinderen?</h3>
    <p class="pp-step-sub">Selecteer de ruiten. In het livebeeld zie je direct welke ruiten getint worden.</p>
    <div class="pp-preview">
      <svg data-pp="carSvg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Livebeeld van geselecteerde ruiten"></svg>
      <div class="pp-hint">Livebeeld \u2014 jouw pakketkeuze bepaalt hoe donker de tint is \u00b7 v3.15</div>
    </div>

    <h4 class="pp-group-title">Voorzijde</h4>
    <p class="pp-group-sub">Optioneel: kies een folie voor de voorruit.</p>
    <div class="pp-grid pp-c2" data-pp="vrGrid"></div>
    <label class="pp-toggle">
      <input type="checkbox" data-pp="zonneband">
      <span>
        <span class="pp-t-title">Extra optie: zonneband voorruit <span data-pp="zbPrijs"></span></span><br>
        <span class="pp-t-sub">Alleen het bovenste deel van de voorruit.</span>
      </span>
    </label>

    <h4 class="pp-group-title">Zijruiten & achterruit</h4>
    <p class="pp-group-sub">Prijzen op basis van jouw voertuig en pakket <span data-pp="pkgNaam"></span>.</p>
    <div class="pp-grid pp-c2" data-pp="winGrid"></div>

    <label class="pp-toggle">
      <input type="checkbox" data-pp="removeFoil">
      <span>
        <span class="pp-t-title">Bestaande raamfolie verwijderen</span><br>
        <span class="pp-t-sub">Afhankelijk van de hoeveelheid en oppervlakte is dit maatwerk. Daarom berekenen we dit op locatie.</span>
      </span>
    </label>
  </section>

  <section class="pp-panel" data-pp="p6">
    <div class="pp-step-label">Stap 2 van 4</div>
    <h3 class="pp-step-title">Waar gaat het om?</h3>
    <p class="pp-step-sub">Kies het type pand en de folie die je zoekt.</p>
    <h4 class="pp-group-title">Type pand</h4>
    <div class="pp-grid pp-c2" data-pp="pandGrid" style="margin-bottom:8px"></div>
    <h4 class="pp-group-title">Soort folie</h4>
    <div class="pp-grid pp-c4" data-pp="folieGrid"></div>
  </section>

  <section class="pp-panel" data-pp="p7">
    <div class="pp-step-label">Stap 3 van 4</div>
    <h3 class="pp-step-title">Jouw ramen</h3>
    <p class="pp-step-sub">Vul per verdieping de ramen in \u2014 <strong>maten in centimeters</strong>. Een referentie helpt ons (bijvoorbeeld "raam naast de voordeur").</p>
    <div data-pp="floors"></div>
    <button type="button" class="pp-btn pp-mini" data-pp="addFloor">+ Verdieping toevoegen</button>
    <p class="pp-note" style="margin-top:16px">Totaal glasoppervlak: <strong data-pp="m2Totaal">0 m\u00b2</strong></p>
  </section>

  <section class="pp-panel" data-pp="p8">
    <div class="pp-step-label">Stap 2 van 3</div>
    <h3 class="pp-step-title">Waar komt de reclame op?</h3>
    <p class="pp-step-sub">Kies het voertuig en het gewenste pakket voor een prijsindicatie.</p>
    <h4 class="pp-group-title">Voertuig</h4>
    <div class="pp-grid pp-c3" data-pp="recVoertuigGrid" style="margin-bottom:8px"></div>
    <h4 class="pp-group-title">Pakket</h4>
    <div class="pp-grid pp-c3" data-pp="recPakketGrid"></div>
    <p class="pp-note" data-pp="recIndicatie" style="margin-top:14px"></p>
  </section>

  <section class="pp-panel" data-pp="p5">
    <div class="pp-step-label" data-pp="p5Label">Bijna klaar</div>
    <h3 class="pp-step-title">Mooi, wat leuk dat je met ons kennis wilt maken.</h3>
    <div class="pp-summary" data-pp="summaryBox"></div>
    <div data-pp="quoteForm">
      <div class="pp-form-grid">
        <div class="pp-field"><label>Voornaam*</label><input data-pp="fn" required></div>
        <div class="pp-field"><label>Achternaam</label><input data-pp="ln"></div>
        <div class="pp-field"><label>E-mailadres*</label><input data-pp="em" type="email" required></div>
        <div class="pp-field"><label>Telefoonnummer*</label><input data-pp="tel" type="tel" required></div>
        <div class="pp-field">
          <label>Voorkeursdatum (op basis van beschikbaarheid)</label>
          <input data-pp="wanneer" type="date">
          <div class="pp-field-hint" data-pp="wanneerHint"></div>
        </div>
        <div class="pp-field">
          <label>Hoe ben je bij ons terechtgekomen?</label>
          <select data-pp="herkomst">
            <option value="">Maak een keuze (optioneel)</option>
            <option>Google</option>
            <option>Social media</option>
            <option>Via via / aanbeveling</option>
            <option>Eerder klant geweest</option>
            <option>Anders</option>
          </select>
        </div>
        <div data-pp="locField" style="display:none;grid-column:1/-1">
          <div class="pp-form-grid">
            <div class="pp-field"><label>Straat*</label><input data-pp="locStraat" placeholder="Straatnaam"></div>
            <div class="pp-field"><label>Huisnummer*</label><input data-pp="locNr" placeholder="12"></div>
            <div class="pp-field"><label>Postcode*</label><input data-pp="locPc" placeholder="1234 AB"></div>
            <div class="pp-field"><label>Dorp/Stad*</label><input data-pp="locPlaats" placeholder="Plaatsnaam"></div>
          </div>
        </div>
      </div>
      <div class="pp-field"><label>Bericht</label><textarea data-pp="msg" rows="3"></textarea></div>
      <div class="pp-summary">
        <h3>Status van jouw aanvraag</h3>
        <ol class="pp-status">
          <li>Aanvraag verstuurd</li>
          <li>Je ontvangt een overzicht per e-mail</li>
          <li>We nemen contact met je op</li>
          <li>Binnen 2 werkdagen sturen we een mail met de eerst beschikbare mogelijkheid</li>
          <li>Blindering gepland \u2014 je ontvangt een bevestiging per e-mail</li>
        </ol>
        <div class="pp-contact">
          <span>Liever direct contact? <strong>${CONFIG.telefoon}</strong></span>
          <span><strong>${CONFIG.email}</strong></span>
          <span>${CONFIG.plaats}</span>
        </div>
      </div>
    </div>
    <div class="pp-done pp-hidden" data-pp="doneBox">
      <div class="pp-ring">\u2713</div>
      <h3 class="pp-step-title">Aanvraag verstuurd.</h3>
      <p class="pp-step-sub" style="margin:8px auto 0">Je ontvangt een overzicht per e-mail.</p>
      <div class="pp-done-msg">Bedankt voor je aanvraag! Wij sturen binnen 2 werkdagen een mailtje met de eerst beschikbare mogelijkheid. Kun je daar niet op wachten? Neem dan telefonisch contact met ons op via <strong>${CONFIG.telefoon}</strong>.</div>
    </div>
  </section>

  <div class="pp-bar">
    <div class="pp-bar-in">
      <div class="pp-total">
        <div class="pp-lbl">Totaalbedrag</div>
        <div class="pp-amt" data-pp="totalAmt">\u20ac 0</div>
        <div class="pp-btw" data-pp="btwLine">Inclusief BTW \u00b7 inclusief installatie</div>
      </div>
      <div class="pp-btns">
        <button type="button" class="pp-btn" data-pp="btnPrev">Vorige stap</button>
        <button type="button" class="pp-btn pp-primary" data-pp="btnNext" disabled>Volgende stap</button>
      </div>
    </div>
  </div>`;

  /* ================================================================
     WIDGET-LOGICA
     ================================================================ */
  function init(root) {
    root.classList.add("pp-w");
    root.innerHTML = HTML;
    const $ = (name) => root.querySelector('[data-pp="' + name + '"]');

    const state = {
      step: 1, cat: null, body: null,
      windows: new Set(["achterportieren"]),                 // standaard voorgeselecteerd
      voorzijde: null,                                         // null | "ceramisch" | "chameleon"
      rdw: null, modelToeslag: null,
      removeFoil: false, pkg: "XR", zonneband: false,          // Pakket XR standaard
      handmatig: false,                                        // true = gebruiker koos zelf een type; RDW overschrijft dan niet
      pand: { type: null, folie: null, floors: [
        { naam: "Begane grond", ramen: [{ ref: "", b: "", h: "" }] },
        { naam: "Eerste verdieping", ramen: [{ ref: "", b: "", h: "" }] },
      ] },
      reclame: { voertuig: null, pakket: null },
    };
    const euro = (n) => "\u20ac " + n.toLocaleString("nl-NL");
    // klant- en RDW-invoer veilig maken voor HTML-context (pagina + mails)
    const esc = (t) => String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const prijzen = () => PRIJZEN[state.body] || PRIJZEN.sedan;

    /* -------- GA4-METING: één centrale functie, events via de dataLayer --------
       GTM (GTM-PCJNQNCK) + CookieYes bepalen of er echt naar GA4 wordt gestuurd,
       dus dit respecteert de cookietoestemming vanzelf. Geen persoonsgegevens:
       alleen categorieën, stapnummers, optie-id's en prijssegmenten. */
    const STAPNAMEN = { 1: "categorie", 2: "voertuig", 3: "pakket", 4: "ruiten", 5: "contact", 6: "pand", 7: "ramen", 8: "reclame" };
    const REQUEST_TYPE = () => state.cat === "auto" ? "directe_prijs" : state.cat === "reclame" ? "prijsindicatie" : "offerte";
    const PRICING_TYPE = () => state.cat === "auto" ? "direct" : state.cat === "reclame" ? "indicatie" : "offerte";
    const stapNr = (step) => { const i = stappen().indexOf(step); return i < 0 ? step : i + 1; };
    const prijsBucket = (n) => n < 250 ? "0-250" : n < 500 ? "250-500" : n < 750 ? "500-750" : n < 1000 ? "750-1000" : "1000+";
    const gemeten = { start: false, views: {}, done: {}, form: false, prijs: null };
    function track(event, params) {
      try {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(Object.assign({ event: event, category: state.cat || "geen" }, params || {}));
      } catch (e) { /* meten mag de configurator nooit breken */ }
    }
    function trackStart() {
      if (gemeten.start) return;
      gemeten.start = true;
      track("configurator_start", {});
    }
    function trackOptie(groep, waarde) {
      trackStart();
      track("configurator_option_select", { option_group: groep, option_value: String(waarde), step_number: stapNr(state.step) });
    }
    function trackPrijs() {
      let bedrag = null;
      if (state.cat === "auto") bedrag = calc().total;
      else if (state.cat === "reclame") bedrag = reclameInfo().prijs;
      if (bedrag == null || !(bedrag > 0) || gemeten.prijs === bedrag) return;
      gemeten.prijs = bedrag;
      track("configurator_price_view", { price_amount: bedrag, currency: "EUR", price_bucket: prijsBucket(bedrag), pricing_type: PRICING_TYPE() });
    }

    $("zbPrijs").textContent = "(+ " + euro(ZONNEBAND_PRIJS) + ")";

    function cardHTML(o) {
      return `<div class="pp-card" role="button" tabindex="0" data-id="${o.id}">
        <div class="pp-check"></div>
        ${o.icon ? `<div class="pp-icon">${o.icon}</div>` : ""}
        <div class="pp-name">${o.name}</div>
        ${o.tag ? `<div class="pp-tag">${o.tag}${o.noInstall ? "" : " \u00b7 inclusief installatie"}</div>` : `<div class="pp-tag">${o.noInstall ? "" : "Inclusief installatie"}</div>`}
        ${o.badge ? `<div class="pp-badge">${o.badge}</div>` : ""}
        ${o.price != null ? `<div class="pp-price">${o.price}</div>` : ""}
        ${o.items ? `<ul>${o.items.map((i) => `<li>${i}</li>`).join("")}</ul>` : ""}
      </div>`;
    }
    function bindCards(grid, onPick) {
      grid.querySelectorAll(".pp-card").forEach((c) => {
        const act = () => onPick(c.dataset.id, c);
        c.addEventListener("click", act);
        c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
      });
    }
    function selectOne(grid, id) {
      grid.querySelectorAll(".pp-card").forEach((c) => c.classList.toggle("pp-selected", c.dataset.id === id));
    }

    /* -------- kentekencheck (RDW Open Data, gratis) -------- */
    function zoekMatch(lijst, merk, model, jaar) {
      const naam = ((merk || "") + " " + (model || "")).toUpperCase();
      return lijst.find((t) =>
        t.merkModel.some((z) => naam.includes(z.toUpperCase())) &&
        (!t.vanafBouwjaar || (jaar && jaar >= t.vanafBouwjaar)) &&
        (!t.totBouwjaar || (jaar && jaar <= t.totBouwjaar))
      ) || null;
    }
    function bodyVanRdw(v, carr) {
      const deuren = parseInt(v.aantal_deuren, 10) || 0;
      const soort = (v.voertuigsoort || "").toLowerCase();
      const inr = (v.inrichting || "").toLowerCase();
      // 1) Europese carrosseriecode (betrouwbaarst): AA=sedan, AB=hatchback, AC=station, AD=coupé, AE=cabrio, AF=MPV
      const code = carr ? String(carr.carrosserietype || "").toUpperCase() : "";
      const oms = carr ? String(carr.type_carrosserie_europese_omschrijving || "").toLowerCase() : "";
      if (soort.includes("bedrijfsauto") || inr.includes("gesloten opbouw") || inr.includes("bestel")) return "bus";
      if (code === "AB" || oms.includes("hatchback")) return deuren >= 4 ? "h5" : "h3";
      if (code === "AA" || oms.includes("sedan")) return "sedan";
      if (code === "AC" || oms.includes("station")) return "suv5";
      if (code === "AD" || code === "AE" || oms.includes("coup") || oms.includes("cabrio")) return "coupe";
      if (code === "AF" || oms.includes("multipurpose") || oms.includes("mpv")) return "suv5";
      // 2) Terugvallen op het inrichting-veld
      if (inr.includes("pick")) return "pickup";
      if (inr.includes("hatchback")) return deuren >= 4 ? "h5" : "h3";
      if (inr.includes("sedan")) return "sedan";
      if (inr.includes("station") || inr.includes("mpv") || inr.includes("multipurpose") || inr.includes("terrein")) return "suv5";
      if (inr.includes("coup") || inr.includes("cabrio")) return "coupe";
      return null;
    }
    let rdwTimer = null;
    async function kentekenCheck() {
      const raw = $("kenteken").value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      const status = $("rdwStatus");
      state.rdw = null; state.modelToeslag = null;
      if (raw.length < 6) { status.textContent = ""; update(); return; }
      status.textContent = "Kenteken opzoeken\u2026";
      try {
        const [res, resCarr] = await Promise.all([
          fetch("https://opendata.rdw.nl/resource/m9d7-ebf2.json?kenteken=" + encodeURIComponent(raw)),
          fetch("https://opendata.rdw.nl/resource/vezc-m2t6.json?kenteken=" + encodeURIComponent(raw)).catch(() => null),
        ]);
        const data = await res.json();
        let carr = null;
        try { const c = resCarr ? await resCarr.json() : null; carr = Array.isArray(c) && c.length ? c[0] : null; } catch (e) {}
        if (Array.isArray(data) && data.length) {
          const v = data[0];
          const jaar = v.datum_eerste_toelating ? parseInt(String(v.datum_eerste_toelating).slice(0, 4), 10) : null;
          state.rdw = { merk: v.merk || "", model: v.handelsbenaming || "", jaar: jaar };
          state.modelToeslag = zoekMatch(MODEL_TOESLAGEN, state.rdw.merk, state.rdw.model, jaar);
          let extra = state.modelToeslag ? " \u00b7 modeltoeslag " + state.modelToeslag.label + " van toepassing" : "";
          const typeMatch = zoekMatch(MODEL_TYPES, state.rdw.merk, state.rdw.model, jaar);
          const autoBody = (typeMatch && PRIJZEN[typeMatch.body]) ? typeMatch.body : bodyVanRdw(v, carr);
          if (autoBody && PRIJZEN[autoBody] && !state.handmatig) {
            kiesType(autoBody);
            extra += autoBody === "suv5"
              ? " \u00b7 herkend als Station/SUV \u2014 rijd je een hatchback? Pas het type hieronder aan"
              : " \u00b7 type automatisch geselecteerd \u2014 klopt het niet? Pas het hieronder aan";
          }
          status.innerHTML = "\u2713 Gevonden: <strong>" + esc(state.rdw.merk + " " + state.rdw.model) + (jaar ? " (" + jaar + ")" : "") + "</strong>" + extra;
        } else {
          status.textContent = "Kenteken niet gevonden \u2014 je kunt gewoon verder.";
        }
      } catch (err) {
        status.textContent = "Kentekencheck is nu niet beschikbaar \u2014 kies hieronder zelf je type.";
      }
      update();
    }
    $("kenteken").addEventListener("input", () => { trackStart(); state.handmatig = false; clearTimeout(rdwTimer); rdwTimer = setTimeout(kentekenCheck, 600); });
    $("kenteken").addEventListener("blur", () => { clearTimeout(rdwTimer); kentekenCheck(); });   // fix 8: geen dubbele lookup

    $("catGrid").innerHTML = CATS.map(cardHTML).join("");
    bindCards($("catGrid"), (id) => {
      state.cat = id; selectOne($("catGrid"), id);
      trackStart();
      const c = CATS.find((x) => x.id === id);
      track("configurator_category_select", { category: id, category_label: c ? c.name : id, step_number: 1 });
      update();
    });

    $("bodyGrid").innerHTML = BODIES.map(cardHTML).join("");
    function kiesType(id) {
      state.body = id;
      trackOptie("voertuigtype", id);
      state.windows = new Set(["achterportieren"]);
      selectOne($("bodyGrid"), id);
      delete $("carSvg").dataset.view;
      delete $("carSvg2").dataset.view;
      ensureCar(() => update());
      update();
    }
    bindCards($("bodyGrid"), (id) => { state.handmatig = true; kiesType(id); });

    $("pkgGrid").innerHTML = PKGS.map(cardHTML).join("");
    bindCards($("pkgGrid"), (id) => { state.pkg = id; trackOptie("foliepakket", id); selectOne($("pkgGrid"), id); update(); });
    selectOne($("pkgGrid"), state.pkg);

    function renderWindows() {
      const P = prijzen();
      const pakket = state.pkg || "XR";
      $("pkgNaam").textContent = "(" + (PKGS.find((p) => p.id === pakket) || PKGS[0]).name + ")";
      // Voorzijde: twee fysieke keuzes
      $("vrGrid").innerHTML = [
        cardHTML({
          id: "ceramisch", name: "Voorruit",
          tag: "Warmtewerend \u00b7 heldere doorkijk",
          price: euro(P.voorruit),
        }),
        cardHTML({
          id: "chameleon", name: "Chameleon-folie",
          price: "+ " + euro(P.chameleon),
          items: CHAMELEON_ITEMS,
        }),
      ].join("");
      bindCards($("vrGrid"), (id) => {
        state.voorzijde = state.voorzijde === id ? null : id;
        if (state.voorzijde) trackOptie("voorruit_folie", state.voorzijde);
        setView("front");
        $("vrGrid").querySelectorAll(".pp-card").forEach((c) => c.classList.toggle("pp-selected", c.dataset.id === state.voorzijde));
        update();
      });
      $("vrGrid").querySelectorAll(".pp-card").forEach((c) => c.classList.toggle("pp-selected", c.dataset.id === state.voorzijde));
      // Zijruiten & achterruit
      const list = bodyWindows(state.body);
      state.windows.forEach((w) => { if (!list.includes(w)) state.windows.delete(w); });
      $("winGrid").innerHTML = list.map((w) => cardHTML({ id: w, name: winNaam(state.body, w), price: euro(P[pakket][w]) })).join("");
      bindCards($("winGrid"), (id) => {
        state.windows.has(id) ? state.windows.delete(id) : state.windows.add(id);
        if (state.windows.has(id)) trackOptie("ruiten", id);
        setView(id === "achterruit" ? "rear" : "side");
        $("winGrid").querySelectorAll(".pp-card").forEach((c) => c.classList.toggle("pp-selected", state.windows.has(c.dataset.id)));
        update();
      });
      $("winGrid").querySelectorAll(".pp-card").forEach((c) => c.classList.toggle("pp-selected", state.windows.has(c.dataset.id)));
    }

    $("removeFoil").addEventListener("change", (e) => { state.removeFoil = e.target.checked; if (e.target.checked) trackOptie("folie_verwijderen", "aan"); update(); });
    $("zonneband").addEventListener("change", (e) => { state.zonneband = e.target.checked; if (e.target.checked) trackOptie("zonneband", "aan"); setView("front"); update(); });
    // Formulier gestart: eerste veld aangeraakt (het widget-formulier is geen Webflow-form,
    // dus dit overlapt niet met het site-brede form_start-script)
    $("quoteForm").addEventListener("focusin", (e) => {
      if (!gemeten.form && e.target.matches("input, textarea, select")) {
        gemeten.form = true;
        track("configurator_form_start", { request_type: REQUEST_TYPE() });
      }
    });

    state.view = "side";
    const carName = () => CAR_VOOR_TYPE[state.body] || STANDAARD_AUTO;
    const carViews = () => CAR_CACHE[carName()] || null;
    function ensureCar(cb) {
      const n = carName();
      if (CAR_CACHE[n]) { if (cb) cb(); return; }
      laadAuto(n).then(() => { if (cb) cb(); }).catch(() => {});
    }
    function drawView(svg, view) {
      const C = carViews();
      if (!C) {
        svg.innerHTML = "";
        delete svg.dataset.view;
        ensureCar(() => { drawView(svg, view); paintSvg(svg); });
        return;
      }
      const V = C[view];
      svg.setAttribute("viewBox", V.vb);
      // verloop-ID's uniek maken per preview, anders breekt de kleur zodra
      // dezelfde tekening in twee previews staat (verborgen paneel wint de ID)
      const uid = (svg.dataset.pp || svg.getAttribute("data-pp") || "pp") + "-" + view + "-" + Math.random().toString(36).slice(2, 7);
      const artU = V.art
        .replace(/id="([^"]+)"/g, 'id="$1-' + uid + '"')
        .replace(/url\((['"]?)#([^)'"]+)\1\)/g, "url(#$2-" + uid + ")")
        .replace(/href="#([^"]+)"/g, 'href="#$1-' + uid + '"');
      svg.innerHTML = artU;
      svg.dataset.view = view;
    }
    function mengTint(donker, a) {
      // donkere tint gemengd met de glaskleur (#e9eef2) — zo kleurt de vectorvorm zelf
      const d = [1, 3, 5].map((i) => parseInt(donker.slice(i, i + 2), 16));
      const g = [233, 238, 242];
      return "#" + d.map((v, i) => Math.round(a * v + (1 - a) * g[i]).toString(16).padStart(2, "0")).join("");
    }
    function paintSvg(svg) {
      const tint = state.pkg ? PKGS.find((p) => p.id === state.pkg).tint : 0.65;
      svg.querySelectorAll(".pp-win").forEach((w) => {
        let key = w.dataset.w;
        if (key === "kwart") key = state.body === "bus" ? "zijramen" : "achterportieren";
        if (key === "busachter") key = state.windows.has("achterportieren") ? "achterportieren" : "achterruit";
        const isVR = key === "voorruit";
        let on = isVR ? !!state.voorzijde : state.windows.has(key);
        // het zichtbare randje van de achterruit in het zijaanzicht kleurt ook mee met achterportieren/achterklep
        if (key === "achterruit" && svg.dataset.view === "side" && !on) on = state.windows.has("achterportieren");
        w.style.fill = on
          ? (isVR && state.voorzijde === "chameleon" ? mengTint("#3B4E9E", 0.8) : mengTint("#0a0d12", isVR ? 0.7 : tint))
          : "#e9eef2";
      });
      svg.querySelectorAll(".pp-zb").forEach((zb) => zb.classList.toggle("pp-on", state.zonneband));
    }
    function paintCar() {
      const c1 = $("carSvg"), c2 = $("carSvg2");
      if (!c1.dataset.view) drawView(c1, state.view);
      if (!c2.dataset.view) drawView(c2, "side");
      paintSvg(c1); paintSvg(c2);
    }
    const VIEW_ORDER = { front: 0, side: 1, rear: 2 };
    function setView(view) {
      if (!carViews()) { state.view = view; ensureCar(() => { drawView($("carSvg"), view); paintSvg($("carSvg")); }); return; }
      if (!carViews()[view]) return;
      state.view = view;
      const svg = $("carSvg");
      const from = svg.dataset.view;
      if (from === view) { paintSvg(svg); return; }
      if (svg.dataset.busy) { drawView(svg, view); paintSvg(svg); return; }
      svg.dataset.busy = "1";
      const naarRechts = VIEW_ORDER[view] > VIEW_ORDER[from];   // side->rear draait de auto naar links weg
      svg.classList.add(naarRechts ? "pp-out-l" : "pp-out-r");
      setTimeout(() => {
        drawView(svg, view);
        paintSvg(svg);
        // binnenkomen vanaf de andere kant, zonder overgang klaarzetten
        svg.classList.add("pp-notrans");
        svg.classList.remove("pp-out-l", "pp-out-r");
        svg.classList.add(naarRechts ? "pp-out-r" : "pp-out-l");
        void svg.getBoundingClientRect();
        svg.classList.remove("pp-notrans");
        svg.classList.remove("pp-out-l", "pp-out-r");
        setTimeout(() => { delete svg.dataset.busy; }, 430);
      }, 430);
    }

    function isQuoteFlow() { return state.cat && state.cat !== "auto"; }
    function calc() {
      if (isQuoteFlow()) return { rows: [], total: 0 };
      const P = prijzen();
      const pkgP = P[state.pkg || "XR"];
      const rows = [];
      let total = 0;
      if (state.voorzijde) {
        rows.push(["Voorruit \u2014 warmtewerende folie", P.voorruit]); total += P.voorruit;
        if (state.voorzijde === "chameleon") { rows.push(["Chameleon-folie meerprijs", P.chameleon]); total += P.chameleon; }
      }
      if (state.zonneband) { rows.push(["Zonneband voorruit", ZONNEBAND_PRIJS]); total += ZONNEBAND_PRIJS; }
      bodyWindows(state.body).forEach((w) => {
        if (!state.windows.has(w)) return;
        rows.push([winNaam(state.body, w), pkgP[w]]); total += pkgP[w];
        if (state.modelToeslag && state.modelToeslag.toeslag[w]) {
          rows.push(["Modeltoeslag " + state.modelToeslag.label, state.modelToeslag.toeslag[w]]);
          total += state.modelToeslag.toeslag[w];
        }
      });
      if (state.removeFoil) { rows.push(["Bestaande folie verwijderen", "op locatie"]); }
      return { rows, total };
    }

    const TOTAL_STEPS = 8;
    const stappen = () => (!state.cat || state.cat === "auto") ? [1, 2, 3, 4, 5]
      : state.cat === "pand" ? [1, 6, 7, 5] : state.cat === "reclame" ? [1, 8, 5] : [1, 5];
    function stepValid() {
      switch (state.step) {
        case 1: return !!state.cat;
        case 2: return !!state.body;
        case 3: return !!state.pkg;
        case 4: return state.windows.size > 0 || !!state.voorzijde;
        case 5: return true;
        case 6: return !!(state.pand.type && state.pand.folie);
        case 7: return raamRegels().length > 0;
        case 8: return !!(state.reclame.voertuig && state.reclame.pakket);
      }
    }
    function goto(step) {
      state.step = step;
      if (!gemeten.views[step]) {
        gemeten.views[step] = true;
        track("configurator_step_view", { step_number: stapNr(step), step_name: STAPNAMEN[step] });
      }
      for (let i = 1; i <= TOTAL_STEPS; i++) $("p" + i).classList.toggle("pp-visible", i === step);
      if (step === 4) { renderWindows(); state.view = "side"; drawView($("carSvg"), "side"); }
      if (step === 6) renderPand();
      if (step === 7) renderFloors();
      if (step === 8) renderReclame();
      if (step === 5) { renderSummary(); trackPrijs(); }
      paintCar();
      update();
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function next() {
      if (state.step === 5) { submit(); return; }
      const seq = stappen();
      const i = seq.indexOf(state.step);
      if (i >= 0 && i < seq.length - 1) {
        if (!gemeten.done[state.step]) {
          gemeten.done[state.step] = true;
          track("configurator_step_complete", { step_number: stapNr(state.step), step_name: STAPNAMEN[state.step] });
        }
        goto(seq[i + 1]);
      }
    }
    function prev() {
      const seq = stappen();
      const i = seq.indexOf(state.step);
      if (i > 0) {
        track("configurator_back", { from_step: stapNr(state.step), to_step: stapNr(seq[i - 1]) });
        goto(seq[i - 1]);
      }
    }
    $("btnNext").addEventListener("click", next);
    $("btnPrev").addEventListener("click", prev);

    const PAND_TYPES = [
      { id: "woning", name: "Woning", tag: "Priv\u00e9woning of appartement",
        icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22 24 8l16 14"/><path d="M12 20v20h24V20"/><path d="M20 40V28h8v12"/></svg>' },
      { id: "bedrijf", name: "Bedrijfspand", tag: "Kantoor, winkel of bedrijfsruimte",
        icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 40V10h20v30"/><path d="M30 18h8v22"/><path d="M6 40h36"/><path d="M15 16h4M21 16h4M15 22h4M21 22h4M15 28h4M21 28h4M34 24h0M34 30h0"/></svg>' },
    ];
    const FOLIES = [
      { id: "zonwerend",  name: "Zonwerende folie",  tag: "Weert warmte \u00b7 behoudt uitzicht" },
      { id: "privacy",    name: "Privacy folie",     tag: "Beperkt inkijk \u00b7 licht blijft binnenkomen" },
      { id: "decoratief", name: "Decoratieve folie", tag: "Matglas, patronen of kleur" },
      { id: "veiligheid", name: "Veiligheidsfolie",  tag: "Splintervrij \u00b7 inbraakvertragend" },
    ];
    function renderPand() {
      if (!$("pandGrid").dataset.drawn) {
        $("pandGrid").innerHTML = PAND_TYPES.map(cardHTML).join("");
        bindCards($("pandGrid"), (id) => { state.pand.type = id; trackOptie("pand_type", id); selectOne($("pandGrid"), id); update(); });
        $("folieGrid").innerHTML = FOLIES.map(cardHTML).join("");
        bindCards($("folieGrid"), (id) => { state.pand.folie = id; trackOptie("folie_soort", id); selectOne($("folieGrid"), id); update(); });
        $("pandGrid").dataset.drawn = "1";
      }
      selectOne($("pandGrid"), state.pand.type);
      selectOne($("folieGrid"), state.pand.folie);
    }

    /* -------- bedrijfsreclame (indicatieflow) -------- */
    const RECLAME_VOERTUIGEN = [
      { id: "auto",    name: "Personenauto", tag: "Auto of stationwagen", noInstall: true,
        icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 30l3.2-8.2A4 4 0 0 1 16.9 19h14.2a4 4 0 0 1 3.7 2.8L38 30"/><path d="M7 30h34a2 2 0 0 1 2 2v4h-6M7 30a2 2 0 0 0-2 2v4h6"/><circle cx="15" cy="37" r="3.5"/><circle cx="33" cy="37" r="3.5"/><path d="M18.5 37h11"/></svg>' },
      { id: "werkbus", name: "Werkbus", tag: "Bestelbus of bedrijfswagen", noInstall: true,
        icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15h25l13 10v9H5z"/><path d="M30 15v9h13"/><circle cx="14" cy="37" r="3.5"/><circle cx="35" cy="37" r="3.5"/><path d="M17.5 37h14"/></svg>' },
      { id: "vracht",  name: "Vrachtwagen", tag: "Vrachtwagen, bakwagen of trailer", noInstall: true,
        icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h24v22H4z"/><path d="M28 19h8.5l7.5 8v7h-16"/><circle cx="12" cy="37" r="3.5"/><circle cx="36" cy="37" r="3.5"/><path d="M15.5 37H28"/></svg>' },
    ];
    const RECLAME_PAKKETTEN = [
      { id: "belettering", name: "Standaard belettering", tag: "Logo en tekst op deuren en/of achterzijde" },
      { id: "half",        name: "Halve wrap",            tag: "Achterzijde en delen van de zijkanten" },
      { id: "vol",         name: "Volledige wrap",        tag: "Het hele voertuig in eigen ontwerp" },
    ];
    const reclameInfo = () => {
      const v = RECLAME_VOERTUIGEN.find((x) => x.id === state.reclame.voertuig);
      const pk = RECLAME_PAKKETTEN.find((x) => x.id === state.reclame.pakket);
      const pr = RECLAME_PRIJZEN[state.reclame.voertuig];
      return { v, pk, prijs: pr && pk ? pr[pk.id] : null };
    };
    function renderReclame() {
      if (!$("recVoertuigGrid").dataset.drawn) {
        $("recVoertuigGrid").innerHTML = RECLAME_VOERTUIGEN.map(cardHTML).join("");
        bindCards($("recVoertuigGrid"), (id) => {
          state.reclame.voertuig = id;
          trackOptie("reclame_voertuig", id);
          selectOne($("recVoertuigGrid"), id);
          renderReclamePakketten();
          update();
        });
        $("recVoertuigGrid").dataset.drawn = "1";
      }
      selectOne($("recVoertuigGrid"), state.reclame.voertuig);
      renderReclamePakketten();
    }
    function renderReclamePakketten() {
      const pr = RECLAME_PRIJZEN[state.reclame.voertuig];
      $("recPakketGrid").innerHTML = RECLAME_PAKKETTEN.map((o) => cardHTML(pr
        ? { ...o, price: "indicatie vanaf " + euro(pr[o.id]) }
        : o)).join("");
      bindCards($("recPakketGrid"), (id) => {
        state.reclame.pakket = id;
        trackOptie("reclame_pakket", id);
        selectOne($("recPakketGrid"), id);
        recIndicatieUpdate();
        update();
      });
      selectOne($("recPakketGrid"), state.reclame.pakket);
      recIndicatieUpdate();
    }
    function recIndicatieUpdate() {
      const { prijs } = reclameInfo();
      $("recIndicatie").innerHTML = prijs != null
        ? "Indicatie: <strong>vanaf " + euro(prijs) + "</strong> \u2014 de definitieve prijs hangt af van het ontwerp, het aantal kleuren en het voertuig. Na je aanvraag ontvang je een offerte op maat."
        : "";
      if (prijs != null) trackPrijs();
    }
    const getal = (v) => {
      const n = parseFloat(String(v).replace(",", "."));
      return isFinite(n) && n > 0 ? n : 0;
    };
    const m2str = (n) => n.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const cmstr = (n) => n.toLocaleString("nl-NL", { maximumFractionDigits: 1 });
    const raamM2 = (b, h) => {
      const stap = CONFIG.m2AfrondenOp || 0.01;
      return Math.ceil((b * h) / 10000 / stap - 1e-9) * stap;   // cm \u00d7 cm \u2192 m\u00b2, naar boven
    };
    function raamRegels() {
      const uit = [];
      state.pand.floors.forEach((fl) => {
        fl.ramen.forEach((r, i) => {
          const b = getal(r.b), h = getal(r.h);
          if (b && h) uit.push({
            label: fl.naam + " \u2014 Raam " + (i + 1) + (r.ref.trim() ? " (" + r.ref.trim() + ")" : ""),
            maat: cmstr(b) + " \u00d7 " + cmstr(h) + " cm = " + m2str(raamM2(b, h)) + " m\u00b2",
            m2: raamM2(b, h),
          });
        });
      });
      return uit;
    }
    const VERDIEPINGEN = ["Begane grond", "Eerste verdieping", "Tweede verdieping", "Derde verdieping", "Vierde verdieping", "Vijfde verdieping"];
    function hernoemVerdiepingen() {
      state.pand.floors.forEach((fl, i) => { fl.naam = VERDIEPINGEN[i] || (i + "e verdieping"); });   // index 6 = "6e verdieping": klopt, VERDIEPINGEN dekt t/m de 5e (index 5)
    }
    function m2Update() {
      const tot = raamRegels().reduce((a, r) => a + r.m2, 0);
      $("m2Totaal").textContent = m2str(tot) + " m\u00b2";
    }
    function renderFloors() {
      renderPand();
      const box = $("floors");
      box.innerHTML = state.pand.floors.map((fl, fi) => `
        <h4 class="pp-group-title">${fl.naam}${fi > 0 ? ` <button type="button" class="pp-x-floor" data-delfloor="${fi}" title="Verdieping verwijderen">\u00d7</button>` : ""}</h4>
        ${fl.ramen.map((r, ri) => `
          <div class="pp-raam" data-f="${fi}" data-r="${ri}">
            <span class="pp-raam-nr">Raam ${ri + 1}</span>
            <input class="pp-ref" placeholder="Referentie (bijv. raam naast de voordeur)" value="${r.ref.replace(/"/g, "&quot;")}">
            <input class="pp-dim" inputmode="decimal" placeholder="breedte (cm)" aria-label="breedte in centimeters" value="${r.b}">
            <span>\u00d7</span>
            <input class="pp-dim" inputmode="decimal" placeholder="hoogte (cm)" aria-label="hoogte in centimeters" value="${r.h}">
            <span class="pp-m2">= ${m2str(raamM2(getal(r.b), getal(r.h)))} m\u00b2</span>
            <button type="button" class="pp-dup" title="Raam dupliceren">\u29c9</button>
            <button type="button" class="pp-x" title="Raam verwijderen">\u00d7</button>
          </div>`).join("")}
        <button type="button" class="pp-btn pp-mini" data-f="${fi}" data-add="1">+ Raam toevoegen</button>
      `).join("");
      box.querySelectorAll(".pp-raam").forEach((row) => {
        const r = state.pand.floors[+row.dataset.f].ramen[+row.dataset.r];
        const [ref, b, h] = row.querySelectorAll("input");
        const m2 = row.querySelector(".pp-m2");
        ref.addEventListener("input", () => { r.ref = ref.value; });
        const dim = () => {
          r.b = b.value; r.h = h.value;
          m2.textContent = "= " + m2str(raamM2(getal(r.b), getal(r.h))) + " m\u00b2";
          m2Update(); update();
        };
        b.addEventListener("input", dim);
        h.addEventListener("input", dim);
        row.querySelector(".pp-x").addEventListener("click", () => {
          const fl = state.pand.floors[+row.dataset.f];
          fl.ramen.splice(+row.dataset.r, 1);
          if (!fl.ramen.length) fl.ramen.push({ ref: "", b: "", h: "" });
          renderFloors(); update();
        });
        row.querySelector(".pp-dup").addEventListener("click", () => {
          const fl = state.pand.floors[+row.dataset.f];
          const src = fl.ramen[+row.dataset.r];
          fl.ramen.splice(+row.dataset.r + 1, 0, { ref: src.ref, b: src.b, h: src.h });
          renderFloors(); update();
        });
      });
      box.querySelectorAll("[data-delfloor]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.pand.floors.splice(+btn.dataset.delfloor, 1);
          hernoemVerdiepingen();
          renderFloors(); update();
        });
      });
      box.querySelectorAll("[data-add]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.pand.floors[+btn.dataset.f].ramen.push({ ref: "", b: "", h: "" });
          renderFloors(); update();
        });
      });
      m2Update();
    }
    $("addFloor").addEventListener("click", () => {
      state.pand.floors.push({ naam: "", ramen: [{ ref: "", b: "", h: "" }] });
      hernoemVerdiepingen();
      renderFloors(); update();
    });

    function renderSummary() {
      $("locField").style.display = ""; // adresvelden bij alle categorie\u00ebn (reiskosten-indicatie)
      const kent = $("kenteken").value.trim().toUpperCase();
      if (isQuoteFlow()) {
        const cat = CATS.find((c) => c.id === state.cat);
        if (state.cat === "pand") {
          const type = PAND_TYPES.find((t) => t.id === state.pand.type);
          const folie = FOLIES.find((f) => f.id === state.pand.folie);
          const regels = raamRegels();
          const tot = regels.reduce((a, r) => a + r.m2, 0);
          $("summaryBox").innerHTML = `
            <h3>Jouw aanvraag</h3>
            <div class="pp-row"><span>Type pand</span><span>${type ? type.name : ""}</span></div>
            <div class="pp-row"><span>Soort folie</span><span>${folie ? folie.name : ""}</span></div>
            ${regels.map((r) => `<div class="pp-row"><span>${esc(r.label)}</span><span class="pp-r-price">${r.maat}</span></div>`).join("")}
            <div class="pp-row"><span>Totaal glasoppervlak</span><span class="pp-r-price">${m2str(tot)} m\u00b2</span></div>
            <div class="pp-row pp-total-row"><span>Prijs</span><span class="pp-r-price">Op aanvraag</span></div>
            <p class="pp-note">Hiervoor gelden maatwerkprijzen. Maak je aanvraag af en we stellen een offerte op.</p>`;
          return;
        }
        if (state.cat === "reclame") {
          const { v, pk, prijs } = reclameInfo();
          $("summaryBox").innerHTML = `
            <h3>Jouw aanvraag</h3>
            <div class="pp-row"><span>Type</span><span>Bedrijfsreclame</span></div>
            <div class="pp-row"><span>Voertuig</span><span>${v ? v.name : ""}</span></div>
            <div class="pp-row"><span>Pakket</span><span>${pk ? pk.name : ""}</span></div>
            <div class="pp-row pp-total-row"><span>Prijsindicatie</span><span class="pp-r-price">${prijs != null ? "vanaf " + euro(prijs) : "Op aanvraag"}</span></div>
            <p class="pp-note">Dit is een indicatie. De definitieve prijs hangt af van het ontwerp, het aantal kleuren en het voertuig. Maak je aanvraag af en we stellen een offerte op maat.</p>`;
          return;
        }
        $("summaryBox").innerHTML = `
          <h3>Jouw aanvraag</h3>
          <div class="pp-row"><span>Categorie</span><span>${cat.name}</span></div>
          <div class="pp-row"><span>Prijs</span><span class="pp-r-price">Op aanvraag</span></div>
          <p class="pp-note">Hiervoor gelden maatwerkprijzen. Maak je aanvraag af en we stellen een offerte op.</p>`;
        return;
      }
      const { rows, total } = calc();
      const body = BODIES.find((b) => b.id === state.body);
      const pkg = state.pkg && state.windows.size ? PKGS.find((p) => p.id === state.pkg).name : "";
      $("summaryBox").innerHTML = `
        <h3>Jouw gekozen opties</h3>
        <div class="pp-row"><span>Voertuig</span><span>${esc(state.rdw ? state.rdw.merk + " " + state.rdw.model + " \u00b7 " : "")}${body.name}${kent ? " \u00b7 " + esc(kent) : ""}</span></div>
        ${pkg ? `<div class="pp-row"><span>Foliepakket zijruiten/achterruit</span><span>${pkg}</span></div>` : ""}
        ${rows.map(([n, p]) => `<div class="pp-row"><span>${n}</span><span class="pp-r-price">${typeof p === "number" ? euro(p) : p}</span></div>`).join("")}
        <div class="pp-row pp-total-row"><span>Totaalbedrag</span><span class="pp-r-price">${euro(total)}</span></div>
        <p class="pp-note">Inclusief BTW en installatie \u00b7 Datum afspraak in overleg \u00b7 Tintpercentage kan op locatie bepaald worden</p>
        <p class="pp-note">${CONFIG.disclaimer}</p>`;
    }

    function bouwOverzicht() {
      const kent = $("kenteken").value.trim().toUpperCase();
      if (isQuoteFlow()) {
        const cat = CATS.find((c) => c.id === state.cat);
        if (state.cat === "pand") {
          const type = PAND_TYPES.find((t) => t.id === state.pand.type);
          const folie = FOLIES.find((f) => f.id === state.pand.folie);
          const regels = raamRegels();
          const tot = regels.reduce((a, r) => a + r.m2, 0);
          return "Type pand: " + (type ? type.name : "") + "\nSoort folie: " + (folie ? folie.name : "") + "\n" +
            regels.map((r) => r.label + ": " + r.maat).join("\n") +
            "\nTotaal glasoppervlak: " + m2str(tot) + " m\u00b2\nPrijs: op aanvraag (offerte volgt)";
        }
        if (state.cat === "reclame") {
          const { v, pk, prijs } = reclameInfo();
          return "Type: Bedrijfsreclame\nVoertuig: " + (v ? v.name : "") + "\nPakket: " + (pk ? pk.name : "") +
            "\nPrijsindicatie: " + (prijs != null ? "vanaf " + euro(prijs) : "op aanvraag") + " (offerte op maat volgt)";
        }
        return "Categorie: " + cat.name + "\nPrijs: op aanvraag (offerte volgt)";
      }
      const { rows, total } = calc();
      const body = BODIES.find((b) => b.id === state.body);
      const pkg = state.pkg && state.windows.size ? PKGS.find((p) => p.id === state.pkg).name : "";
      return "Voertuig: " + (state.rdw ? state.rdw.merk + " " + state.rdw.model + " \u00b7 " : "") + (body ? body.name : "") + (kent ? " \u00b7 " + kent : "") +
        (pkg ? "\nFoliepakket zijruiten/achterruit: " + pkg : "") + "\n" +
        rows.map(([n, p]) => n + ": " + (typeof p === "number" ? euro(p) : p)).join("\n") +
        "\nTotaalbedrag: " + euro(total) + " (inclusief BTW en installatie)";
    }

    function veiligHtml(h) {
      // speciale tekens als entities: overleeft elke mailclient en hercodering
      return h.replace(/\u20ac/g, "&euro;").replace(/\u00b7/g, "&middot;")
        .replace(/\u00d7/g, "&times;").replace(/\u00b2/g, "&sup2;")
        .replace(/\u2014/g, "&mdash;").replace(/\u00b1/g, "&plusmn;")
        .replace(/\u2192/g, "&rarr;");
    }
    function bouwOverzichtHtml() { return veiligHtml(bouwOverzichtHtmlRuw()); }
    function bouwOverzichtHtmlRuw() {
      const kent = $("kenteken").value.trim().toUpperCase();
      const rij = (n, p) => '<tr><td style="padding:8px 0;border-bottom:1px dashed #e3e7f1;color:#555;font-size:14px">' + n + '</td><td style="padding:8px 0;border-bottom:1px dashed #e3e7f1;text-align:right;font-weight:600;font-size:14px;white-space:nowrap">' + p + "</td></tr>";
      if (isQuoteFlow()) {
        const cat = CATS.find((c) => c.id === state.cat);
        if (state.cat === "pand") {
          const type = PAND_TYPES.find((t) => t.id === state.pand.type);
          const folie = FOLIES.find((f) => f.id === state.pand.folie);
          const regels = raamRegels();
          const tot = regels.reduce((a, r) => a + r.m2, 0);
          let h = '<table width="100%" cellpadding="0" cellspacing="0">';
          h += rij("Type pand", type ? type.name : "");
          h += rij("Soort folie", folie ? folie.name : "");
          regels.forEach((r) => { h += rij(esc(r.label), r.maat); });
          h += rij("Totaal glasoppervlak", m2str(tot) + " m\u00b2");
          h += rij("Prijs", "Op aanvraag");
          return h + "</table>";
        }
        if (state.cat === "reclame") {
          const { v, pk, prijs } = reclameInfo();
          let h = '<table width="100%" cellpadding="0" cellspacing="0">';
          h += rij("Type", "Bedrijfsreclame");
          h += rij("Voertuig", v ? v.name : "");
          h += rij("Pakket", pk ? pk.name : "");
          h += rij("Prijsindicatie", prijs != null ? "vanaf " + euro(prijs) : "Op aanvraag");
          return h + "</table>";
        }
        return '<table width="100%" cellpadding="0" cellspacing="0">' + rij("Categorie", cat.name) + rij("Prijs", "Op aanvraag") + "</table>";
      }
      const { rows, total } = calc();
      const body = BODIES.find((b) => b.id === state.body);
      const pkg = state.pkg && state.windows.size ? PKGS.find((p) => p.id === state.pkg).name : "";
      let h = '<table width="100%" cellpadding="0" cellspacing="0">';
      h += rij("Voertuig", esc(state.rdw ? state.rdw.merk + " " + state.rdw.model + " \u00b7 " : "") + (body ? body.name : "") + (kent ? " \u00b7 " + esc(kent) : ""));
      if (pkg) h += rij("Foliepakket zijruiten/achterruit", pkg);
      rows.forEach(([n, p]) => { h += rij(n, typeof p === "number" ? euro(p) : p); });
      h += '<tr><td style="padding:14px 0 0;font-weight:700;font-size:16px">Totaalbedrag</td><td style="padding:14px 0 0;text-align:right"><span style="background:#ffb700;border-radius:999px;padding:4px 16px;font-weight:700;font-size:16px;white-space:nowrap">' + euro(total) + "</span></td></tr></table>";
      return h;
    }

    const mailOnderwerp = () => (state.cat === "reclame" ? "Nieuwe aanvraag bedrijfsreclame" : "Nieuwe aanvraag ramen blinderen") + " \u2014 " + $("fn").value.trim() + " " + $("ln").value.trim();
    const datumTekst = () => {
      const v = $("wanneer").value;
      if (!v) return "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return v; // keuzelijst-optie zoals "Geen van deze data \u2014 in overleg"
      return new Date(v + "T12:00:00").toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    };
    const metTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms || 5000))]);
    const adresVeld = (id) => { const el = $(id); return el ? el.value.trim() : ""; };
    const volledigAdres = () => {
      const regel1 = [adresVeld("locStraat"), adresVeld("locNr")].filter(Boolean).join(" ");
      const regel2 = [adresVeld("locPc"), adresVeld("locPlaats")].filter(Boolean).join(" ");
      return [regel1, regel2].filter(Boolean).join(", ");
    };
    async function berekenReiskosten() {
      const adres = volledigAdres();
      const R = CONFIG.reiskosten;
      if (!adres || !R) return "";
      const fallback = "Niet automatisch berekend - handmatig bepalen (adres: " + adres + ")";
      try {
        // Privacy: alleen postcode en plaats naar OpenStreetMap, nooit straat of huisnummer
        const qs = new URLSearchParams({ format: "json", limit: "1", countrycodes: "nl" });
        if (adresVeld("locPc")) qs.set("postalcode", adresVeld("locPc"));
        if (adresVeld("locPlaats")) qs.set("city", adresVeld("locPlaats"));
        const geoRes = await metTimeout(fetch("https://nominatim.openstreetmap.org/search?" + qs.toString()));
        let geo = await geoRes.json();
        if (!geo.length) {
          const geoRes2 = await metTimeout(fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=nl&q=" + encodeURIComponent([adresVeld("locPc"), adresVeld("locPlaats")].filter(Boolean).join(" "))));
          geo = await geoRes2.json();
        }
        if (!geo.length) return fallback;
        const routeRes = await metTimeout(fetch("https://router.project-osrm.org/route/v1/driving/" + R.lng + "," + R.lat + ";" + geo[0].lon + "," + geo[0].lat + "?overview=false"));
        const j = await routeRes.json();
        const route = j.routes && j.routes[0];
        if (!route) return fallback;
        const km = (route.distance / 1000) * 2;                       // heen + terug
        const uren = (route.duration / 3600) * 2;
        const bedrag = Math.ceil(km * R.kmPrijs + uren * R.uurtarief); // naar boven afgerond
        return Math.ceil(km) + " km (heen+terug), ca. " + (Math.ceil(uren * 10) / 10).toLocaleString("nl-NL") + " uur reistijd = " + bedrag + " euro excl. btw";
      } catch (e) { return fallback; }
    }
    async function submit() {
      if (!$("fn").value.trim() || !$("em").value.trim() || !$("tel").value.trim()) {
        alert("Vul de verplichte velden in (voornaam, e-mailadres en telefoonnummer).");
        return;
      }
      if ($("locField").style.display !== "none" && (!adresVeld("locStraat") || !adresVeld("locNr") || !adresVeld("locPc") || !adresVeld("locPlaats"))) {
        alert("Vul het volledige adres in (straat, huisnummer, postcode en dorp/stad).");
        return;
      }
      if ($("wanneer").value && $("wanneer").min && $("wanneer").value < $("wanneer").min) {
        alert("De gekozen voorkeursdatum ligt v\u00f3\u00f3r de eerst mogelijke datum (" + datumTekst() + " is niet beschikbaar). Kies een latere datum.");
        return;
      }
      // Verzenden: webhook (Make) voorop, anders FormSubmit; mislukt het netwerk, dan
      // krijgt de klant een melding in plaats van een vals "verstuurd"-scherm.
      async function verstuur(url, velden) {
        const fd = new FormData();
        Object.keys(velden).forEach((k) => fd.append(k, velden[k]));
        // no-cors: het antwoord is niet leesbaar, maar een netwerkfout of timeout w\u00e9l vangbaar
        await metTimeout(fetch(url, { method: "POST", body: fd, mode: "no-cors", keepalive: true }), 8000);
      }
      if (CONFIG.webhookUrl || CONFIG.formEndpoint) {
        const btn = $("btnNext");
        btn.disabled = true;
        btn.textContent = "Versturen\u2026";
        const overzicht = bouwOverzicht();
        const reiskosten = await berekenReiskosten();
        try {
          if (CONFIG.webhookUrl) {
            await verstuur(CONFIG.webhookUrl, {
              voornaam: esc($("fn").value.trim()),
              achternaam: esc($("ln").value.trim()),
              email: $("em").value.trim(),
              telefoon: esc($("tel").value.trim()),
              voorkeursdatum: esc(datumTekst()),
              herkomst: $("herkomst").value,
              locatie: esc(volledigAdres()),
              straat: esc(adresVeld("locStraat")),
              huisnummer: esc(adresVeld("locNr")),
              postcode: esc(adresVeld("locPc")),
              plaats: esc(adresVeld("locPlaats")),
              kenteken: esc($("kenteken").value.trim().toUpperCase()),
              bericht: esc($("msg").value.trim()),
              overzicht: overzicht,
              overzichtHtml: bouwOverzichtHtml(),
              reiskosten: esc(reiskosten),
              onderwerp: mailOnderwerp(),
            });
          } else {
            await verstuur(CONFIG.formEndpoint, {
              Voornaam: $("fn").value.trim(),
              Achternaam: $("ln").value.trim(),
              "E-mailadres": $("em").value.trim(),
              Telefoonnummer: $("tel").value.trim(),
              Voorkeursdatum: datumTekst(),
              Herkomst: $("herkomst").value,
              Adres: volledigAdres(),
              Kenteken: $("kenteken").value.trim().toUpperCase(),
              Bericht: $("msg").value.trim(),
              Overzicht: overzicht,
              Reiskosten: reiskosten,
              _subject: mailOnderwerp(),
              _replyto: $("em").value.trim(),
              _template: "table",
              _captcha: "false",
              _autoresponse: "Bedankt voor je aanvraag bij Pieter Plakt!\n\nDit is jouw overzicht:\n\n" + overzicht +
                "\n\nWij sturen binnen 2 werkdagen een mailtje met de eerst beschikbare mogelijkheid. Kun je daar niet op wachten? Neem dan telefonisch contact met ons op via " + CONFIG.telefoon + ".\n\n" + CONFIG.disclaimer,
            });
          }
        } catch (e) {
          alert("Het versturen is helaas niet gelukt. Probeer het opnieuw of neem telefonisch contact op via " + CONFIG.telefoon + ".");
          btn.disabled = false;
          btn.textContent = "Aanvraag versturen";
          return;
        }
      }
      // --- GA4: lead telt pas na bevestigd succesvol versturen (geen persoonsgegevens) ---
      track("generate_lead", {
        request_type: REQUEST_TYPE(),
        pricing_type: PRICING_TYPE(),
        currency: "EUR",
      });

      $("quoteForm").classList.add("pp-hidden");
      $("summaryBox").classList.add("pp-hidden");
      $("doneBox").classList.remove("pp-hidden");
      $("p5Label").textContent = "Klaar \u2713";
      root.querySelector(".pp-bar").classList.add("pp-hidden");
      $("stepBar").querySelectorAll(".pp-s").forEach((d) => { d.className = "pp-s pp-done"; });
      // de pagina krimpt doordat formulier, samenvatting en balk verdwijnen:
      // terugscrollen zodat de bevestiging in beeld komt
      requestAnimationFrame(() => {
        root.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    function update() {
      const bar = $("stepBar");
      bar.innerHTML = "";
      const seq = stappen();
      const pos = Math.max(0, seq.indexOf(state.step));
      for (let i = 0; i < seq.length; i++) {
        const d = document.createElement("div");
        d.className = "pp-s" + (i < pos ? " pp-done" : i === pos ? " pp-active" : "");
        bar.appendChild(d);
      }
      const { total } = calc();
      const recPrijs = state.cat === "reclame" ? reclameInfo().prijs : null;
      $("totalAmt").textContent = state.cat === "reclame" ? (recPrijs != null ? "vanaf " + euro(recPrijs) : "Op aanvraag") :
        isQuoteFlow() ? "Op aanvraag" :
        (state.body ? euro(total) : "vanaf " + euro(CONFIG.vanafPrijs));
      $("btwLine").textContent = state.cat === "reclame" ? "Prijsindicatie \u00b7 offerte op maat binnen 3 werkdagen" :
        isQuoteFlow() ? "Maatwerk \u00b7 offerte binnen 3 werkdagen" : "Inclusief BTW \u00b7 inclusief installatie \u00b7 prijzen onder voorbehoud";
      $("btnPrev").disabled = state.step === 1;
      $("btnNext").disabled = !stepValid();
      $("btnNext").textContent = state.step === 5 ? "Aanvraag versturen" :
        (state.step === 1 && isQuoteFlow() && state.cat !== "pand" && state.cat !== "reclame") ? "Offerte aanvragen" : "Volgende stap";
      paintCar();
    }

    /* -------- voorkeursdatum: beschikbare dagen uit Google Agenda via Make -------- */
    (function initDatum() {
      const A = CONFIG.agenda || {};
      const isIso = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v));
      const fmtLang = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      const zetMin = (iso) => {
        const veld = $("wanneer");
        veld.min = iso;
        if (veld.value && veld.value < iso) veld.value = "";
        $("wanneerHint").textContent = "Eerst mogelijke datum: " +
          new Date(iso + "T12:00:00").toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" });
      };
      const maakKeuzelijst = (datums) => {
        const oud = $("wanneer");
        const sel = document.createElement("select");
        sel.setAttribute("data-pp", "wanneer");
        sel.innerHTML = '<option value="">Maak een keuze (optioneel)</option>' +
          datums.map((iso) => '<option value="' + iso + '">' + fmtLang(iso) + "</option>").join("") +
          '<option value="Geen van deze data \u2014 in overleg">Geen van deze data \u2014 in overleg</option>';
        if (oud.value && datums.indexOf(oud.value) >= 0) sel.value = oud.value;
        oud.replaceWith(sel);
        $("wanneerHint").textContent = "Alleen dagen waarop we plek hebben.";
      };
      const plusDagen = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };   // lokale datum (JJJJ-MM-DD), geen UTC-verschuiving 's nachts
      const vandaag = plusDagen(0);
      zetMin(plusDagen(A.minDagenVooruit || 0));
      if (A.beschikbaarheidUrl) {
        metTimeout(fetch(A.beschikbaarheidUrl), 5000)
          .then((r) => r.json())
          .then((j) => {
            if (j && Array.isArray(j.datums)) {
              const datums = Array.from(new Set(j.datums.filter(isIso).filter((d) => d >= vandaag))).sort();
              if (datums.length) { maakKeuzelijst(datums); return; }
            }
            const iso = j && isIso(j.eersteDatum) ? j.eersteDatum : null;
            if (iso && iso > $("wanneer").min) zetMin(iso);
          })
          .catch(() => {}); // stilzwijgend terugvallen op het gewone datumveld met minDagenVooruit
      }
    })();

    // Start (zonder scroll bij eerste render)
    state.step = 1;
    for (let i = 1; i <= TOTAL_STEPS; i++) $("p" + i).classList.toggle("pp-visible", i === 1);
    paintCar();
    update();
  }

  /* ================================================================
     BOOT — injecteer font + styling en start op #pp-configurator
     ================================================================ */
  function boot() {
    if (!document.getElementById("pp-configurator-font")) {
      const link = document.createElement("link");
      link.id = "pp-configurator-font";
      link.rel = "stylesheet";
      link.href = FONT_URL;
      document.head.appendChild(link);
    }
    if (!document.getElementById("pp-configurator-css")) {
      const style = document.createElement("style");
      style.id = "pp-configurator-css";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    document.querySelectorAll("#pp-configurator, [data-pp-configurator]").forEach((el) => {
      if (!el.dataset.ppInit) { el.dataset.ppInit = "1"; init(el); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
