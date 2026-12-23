// Copy of tbrunp scripts/reports/riskScoring.js. Change both: tests/report-engines.mjs compares them (only import paths may differ).
/**
 * Risk scoring - the single source of truth for tbMDScore.
 *
 * Follows the probability-impact matrix used by PMBOK (Practice Standard for
 * Project Risk Management), ISO 31000 / IEC 31010, PRINCE2 and M_o_R:
 *
 *     score = probability(1-5) x impact(1-5)   ->   1..25, HIGHER IS WORSE
 *
 * This replaces calculateRiskScoreHighIsGood(), which normalised to 0-100 and
 * inverted the polarity (100 = safest). That inversion disagreed with almost
 * everything that consumed the number - the card/tabular colours painted 75+ in
 * the loudest red, so the safest possible risk rendered as the most alarming -
 * so the scale, the colours and the matrix now all run the same direction.
 */

// Weights are an explicit map, deliberately NOT derived from tbTags
// tbTagSortOrder: "Not Assessed" carries sort order 5 in both groups, colliding
// with Certain / Very High, so sort order would score an unassessed risk as the
// worst possible one.
export const PROBABILITY_WEIGHTS = {
    "Very Unlikely": 1,
    "Unlikely": 2,
    "Likely": 3,
    "Very Likely": 4,
    "Certain": 5
};

export const IMPACT_WEIGHTS = {
    "Very Low": 1,
    "Low": 2,
    "Medium": 3,
    "High": 4,
    "Very High": 5
};

// Probability rows run worst-first so the rendered matrix reads like every
// published risk heat map: most likely at the top, most severe to the right.
export const PROBABILITY_ORDER = ["Certain", "Very Likely", "Likely", "Unlikely", "Very Unlikely"];
export const IMPACT_ORDER = ["Very Low", "Low", "Medium", "High", "Very High"];

// Bands split the 25 cells 8/7/4/6. Boundaries are a house choice - some
// organisations use 1-5 / 6-10 / 11-15 / 16-25 - so they are declared once here
// and every consumer asks getRiskBand() rather than hardcoding a threshold.
export const RISK_BANDS = [
    { key: "notAssessed", label: "Not Assessed", min: 0, max: 0, cellClass: "tbrm-band-none", fontStyle: "color:#6b7280; font-weight:500;" },
    { key: "low", label: "Low", min: 1, max: 4, cellClass: "tbrm-band-low", fontStyle: "color:#15803d; font-weight:600;" },
    { key: "moderate", label: "Moderate", min: 5, max: 9, cellClass: "tbrm-band-moderate", fontStyle: "color:#a16207; font-weight:600;" },
    { key: "high", label: "High", min: 10, max: 14, cellClass: "tbrm-band-high", fontStyle: "color:#c2410c; font-weight:700;" },
    { key: "extreme", label: "Extreme", min: 15, max: 25, cellClass: "tbrm-band-extreme", fontStyle: "color:#b91c1c; font-weight:800;" }
];

const NOT_ASSESSED_BAND = RISK_BANDS[0];
const WORST_BAND = RISK_BANDS[RISK_BANDS.length - 1];

/**
 * Numeric weight for a probability tag value, or 0 when unassessed/unknown.
 * @param {string} probability - a "Risk Probability" tag value
 * @returns {number} 1-5, or 0
 */
export function getProbabilityWeight(probability) {
    return PROBABILITY_WEIGHTS[String(probability ?? "").trim()] || 0;
}

/**
 * Numeric weight for an impact tag value, or 0 when unassessed/unknown.
 * @param {string} impact - a "Risk Impact" tag value
 * @returns {number} 1-5, or 0
 */
export function getImpactWeight(impact) {
    return IMPACT_WEIGHTS[String(impact ?? "").trim()] || 0;
}

