// Copy of tbrunp scripts/reports/coreform/coreFormPrintRules.js. Change both, tests/report-engines.mjs compares them.
// Core Form print views — pure rules (no DOM, no IndexedDB), so they can be
// tested with node:test (tests/coreFormPrintRules.test.mjs).
//
// Two reports open from the Core Form header:
//   - Metadata Dossier (every level): the Core Form's own sections and fields,
//     trimmed by the tbCoreReport "show" flag for the level it was opened from.
//   - Charter Brief (L2 only): the Project Charter without the tagged Risk and Deliverable
//     tables, each field trimmed by the same flag.
// Both carry an "Only fields with data" toggle; hasData() decides what counts.

import { CFV2_SECTIONS, CFV2_FIELDS } from './coreFormV2Fields.js';
import { CHARTER_HEADER, CHARTER_SECTIONS, BRIEF_SKIP_TABLES, isTable } from './charterLayout.js';

export const FORM_VERSION = 'v2';

// Core Form sections a product hides whatever tbCoreReport says. One copy:
// coreFormV2.js imports it from here, so the form and its Dossier agree.
export const HIDDEN_BY_PRODUCT = {
    AB: ['Investment Alignment', 'Benefits & Financial Value',
         'Charter & Business Justification', 'Client Commercial Funding'],
    TB: ['Investment Alignment', 'Benefits & Financial Value'],
};

const LEVELS = {
    portfolio: { code: 'L1', name: 'Portfolio' },
    project: { code: 'L2', name: 'Project' },
    subproject: { code: 'L3', name: 'Sub-Project' },
    task: { code: 'L4', name: 'Task' },
    allocation: { code: 'L5', name: 'Allocation' },
};

function levelKey(clickFrom) {
    return String(clickFrom || '').toLowerCase().replace(/[-\s]/g, '');
}

// { code: 'L2', name: 'Project' } for 'Project'; Milestone counts as Task,
// the same way launchCoreForm() treats it.
export function levelInfo(clickFrom) {
    const key = levelKey(clickFrom) === 'milestone' ? 'task' : levelKey(clickFrom);
    return LEVELS[key] || { code: String(clickFrom || ''), name: String(clickFrom || '') };
}

// tbCoreReport column for a level: tbCRPortfolio, tbCRProject, tbCRSubProject...
export function visibilityKeyFor(clickFrom) {
    const name = levelInfo(clickFrom).name;
    return `tbCR${String(name).replace(/[-\s]/g, '')}`;
}

// The v2 rows of tbCoreReport in sheet order.
function v2Rows(config) {
    return (Array.isArray(config) ? config : [])
        .filter(c => c && c.tbCRForm === FORM_VERSION)
        .sort((a, b) => Number(a.tbCRID) - Number(b.tbCRID));
}

// Field name -> its tbCoreReport row, for the show check and the label.
export function coreReportIndex(config) {
    const map = new Map();
    for (const row of v2Rows(config)) map.set(row.tbCRFieldName, row);
    return map;
}

// Is this field shown at this level? A field with a tbCoreReport row follows
// its flag. A field the sheet has no row for (tbStart, tbFinish, tbMDSponsor
// on the charter) is not governed by the sheet and stays on.
export function isShownAtLevel(field, index, clickFrom) {
    const row = index.get(field);
    if (!row) return true;
    return row[visibilityKeyFor(clickFrom)] === 'show';
}

// The sheet's label wins, then the generated spec, then the field name.
export function labelForField(field, index, fallback) {
    const row = index.get(field);
    const fromSheet = row && row.tbCRLabel && String(row.tbCRLabel).trim();
    return fromSheet || fallback || (CFV2_FIELDS[field] && CFV2_FIELDS[field].label) || field;
}

