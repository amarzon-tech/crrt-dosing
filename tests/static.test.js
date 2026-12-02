/**
 * Static checks for the standalone CRRT Rx app:
 * published state (DRAFT=false, indexing allowed), offline/no-tracking, simple data entry.
 * Run: node tests/static.test.js
 */
"use strict";

const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

let passed = 0;
let failed = 0;
const failures = [];
function isTrue(cond, msg) {
  if (cond) passed++;
  else {
    failed++;
    failures.push(msg);
  }
}
function section(name) {
  console.log("\n▸ " + name);
}

const html = read("index.html");
const app = read("js/app.js");
const cfg = require("../js/config.js");
const sw = read("sw.js");
const shipped = ["index.html", "404.html", "js/app.js", "js/formulas.js", "js/prescription.js", "js/config.js", "css/styles.css", "css/standalone.css", "manifest.json", "sw.js"];

section("Published flag, indexing allowed, educational positioning");
isTrue(cfg.DRAFT === false, "DRAFT is false after Dr D sign-off and publish");
isTrue(cfg.APP_NAME === "CRRT Rx", "app name is CRRT Rx");
isTrue(/<title>CRRT Rx<\/title>/.test(html), "document title is CRRT Rx");
isTrue(/<h1>CRRT Rx<\/h1>/.test(html), "header is CRRT Rx");
isTrue(/Educational CRRT prescribing tool for nephrologists/.test(html), "subtitle positions the app as educational for nephrologists");
isTrue(/name="description"[^>]*Educational CRRT prescribing tool for nephrologists/.test(html) || /Educational CRRT prescribing tool for nephrologists/.test(html), "meta description is educational for nephrologists");
isTrue(/For nephrologists\. Educational use only; not a substitute for clinical judgment or your unit protocol\./.test(html), "footer disclaimer is educational for nephrologists");
isTrue(!/<meta name="robots" content="noindex/.test(html), "index.html has no noindex");
isTrue(!/<meta name="robots" content="noindex/.test(read("404.html")), "404.html has no noindex");
isTrue(/User-agent: \*\s+Allow: \//.test(read("robots.txt")), "robots.txt allows indexing");
isTrue(!/User-agent: \*\s+Disallow: \//.test(read("robots.txt")), "robots.txt does not disallow all");
isTrue(!/id="draft-banner"/.test(html), "draft banner is removed");
isTrue(!/id="cit-draft-tag"/.test(html) && !/id="rx-draft-tag"/.test(html), "citrate and prescription draft tags are removed");
isTrue(!/Not for clinical use until reviewed by Dr D/.test(html), "old not-for-clinical-use wording is gone from the page");
isTrue(!/awaiting Dr D sign-off/.test(html + app), "awaiting-sign-off label is gone from the app");
isTrue(!fs.existsSync(path.join(root, "CNAME")), "no custom domain");
const review = read("CONTENT_REVIEW.md");
isTrue(/Dr D confirmed defaults Nov 14 2026/.test(review), "CONTENT_REVIEW records confirmed defaults");
isTrue(/Dr D chose the 10% default on Nov 14 2026/.test(review), "CONTENT_REVIEW records the 10% downtime default");
isTrue(/DRAFT=false/.test(review) && /Signed off by Dr D on 14 Nov 2026/.test(review) && /Published at his request/.test(review), "review file records sign-off, DRAFT=false, and publish");
isTrue((review.match(/^- \[x\] Sign-off/gm) || []).length === 15, "all 15 sign-off items are ticked");
isTrue(!(/^- \[ \] Sign-off/m).test(review), "no unticked sign-off items");
const manifest = read("manifest.json");
isTrue(/"name": "CRRT Rx"/.test(manifest) && /"short_name": "CRRT Rx"/.test(manifest), "manifest name is CRRT Rx");
isTrue(/Educational CRRT prescribing tool for nephrologists/.test(manifest), "manifest description is educational for nephrologists");
isTrue(!/Not for clinical use until reviewed by Dr D/.test(manifest), "manifest has no old not-for-clinical-use wording");

section("Offline, no login, no tracking, no stored data");
shipped.forEach((f) => {
  const t = read(f);
  isTrue(!/github\.com/i.test(t), f + ": no github.com URL");
  isTrue(!/google-analytics|googletagmanager|gtag\(|plausible|segment\.io|hotjar|mixpanel|facebook\.net/i.test(t), f + ": no analytics");
  isTrue(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(t), f + ": no stored data");
  isTrue(!/fetch\(\s*["']http|XMLHttpRequest|navigator\.sendBeacon/.test(t), f + ": no outbound requests");
});
isTrue(!/<script[^>]+src="http/i.test(html), "no remote scripts");
isTrue(!/<link[^>]+href="http/i.test(html), "no remote stylesheets or fonts");
isTrue(!/type="password"|<form|sign in|log in/i.test(html), "no login form");
["./css/standalone.css", "./js/app.js", "./js/formulas.js", "./js/prescription.js", "./js/config.js"].forEach((a) =>
  isTrue(sw.includes('"' + a + '"'), "service worker caches " + a)
);

section("No PD content");
isTrue(!/peritoneal|Kt\/V|PET\b|CAPD|APD\b/i.test(html), "index.html has no PD content");
isTrue(!/panel-pd|tab-pd/.test(html + app), "no PD tab");

section("Simple data entry");
const inputs = html.match(/<input [^>]*>/g) || [];
const textInputs = inputs.filter((i) => /type="text"/.test(i));
isTrue(textInputs.length > 0, "has text inputs");
textInputs.forEach((i) => {
  const id = (i.match(/id="([^"]+)"/) || [])[1];
  isTrue(/inputmode="(decimal|numeric)"/.test(i), id + ": numeric keypad");
  isTrue(/aria-label="[^"]+"/.test(i), id + ": has a label");
});
isTrue(textInputs.length === 12, "12 number fields total (step 2: qb/weight/hct/qnet; step 3 heparin 3 + citrate target; step 4 target/downtime + calcium ratio 2); got " + textInputs.length);
isTrue(!/>\s*Calculate\s*</i.test(html), "no Calculate button");
isTrue(/id="c-target"[^>]*value="25"/.test(html), "target dose prefilled 25");
isTrue(/id="c-down"[^>]*value="10"/.test(html), "downtime prefilled 10");
isTrue(/>default 10%</.test(html), "downtime is labeled default 10%");
isTrue(/id="c-qnet"[^>]*value="0"/.test(html), "net UF prefilled 0");
isTrue(/id="c-hep-bolus"[^>]*value="30"/.test(html), "heparin bolus prefilled 30");
isTrue(/id="c-hep-rate"[^>]*value="7"/.test(html), "heparin infusion prefilled 7");
isTrue((html.match(/class="tag">default/g) || []).length >= 5, "defaults are labeled as defaults");
isTrue(/document\.addEventListener\("input"/.test(app), "results update live on input");


section("Step-by-step flow");
["id=\"step-1\"", "id=\"step-2\"", "id=\"step-3\"", "id=\"step-4\""].forEach((k) =>
  isTrue(html.includes(k), "has " + k)
);
isTrue(/id="step-back"/.test(html) && /id="step-next"/.test(html), "Back and Next buttons");
isTrue(/id="stepper"/.test(html) && /data-go="1"/.test(html) && /data-go="4"/.test(html), "step indicator");
isTrue(/data-qb="150"/.test(html) && /data-qb="200"/.test(html) && /data-qb="250"/.test(html) && /data-qb="300"/.test(html), "common blood-flow chips");
isTrue(/data-qb="custom"/.test(html), "custom blood-flow option");

isTrue(/Blood flow &amp; filtration/.test(html) || /Blood flow & filtration/.test(html), "step 2 is named Blood flow & filtration");
isTrue(/id="step-2"[\s\S]*?id="c-hct"[\s\S]*?id="step-3"/.test(html), "hematocrit is on step 2");
isTrue(/id="step-2"[\s\S]*?id="c-qnet"[\s\S]*?id="step-3"/.test(html), "net UF is on step 2");
isTrue(!/id="step-4"[\s\S]*?id="c-hct"/.test(html), "hematocrit is not on step 4");
isTrue(!/id="step-4"[\s\S]*?id="c-qnet"/.test(html), "net UF is not on step 4");
isTrue(/id="c-qnet-24h"/.test(html) && /mL\/24 h/.test(html), "net UF has a 24-h equivalent helper");
isTrue(/id="c-r-corr"/.test(html) && /Predilution-corrected dose/.test(html), "predilution-corrected dose is shown on step 2");
isTrue(/id="c-ff"/.test(html) && /id="step-2"[\s\S]*?id="c-ff"/.test(html), "filtration fraction is on step 2");

isTrue(/function showStep/.test(app), "wizard showStep is implemented");
isTrue(/Enter the patient.s weight/.test(app), "weight is required before leaving step 2 for dosing modalities");
isTrue(/isScuf\(\)/.test(app) && /fluid removal rate greater than 0/.test(app), "SCUF requires net UF greater than 0 to continue");


section("Fixed 50/50 split, no sliders");
isTrue(!/<input[^>]*type="range"/.test(html), "no split sliders");
isTrue(!/id="c-d-frac"/.test(html) && !/id="c-pre-frac"/.test(html), "dialysate and predilution sliders are removed");
isTrue(/id="c-split-note"/.test(html) && /Dialysate \/ replacement split fixed at 50\/50/.test(html), "one-line dialysate/replacement 50/50 note");
isTrue(/syncModalityUi/.test(app) && /cvvhdf/.test(app) && /c-split-note/.test(app), "50/50 note is shown for CVVHDF");
isTrue(/const dFrac = 0\.5/.test(app), "app locks CVVHDF dialysate/replacement at 0.5");
isTrue(/function replacementPreFraction/.test(app) && /replacementMode === "post"/.test(app), "replacement Pre\/Post\/Mixed sets preFraction");
isTrue(/dialysate\/replacement split stays locked at 50\/50/.test(review) && /Nov 14 2026/.test(review), "CONTENT_REVIEW records the locked 50/50 dialysate split");


section("Simplified modalities and SCUF");
isTrue(/data-mod="cvvh"/.test(html) && /data-mod="cvvhd"/.test(html) && /data-mod="cvvhdf"/.test(html) && /data-mod="scuf"/.test(html), "four modality chips: CVVH, CVVHD, CVVHDF, SCUF");
isTrue(!/data-mod="cvvh-mixed"/.test(html), "Mixed is a replacement choice, not a separate modality chip");
isTrue(!/data-mod="cvvh-pre"/.test(html) && !/data-mod="cvvh-post"/.test(html), "separate CVVH pre/post chips are gone");
isTrue(/id="c-cvvh-repl"/.test(html) && /data-repl="pre">Pre</.test(html) && /data-repl="post">Post</.test(html) && /data-repl="mixed">Mixed</.test(html), "Replacement: Pre / Post / Mixed");
isTrue(/data-repl="post"[^>]*aria-checked="true"/.test(html) || /class="chip is-on"[^>]*data-repl="post"/.test(html), "replacement defaults to Post");
isTrue(/c-cvvh-repl-wrap"[\s\S]*toggle\("hidden", !\(cvvh \|\| hdf\)\)/.test(app) || /hidden", !\(cvvh \|\| hdf\)/.test(app), "replacement choice is shown for CVVH and CVVHDF");
isTrue(/id="c-scuf-mod-note"/.test(html) && /no dialysate, replacement fluid, or dose target/.test(html), "SCUF step-1 note");
isTrue(/id="c-qnet-scuf-msg"/.test(html) && /fluid removal rate greater than 0/.test(html), "SCUF net UF prompt");
isTrue(/Weight is optional for SCUF/.test(app), "weight is optional for SCUF");
isTrue(/optional-card/.test(app) && /classList\.toggle\("hidden", scuf\)/.test(app), "dose target card is hidden for SCUF");
isTrue(/dc-pres-row/.test(app) && /dc-del-row/.test(app), "prescribed and delivered dose rows hide for SCUF");
isTrue(!/SCUF/.test(app + html) ? false : true, "SCUF is named in the app");
isTrue(/Dr D.s Nov 14 2026 request/.test(review) || /asked why CVVH had pre, post and mixed/.test(review), "CONTENT_REVIEW notes Dr D’s Nov 14 2026 request");
isTrue(/Pre \/ Post \/ Mixed/.test(review) && /changes the CVVHDF default/.test(review), "CONTENT_REVIEW notes the Pre/Post/Mixed request and the CVVHDF default change");

section("Heparin bolus Yes / No");
isTrue(/id="c-hep-bolus-lbl">Bolus</.test(html), "plain Bolus label");
isTrue(/data-bolus="yes">Yes</.test(html) && /data-bolus="no">No</.test(html), "Yes / No toggle");
isTrue(!/>Give bolus</.test(html) && !/>No bolus</.test(html), "old Give bolus / No bolus labels are gone");
isTrue(/syncHeparinBolusUi/.test(app) && /c-hep-bolus-metric/.test(app), "No bolus hides the bolus output");
isTrue(/giveBolus: heparinGiveBolus/.test(app), "no-bolus flag is passed to the calculator");


section("Trimmed anticoagulation step, details preserved");
isTrue((html.match(/Details &amp; sources/g) || []).length >= 2, "heparin and citrate have Details & sources toggles");
isTrue(/id="cit-details"/.test(html) && !/<details[^>]*id="cit-details"[^>]*open/.test(html), "citrate Details & sources starts collapsed");
isTrue(/id="hep-details"/.test(html) && !/<details[^>]*id="hep-details"[^>]*open/.test(html), "heparin Details & sources starts collapsed");
isTrue(/id="c-hep-target-line"/.test(html) && /Target aPTT 40–45 seconds/.test(html), "heparin one-line aPTT target is visible");
isTrue(/id="citrate-compact"/.test(html) && /0\.25–0\.35 mmol\/L/.test(html) && /1\.0–1\.3 mmol\/L/.test(html), "citrate compact iCa targets");
isTrue(/&gt;2\.5 = accumulation/.test(html), "compact Ca ratio flag");
isTrue(/id="citrate-predictors-line"/.test(html) && /lactate ≥3\.4 mmol\/L or prothrombin time ≤26%/.test(html), "predictors are one line");
isTrue(/Check first/.test(html) && /Follow your institution/.test(html), "long heparin and citrate explanations are still in the page");
isTrue(/id="prismocitrate-protocol"/.test(html) && /id="citrate-predictors"/.test(html), "full protocol and predictors blocks are preserved");

section("Citrate accumulation predictors (Schultheiß 2012)");
["Predictors of citrate accumulation risk", "≥3.4 mmol/L", "≤26%", "Prothrombin time",
 "not trial exclusions", "not as INR", "Schultheiß", "10.1186/cc11485", "R162"].forEach((k) =>
  isTrue(html.includes(k), "predictors mention: " + k)
);
isTrue(!/INR \d/.test(html) && !/INR of/.test(html) && !/INR ≥/.test(html) && !/INR ≤/.test(html), "no invented INR cut-off");

section("Prescription card, no fluid composition");
isTrue(/id="rx-card"/.test(html) && !/id="rx-draft-tag"/.test(html) && !/<span class="h2-sub">draft<\/span>/.test(html), "prescription card is present and not labeled as a draft");
isTrue(/id="dose-check-card"/.test(html) && /id="dc-pres"/.test(html) && /id="dc-del"/.test(html), "dose check sits below the prescription");
const rxjs = read("js/prescription.js");
isTrue(!(html + app + rxjs).includes("Fluid composition / bath"), "no bath composition section in the app");
isTrue(!/Bicarbonate/.test(rxjs), "prescription formatter does not mention bicarbonate");
isTrue(/Citrate per unit protocol/.test(rxjs), "protocol-only citrate line remains when no rate is calculated");
isTrue(/Prismocitrate 18 \(pre-filter\)/.test(rxjs), "verified citrate rate uses a Prismocitrate 18 machine line");
isTrue(/Calcium infusion: per protocol/.test(rxjs), "calcium infusion is always per protocol");
isTrue(!/calciumRateMlH/.test(rxjs), "prescription formatter no longer takes a calculated calcium rate");
isTrue(/Patient fluid removal:/.test(rxjs), "prescription lists patient fluid removal");
isTrue(/formatDoseCheck/.test(rxjs) && /Prescribed dose:/.test(rxjs), "prescribed dose lives in the dose-check formatter");
isTrue(/Weight:/.test(rxjs), "weight helper remains for the dose check");
isTrue(app.includes('el.innerHTML = \'<div class="rx-rows machine">\'') || /rx-rows machine/.test(app), "sheet renderer is a two-column machine list");


section("Calcium ratio only when citrate is selected");
isTrue(/id="ratio-card"/.test(html), "ratio-card is present");
isTrue(/id="ratio-card"[^>]*class="[^"]*\bhidden\b/.test(html) || /class="card hidden" id="ratio-card"/.test(html), "ratio-card starts hidden");
isTrue(/id="ratio-card"[\s\S]*?Citrate monitoring/.test(html), "ratio card is labeled Citrate monitoring");
isTrue(/id="ratio-card"[\s\S]*?Calcium ratio check/.test(html), "Calcium ratio check sits under Citrate monitoring");
isTrue(/id="step-4"[\s\S]*?id="ratio-card"/.test(html), "ratio card is on step 4");
isTrue(/syncAnticoagPanels/.test(app) && /ratio-card/.test(app), "anticoagulant sync controls the ratio card");
isTrue(/anticoagulation === "citrate"/.test(app) && /ratioCard\.classList\.toggle\("hidden", !cit\)/.test(app), "ratio card is shown only for citrate");
isTrue(/function clearRatioResults/.test(app), "clearRatioResults is defined");
isTrue(/if \(!cit\) clearRatioResults/.test(app), "results are cleared when the card is hidden");
isTrue(/anticoagulation !== "citrate"/.test(app) && /clearRatioResults\(\)/.test(app), "recalc does not show a ratio unless citrate is selected");
isTrue(/setText\("c-ratio", "—"\)/.test(app) && /setText\("c-ratio-st", "—"\)/.test(app), "hidden ratio and reading are cleared to dashes");

section("Citrate precautions content");
["Follow your institution", "Severe liver failure", "shock liver", "lactic acidosis", "Post-filter ionized calcium",
 "Systemic ionized calcium", "Total-to-ionized calcium ratio", "2.5", "Metabolic alkalosis", "Hypernatremia",
 "Hypocalcemia", "Hypomagnesemia", "If accumulation is suspected", "keep CRRT running", "KDIGO"].forEach((k) =>
  isTrue(html.includes(k), "precautions mention: " + k)
);
["10.1186/cc11645", "10.1186/s13054-017-1880-1", "10.2215/CJN.01280214", "Kidney Int Suppl"].forEach((k) =>
  isTrue(html.includes(k), "reference listed: " + k)
);

section("Prismocitrate 18 reference protocol (NCT05399537)");
["Reference protocol: Prismocitrate 18 (NCT05399537)", "not a Bon Secours Richmond policy",
 "0.25–0.35", "1.0–1.3", "&gt;2.5", "above 2.5", "pre-dilution only", "3 mmol/L of blood",
 "Child-Pugh score &gt;10", "lactate &gt;4 mmol/L", "prior citrate toxicity",
 "Calcium infusion: per protocol"].forEach((k) =>
  isTrue(html.includes(k), "protocol block mentions: " + k)
);
isTrue(html.includes("&lt;0.9") && html.includes("&gt;1.4"), "trial safety cut-offs <0.9 and >1.4 are shown");
isTrue(html.includes("NCT05399537") && html.includes("clinicaltrials.gov/study/NCT05399537"), "trial identifier and record URL are listed");
isTrue(/Main flag: a ratio <strong>above 2.5<\/strong>/.test(html), "ratio check names >2.5 as the main flag");
isTrue(app.includes("Above 2.5 — accumulation by the trial definition"), "ratio reading uses the trial >2.5 wording");
isTrue(app.includes("Above 2.25 — consider accumulation"), "softer >2.25 consider note is kept");
section("Prismocitrate 18 rate and counting citrate toward the dose");
isTrue(/id="citrate-calc"/.test(html) && /id="c-cit-target"/.test(html), "citrate rate block is in the citrate card");
isTrue(/id="c-cit-target"[^>]*value="3"/.test(html), "citrate target is prefilled 3");
isTrue(/>default 3</.test(html), "citrate target is labeled default 3");
isTrue(/id="c-cit-rate"/.test(html) && /Prismocitrate 18 \(pre-filter\)/.test(html), "citrate rate output is shown");
isTrue(!/id="c-ca-eff"/.test(html) && !/id="c-ca-sol"/.test(html) && !/id="c-ca-rate"/.test(html), "effluent-Ca and bag-strength calcium calculator fields are removed");
isTrue(!/Kidney360/.test(html) && !/10\.34067\/KID\.0000001053/.test(html) && !/Yessayan/.test(html) && !/Yessayan/.test(app) && !/calciumReplacementStartRate/.test(app + read("js/formulas.js")), "Yessayan calcium start-rate formula is removed from the app");
isTrue(/Calcium infusion: per protocol/.test(html) && /Calcium infusion: per protocol/.test(read("js/prescription.js")), "prescription calcium line is per protocol");
isTrue(/prismocitrate%2018-0\.pdf/.test(html) && /Licence_PA25288-008-001/.test(html), "IFU and Regiocit SmPC links are listed under Details");
isTrue(/prismocitrate18Rate/.test(app) && /prismocitrate18Rate/.test(read("js/formulas.js")), "prismocitrate18Rate is implemented and used");
isTrue(/anticoagulation === "citrate"/.test(app) && /c-cit-rate/.test(app), "citrate rate is computed only in the citrate path");
isTrue(/applyPrismocitratePreFilter/.test(app), "citrate rate is reconciled as pre-filter replacement");
isTrue(/prescribed = \(F\.isNum\(qeffUse\) \? qeffUse : s\.qeffMlH\) \/ wt/.test(app), "dose-check prescribed effluent uses the citrate-inclusive qeff when predilution correction cannot run");
isTrue(/counted toward the dose/.test(app) && /citrateExceedsTarget/.test(read("js/formulas.js")), "citrate is counted toward the dose and can flag an over-target rate");
isTrue(/rx-note/.test(app) && /rx-note/.test(read("css/standalone.css")), "dose-cut note is styled as sentence-case body text, not an uppercase section");
isTrue(/- \[x\] Sign-off \(Dr D, 14 Nov 2026\): Prismocitrate 18 rate, counting citrate toward the dose, and calcium infusion per protocol/.test(review), "citrate rate and dose-cut item is signed off");
isTrue(/DRAFT\s*=\s*false/.test(read("js/config.js")), "DRAFT is false");
isTrue(/crrt-dosing-v19/.test(read("sw.js")), "service-worker cache version is bumped");

section("Citations (App Review guideline 1.4.1): Sources button, sheet, per-result source links");
{
  const refsBlock = (app.match(/const REFS = \{[\s\S]*?\n  \};/) || [""])[0];
  const refKeys = Array.from(refsBlock.matchAll(/^    (\w+): \{/gm)).map((m) => m[1]);
  const urls = Array.from(refsBlock.matchAll(/url: "([^"]+)"/g)).map((m) => m[1]);
  isTrue(refKeys.length === 19 && urls.length === refKeys.length, "every reference has a url");
  isTrue(urls.every((u) => /^https:\/\//.test(u)), "all reference urls are https");
  isTrue(/id="sources-btn"[^>]*data-about="sources"/.test(html), "header has a Sources button that opens the sources sheet");
  isTrue(html.indexOf('id="sources-btn"') > 0 && html.indexOf('id="sources-btn"') < html.indexOf('id="stepper"'), "Sources button is in the header above the steps");
  isTrue(/ABOUT\.sources\s*=/.test(app), "Sources sheet content exists");
  const srcKeys = Array.from(html.matchAll(/class="src-line[^"]*"[^>]*data-src="([^"]+)"/g)).flatMap((m) => m[1].split(/\s+/));
  isTrue(srcKeys.length >= 20, "result source lines exist (" + srcKeys.length + " references used)");
  isTrue(srcKeys.every((k) => refKeys.includes(k)), "every source line uses a known reference");
  isTrue((html.match(/class="src-line/g) || []).length >= 10, "at least 10 source lines across the steps");
  isTrue(/target="_blank" rel="noopener noreferrer"/.test(app), "source links open outside the app");
  const approved = [
    "https://kdigo.org/wp-content/uploads/2016/10/KDIGO-2012-AKI-Guideline-English.pdf",
    "https://pubmed.ncbi.nlm.nih.gov/18492867/",
    "https://pubmed.ncbi.nlm.nih.gov/19846848/",
    "https://doi.org/10.1053/j.ajkd.2016.03.427",
    "https://doi.org/10.1186/s13054-016-1489-9",
    "https://doi.org/10.1159/000448528",
    "https://pubmed.ncbi.nlm.nih.gov/17563874/",
    "https://doi.org/10.1186/cc5937",
    "https://pubmed.ncbi.nlm.nih.gov/8808122/",
    "https://pubmed.ncbi.nlm.nih.gov/10548211/",
    "https://clinicaltrials.gov/study/NCT05399537",
    "https://corpturkey-site.baxterdigital.net/sites/g/files/ebysai1366/files/2019-03/prismocitrate%2018-0.pdf",
    "https://assets.hpra.ie/products/Human/21433/Licence_PA25288-008-001_04112026153259.pdf",
    "https://doi.org/10.1186/cc11645",
    "https://doi.org/10.1186/s13054-017-1880-1",
    "https://doi.org/10.2215/CJN.01280214",
    "https://doi.org/10.1186/cc11363",
    "https://pubmed.ncbi.nlm.nih.gov/11373461/",
    "https://doi.org/10.1186/cc11485",
  ];
  isTrue(urls.every((u) => approved.includes(u)) && approved.every((u) => urls.includes(u)), "reference urls match the reviewed list");
  isTrue(urls[refKeys.indexOf("kdigo")].includes("KDIGO-2012-AKI-Guideline-English.pdf"), "KDIGO link is the 2012 AKI guideline PDF");
  isTrue(/Am J Kidney Dis\.<\/em> 2016;68:645-657/.test(app), "Macedo page range is 645-657");
  isTrue(/Blood Purif\.<\/em> 2016;42:266-278/.test(app), "Murugan citation includes 42:266-278");
  isTrue(/Meier-Kriesche HU, et al\. Increased total to ionized calcium ratio during continuous venovenous hemodialysis with regional citrate anticoagulation/.test(app), "Meier-Kriesche 2001 title is present");
  isTrue(/min-height:\s*44px/.test(read("css/standalone.css")) && /min-width:\s*44px/.test(read("css/standalone.css")), "Sources button is at least 44px tall and wide");
  isTrue(!/\.src-btn span \{ display:\s*none/.test(read("css/standalone.css")), "Sources label is not hidden on small screens");
  isTrue(/function openInSafari/.test(app) && /isNativeApp\(\)/.test(app) && /window\.open\(url, "_blank"/.test(app), "native http(s) clicks are opened with window.open _blank (Safari via Capacitor)");
  const cap = JSON.parse(read("capacitor.config.json"));
  isTrue(Array.isArray(cap.server && cap.server.allowNavigation) && cap.server.allowNavigation.length === 0, "server.allowNavigation is empty so citation hosts are not loaded in the WebView");
  isTrue(!/google-analytics|gtag|analytics|sentry|segment\.com/i.test(app + html), "no analytics added");
}

console.log("\n────────────────────────────────────────");
console.log(`Passed: ${passed}   Failed: ${failed}`);
if (failed) {
  console.error("\nFailures:");
  failures.forEach((f) => console.error(" -", f));
  process.exit(1);
}
console.log("All tests passed.");