/**
 * The risk score for a probability/impact pair.
 *
 * Returns 0 - not a mid-scale guess - when either axis is missing or set to
 * "Not Assessed". The old helpers defaulted both axes to 3, so an untouched
 * risk silently scored 9 and was indistinguishable from a real assessment.
 * 0 sits outside the valid 1-25 range, so it is unambiguous, and keeps the
 * project rule that numeric fields are never null.
 *
 * @param {string} probability - a "Risk Probability" tag value
 * @param {string} impact - a "Risk Impact" tag value
 * @returns {number} 1-25 when both axes are assessed, otherwise 0
 */
export function calculateRiskScore(probability, impact) {
    const p = getProbabilityWeight(probability);
    const i = getImpactWeight(impact);
    if (!p || !i) return 0;
    return p * i;
}

/**
 * The band a score falls in.
 *
 * Anything above 25 clamps to the worst band rather than falling through to
 * "Not Assessed". A score can exceed the range if a row still holds a value
 * from the old 0-100 scale, or if a spreadsheet sync writes a number of its
 * own; reporting such a row as unassessed would hide a risk, which is the
 * dangerous direction to fail in.
 *
 * @param {number|string} score - tbMDScore (tolerates the legacy "12.00" strings)
 * @returns {{key: string, label: string, min: number, max: number, cellClass: string, fontStyle: string}}
 */
export function getRiskBand(score) {
    const n = Math.round(parseFloat(score) || 0);
    if (n <= 0) return NOT_ASSESSED_BAND;
    return RISK_BANDS.find(b => n >= b.min && n <= b.max) || WORST_BAND;
}

/**
 * Score formatted for display, e.g. "12 - High" or "Not Assessed".
 * @param {number|string} score - tbMDScore
 * @returns {string}
 */
export function formatRiskScore(score) {
    const n = Math.round(parseFloat(score) || 0);
    if (!n) return NOT_ASSESSED_BAND.label;
    return `${n} - ${getRiskBand(n).label}`;
}

/**
 * The 5x5 probability-impact heat map, with the assessed cell ringed.
 * Colours come from the .tbrm-band-* classes in tbapp.css so the matrix, the
 * score colour and the band list cannot drift apart.
 *
 * @param {string} probability - a "Risk Probability" tag value
 * @param {string} impact - a "Risk Impact" tag value
 * @returns {string} HTML for the matrix
 */
export function riskMatrixHtml(probability, impact) {
    const activeP = getProbabilityWeight(probability);
    const activeI = getImpactWeight(impact);

    const headerCells = IMPACT_ORDER
        .map(name => `<th class="tbrm-head">${name}</th>`)
        .join("");

    const rows = PROBABILITY_ORDER.map(probName => {
        const p = PROBABILITY_WEIGHTS[probName];
        const cells = IMPACT_ORDER.map(impName => {
            const i = IMPACT_WEIGHTS[impName];
            const cellScore = p * i;
            const band = getRiskBand(cellScore);
            const isActive = p === activeP && i === activeI;
            return `<td class="tbrm-cell ${band.cellClass}${isActive ? " tbrm-active" : ""}"
                        title="${probName} / ${impName} = ${cellScore} (${band.label})">${cellScore}</td>`;
        }).join("");
        return `<tr><th class="tbrm-head tbrm-head-row">${probName}</th>${cells}</tr>`;
    }).join("");

    const legend = RISK_BANDS
        .filter(b => b.key !== "notAssessed")
        .map(b => `<span class="tbrm-legend-item"><span class="tbrm-swatch ${b.cellClass}"></span>${b.label} ${b.min}-${b.max}</span>`)
        .join("");

    const caption = (activeP && activeI)
        ? `Assessed at ${probability} / ${impact} = ${formatRiskScore(activeP * activeI)}`
        : "Not assessed - pick a Probability and an Impact to score this risk";

    return `
    <div class="tbrm-wrap">
        <table class="tbrm-table">
            <thead>
                <tr><th class="tbrm-head tbrm-corner">Probability \\ Impact</th>${headerCells}</tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="tbrm-caption">${caption}</div>
        <div class="tbrm-legend">${legend}</div>
    </div>`;
}
