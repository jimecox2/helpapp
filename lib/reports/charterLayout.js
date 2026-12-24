// Copy of tbrunp scripts/reports/coreform/charterLayout.js. Change both, tests/report-engines.mjs compares them.
// Project Charter layout — the ONE list of headings and fields (pure, no DOM, no IndexedDB).
//
// Three views read it, so they cannot drift apart:
//   - the editable charter       scripts/reports/projectCharter.js  (btnLaunchProjectCharter)
//   - the printable charter      scripts/reports/projectCharter.js  (print-charter-btn)
//   - the Charter Brief (L2)     scripts/reports/coreform/charterBrief.js, via coreFormPrintRules.js
// Plan and field list: Jim, 10 Dec 2026. Change the order, a heading or a field here, nowhere else.
//
// An item is { field, label, edit, fmt, ... }:
//   edit  how the editable charter shows it
//         'rich'      Tiptap editor (long text, mounted by initRichTextEditorsForFields)
//         'ce'        contenteditable text (saved on blur by contentEditableBlurHandler)
//         'picklist'  tbTags picklist popup, `group` is the tbTagGroup, saved on tap (MCTT)
//         'people'    resource-pool people picker, `group` is the popup label
//         'ro'        read only (system set, or a number edited elsewhere)
//   fmt   how print and the Brief show it: 'block' (heading + text), 'fact' (label: value),
//         'money', 'hours', 'calc' (computed by the renderer)
//   mirror: true  a read-only copy of a field that is edited further down, so no id clashes
// A table item is { table: 'risks' | 'deliverables' | 'resources' } — rows tagged in Show In
// ("Key Risks", "Key Deliverables") or Allocations tagged "Project Charter".
// The Brief leaves out the tagged-row tables for risks and deliverables (BRIEF_SKIP_TABLES).

const item = (field, label, edit, fmt, extra = {}) => ({ field, label, edit, fmt, ...extra });
const rich = (field, label) => item(field, label, 'rich', 'block');
const text = (field, label) => item(field, label, 'ce', 'block');
const fact = (field, label) => item(field, label, 'ce', 'fact');
const pick = (field, label, group) => item(field, label, 'picklist', 'fact', { group });
const people = (field, label, group) => item(field, label, 'people', 'fact', { group });
const table = (name) => ({ table: name });

// "Project Charter Summary" (printed as "Charter Summary" in the Brief).
export const CHARTER_HEADER = [
    item('tbName', 'Project Name', 'ce', 'fact'),
    item('tbMDPM', 'Project Manager', 'ce', 'fact'),
    item('tbBudgetCost', 'Budget Cost', 'ro', 'money'),
    item('tbBudgetHours', 'Budget Hours', 'ro', 'hours'),
    pick('tbMDProjectType', 'Project Type', 'Type Of Initiative'),
    { ...pick('tbMDSeniorLevelCommitment', 'Sr. Level / Executive Commitment', 'Executive Commitment'), mirror: true },
    { ...pick('tbMDSponsoringDepartment', 'Sponsoring Department', 'Sponsoring Department'), mirror: true },
    { ...fact('tbMDExSponsor', 'Executive Sponsor'), mirror: true },
    text('tbMDDescription', 'Description'),
];