// Strip tags and entities so "<p><br></p>" and "&nbsp;" read as empty.
export function plainText(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
        // Tiptap JSON: collect its text nodes.
        const parts = [];
        const walk = (node) => {
            if (!node || typeof node !== 'object') return;
            if (typeof node.text === 'string') parts.push(node.text);
            if (Array.isArray(node.content)) node.content.forEach(walk);
            if (Array.isArray(node.ops)) node.ops.forEach(op => {
                if (typeof op.insert === 'string') parts.push(op.insert);
            });
        };
        walk(value);
        return parts.join(' ').trim();
    }
    let s = String(value).trim();
    if (s.startsWith('{')) {
        try { return plainText(JSON.parse(s)); } catch (e) { /* plain text */ }
    }
    return s.replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;|&#160;| /gi, ' ')
        .replace(/&[a-z#0-9]+;/gi, 'x')
        .replace(/\s+/g, ' ')
        .trim();
}

// Does a field have data worth printing? Empty, null, "na", "n/a", "null",
// "No data found", a lone dash and zero all count as no data: numeric fields
// default to 0 in this app, so a 0 almost always means "never filled in".
export function hasData(value) {
    if (value === null || value === undefined || value === false) return false;
    if (typeof value === 'number') return Number.isFinite(value) && value !== 0;
    const text = plainText(value);
    if (!text) return false;
    const t = text.toLowerCase();
    if (['na', 'n/a', '(na)', 'null', 'undefined', 'nan', '-', '—', 'no data found'].includes(t)) return false;
    if (/^[-+]?0*(\.0*)?$/.test(t)) return false;  // 0, 0.00, -0
    return true;
}

// The Dossier's content: Core Form sections, in form order, each with the
// fields the level shows. Sections the product hides are left out, and so are
// sections left with no field. With onlyWithData, fields without data go too.
export function dossierSections(config, row, clickFrom, tbProduct, { onlyWithData = false } = {}) {
    const key = visibilityKeyFor(clickFrom);
    const hidden = new Set(HIDDEN_BY_PRODUCT[tbProduct] || []);
    const bySection = new Map();
    for (const entry of v2Rows(config)) {
        if (entry[key] !== 'show') continue;
        const spec = CFV2_FIELDS[entry.tbCRFieldName];
        if (!spec) continue;
        if (!bySection.has(entry.tbCRSection)) bySection.set(entry.tbCRSection, []);
        bySection.get(entry.tbCRSection).push(entry);
    }

    const out = [];
    for (const section of CFV2_SECTIONS) {
        if (hidden.has(section.name)) continue;
        const entries = bySection.get(section.id) || [];
        const fields = [];
        for (const entry of entries) {
            const field = entry.tbCRFieldName;
            const value = row ? row[field] : undefined;
            const filled = hasData(value);
            if (onlyWithData && !filled) continue;
            const spec = CFV2_FIELDS[field];
            fields.push({
                field,
                label: (entry.tbCRLabel && String(entry.tbCRLabel).trim()) || spec.label || field,
                value,
                filled,
                wide: Number(entry.tbCRNoOfColumns || spec.span || 1) >= 3,
                type: spec.type || 'Text',
            });
        }
        if (!fields.length) continue;
        const heading = entries.find(e => e.tbCRSectionName)?.tbCRSectionName || section.name;
        out.push({ id: section.id, heading, fields });
    }
    return out;
}

// The Charter Brief layout is the charter's own (charterLayout.js, shared with the editable and
// printable charter) less the tagged-row tables for Risks and Deliverables (BRIEF_SKIP_TABLES).
// Each field is trimmed by tbCoreReport's L2 "show" flag.
export { CHARTER_SECTIONS as CHARTER_BRIEF_SECTIONS } from './charterLayout.js';

// Brief kind of a layout item: 'text' prints as a heading + block, the rest as label: value pairs.
function briefKind(it) {
    if (it.fmt === 'block') return 'text';
    return it.fmt === 'calc' || it.fmt === 'money' ? it.fmt : 'fact';
}

// The Brief's content for one project row: a "Charter Summary" (unnumbered) then the sections,
// each as an ordered list of `items` ({ type: 'field' | 'resources' }). Computed facts always
// count as shown; sections left empty are dropped and the rest are numbered 1, 2, 3 with no gaps.
// `extras` supplies values for 'calc' fields; `resourceCount` says whether the resource table
// has rows (the table is kept in the Brief; Risks and Deliverables tables are not).
export function charterBriefSections(config, row, { onlyWithData = false, extras = {}, resourceCount = 0 } = {}) {
    const index = coreReportIndex(config);
    const buildField = (it) => {
        const calc = it.fmt === 'calc';
        if (!calc && !isShownAtLevel(it.field, index, 'Project')) return null;
        const value = calc ? extras[it.field] : (row ? row[it.field] : undefined);
        const filled = hasData(value);
        if (onlyWithData && !filled) return null;
        // The charter's own wording, not the sheet's short form labels ("PM").
        return { field: it.field, label: it.label, kind: briefKind(it), value, filled };
    };

    const out = [];
    const headerFields = CHARTER_HEADER.map(buildField).filter(Boolean);
    if (headerFields.length) {
        out.push({
            title: 'Charter Summary', number: null, resources: false,
            fields: headerFields,
            items: headerFields.map(f => ({ type: 'field', ...f })),
        });
    }

    let number = 0;
    for (const section of CHARTER_SECTIONS) {
        const items = [];
        for (const it of section.items) {
            if (isTable(it)) {
                if (BRIEF_SKIP_TABLES.includes(it.table)) continue;
                if (it.table === 'resources' && (resourceCount > 0 || !onlyWithData)) items.push({ type: 'resources' });
                continue;
            }
            const f = buildField(it);
            if (f) items.push({ type: 'field', ...f });
        }
        if (!items.length) continue;
        number += 1;
        out.push({
            title: section.title,
            number,
            fields: items.filter(i => i.type === 'field'),
            resources: items.some(i => i.type === 'resources'),
            items,
        });
    }
    return out;
}

// '01.02.00.00.00' -> '01.02': the project part of a hierarchy order, so an
// allocation's order can be matched to its project.
export function projectPrefix(hierarchyOrder) {
    const parts = String(hierarchyOrder || '').split('.');
    return parts.length >= 2 ? `${parts[0]}.${parts[1]}` : '';
}

export function belongsToProject(row, projectRow) {
    const prefix = projectPrefix(projectRow && projectRow.tbHierarchyOrder);
    if (!prefix) return false;
    return String(row && row.tbHierarchyOrder || '').startsWith(`${prefix}.`);
}