export const CHARTER_SECTIONS = [
    {
        id: 'purpose', title: 'Purpose & Justification', items: [
            rich('tbMDProblemOpportunity', 'Problem / Opportunity'),
            rich('tbMDExecutiveSummary', 'Executive Summary'),
            rich('tbMDBackgroundInfo', 'Background Information'),
            rich('tbMDConsequence', 'Consequence of Inaction'),
        ],
    },
    {
        id: 'capabilities', title: 'Capabilities Needed', items: [
            rich('tbMDCapabilitiesNeeded', 'Capabilities Needed'),
        ],
    },
    {
        id: 'scope', title: 'Project Scope', items: [
            rich('tbMDObjectivesAndScope', 'Objectives & Scope'),
            text('tbMDScopeCommentary', 'Scope Commentary'),
        ],
    },
    {
        id: 'budget', title: 'Cost and Labour Budget', items: [
            item('tbBudgetCost', 'Budget Cost', 'ro', 'money'),
            item('tbBudgetHours', 'Budget Hours', 'ro', 'hours'),
            text('tbMDBudgetCommentary', 'Budget Commentary'),
        ],
    },
    {
        id: 'schedule', title: 'Summary Project Schedule',
        hint: 'Start, Finish and Duration come from the L2 green project bar. The table lists this project\'s Tasks and Milestones tagged "Key Deliverables" in the Show In field.',
        items: [
            item('tbStart', 'Expected Start', 'ro', 'fact'),
            item('tbFinish', 'Expected Finish', 'ro', 'fact'),
            item('expectedDuration', 'Expected Duration', 'ro', 'calc'),
            table('deliverables'),
            text('tbMDScheduleCommentary', 'Schedule Commentary'),
        ],
    },
    {
        id: 'risks', title: 'High-Level Risks',
        hint: 'Risk Strategy is the text for this project. Below it are this project\'s Risks tagged "Key Risks" in the Show In field.',
        items: [
            rich('tbMDRiskResponseStrategy', 'Risk Strategy'),
            table('risks'),
        ],
    },
    {
        id: 'benefits', title: 'Expected Benefits & Value', items: [
            rich('tbMDExpectedBenefits', 'Expected Benefits'),
            fact('tbMDBenefitRealizationDate', 'Benefit Realization Date'),
            rich('tbMDValueProposition', 'Value Proposition'),
        ],
    },
    {
        id: 'constraints', title: 'Constraints & Assumptions', items: [
            rich('tbMDConstraintsAssumptions', 'Constraints & Assumptions'),
        ],
    },
    {
        id: 'stakeholders', title: 'Key Stakeholders', items: [
            rich('tbMDStakeholderDescription', 'Stakeholder Description'),
            table('resources'),
            text('tbMDResourceCommentary', 'Resource Commentary'),
        ],
    },
    {
        id: 'success', title: 'Measurable Objectives & Success Criteria', items: [
            rich('tbMDSuccessCriteria', 'Success Criteria'),
            rich('tbMDKeyProjectMetrics', 'Key Project Metrics'),
        ],
    },
    {
        id: 'financial', title: 'Financial Analysis', items: [
            pick('tbMDNetPresentValue', 'Net Present Value', 'Net Present Value'),
            pick('tbMDInternalRateOfReturn', 'Internal Rate of Return', 'Internal Rate of Return'),
            pick('tbMDPaybackPeriod', 'Payback Period', 'Payback Period'),
            pick('tbMDBenefitCostRatio', 'Benefit/Cost Ratio', 'Benefit Cost Ratio'),
            fact('tbMDEconomicValueAdded', 'Economic Value Added'),
            people('tbMDBusinessOwner', 'Business Owner', 'Business Owner'),
            people('tbMDBusinessAdvisor', 'Business Advisor', 'Business Advisor'),
            pick('tbMDPrimaryLineOfBusiness', 'Primary Line of Business', 'Primary LOB'),
            rich('tbMDCostBenefitAnalysis', 'Cost Benefit Analysis'),
            text('tbMDFinancialCommentary', 'Financial Commentary'),
        ],
    },
    {
        id: 'strategic', title: 'Strategic Analysis and Decisions', items: [
            pick('tbMDInvestmentCategory', 'Investment Category', 'Investment Category'),
            pick('tbMDInvestmentInitiative', 'Investment Initiative', 'Investment Initiative'),
            pick('tbMDInvestmentObjective', 'Investment Objective', 'Investment Objective'),
            pick('tbMDInvestmentStrategy', 'Investment Strategy', 'Investment Strategy'),
            item('tbMDDecisionStrategic', 'Strategic Decision (set by system)', 'ro', 'fact'),
            rich('tbMDDecisionsRequired', 'Decisions Required'),
        ],
    },
    {
        id: 'sponsor', title: 'Sponsor & Authority', items: [
            fact('tbMDExSponsor', 'Executive Sponsor'),
            pick('tbMDSponsoringDepartment', 'Sponsoring Department', 'Sponsoring Department'),
            pick('tbMDSeniorLevelCommitment', 'Sr. Level / Executive Commitment', 'Executive Commitment'),
        ],
    },
    {
        id: 'signoff', title: 'Charter Authorization & Sign-off', items: [
            people('tbMDPrimaryContact', 'Primary Contact', 'Primary Contact'),
            fact('tbMDContactNumber', 'Contact Info'),
            people('tbMDCharterApprovedBy', 'Charter Approved By', 'Charter Approved By'),
            fact('tbMDCharterDateApproved', 'Date Approved'),
            fact('tbMDVersion', 'Version'),
            text('tbMDWrittenBy', 'Writers/Contributors'),
        ],
    },
];

// Tagged-row tables the Charter Brief does not pull in (Resource Requirements stays).
export const BRIEF_SKIP_TABLES = ['risks', 'deliverables'];

export const isTable = (it) => !!it.table;

// Every field the charter reads, for tests and for AI Do's field hints.
export function charterFields() {
    const out = new Set();
    for (const it of CHARTER_HEADER) out.add(it.field);
    for (const s of CHARTER_SECTIONS) for (const it of s.items) if (!isTable(it)) out.add(it.field);
    out.delete('expectedDuration');
    return [...out];
}
