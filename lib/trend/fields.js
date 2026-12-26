// Project trends: the fields a trend snapshot captures (Jim, 15 Dec 2026).
// Same file in tbrunp scripts/config/trendFields.js and helpapp lib/trend/fields.js. Pure: no imports.
// Change both together and raise TREND_FIELD_VERSION, which is stored on every snapshot.
// TREND_MD_FIELDS and TREND_MD_NUMBER_FIELDS are copies of tbrunp BASELINE_MD_FIELDS and
// BASELINE_MD_NUMBER_FIELDS (scripts/config/columnConfig.js); tbrunp tests/trendFields.test.mjs checks they match.
// Design: tbcdn markdown/Design Docs/Project Trends tbtrend Design and Plan.md.

export const TREND_FIELD_VERSION = 5   // 2: source-named columns, wide metadata; 3: baseline history per Project;
                                       // 4: projects keyed by Project Number (Jim, 16 Dec 2026);
                                       // 5: the Project Finish milestone on each Project row (Jim, 17 Dec 2026)
export const TREND_MIN_FIELD_VERSION = 4   // the oldest layout the readers (Excel, Earned Value) still take

// A project's trend history follows its Project Number (tbMDProjectNumber, the PMO's number, e.g. PNX001), not the
// pubset (Jim, 16 Dec 2026). Behind the scenes the key is Customer ID + Project Number. Numbers are compared trimmed
// and in upper case. A project with no number, or with a number used twice in one pubset, is not captured.
export const PROJECT_NUMBER_MAX = 40

/** 'pnx001 ' -> 'PNX001'; '' when empty. Inner spaces are kept (one space). */
export function normalizeProjectNumber(v) {
    return String(v ?? '').trim().replace(/\s+/g, ' ').toUpperCase().slice(0, PROJECT_NUMBER_MAX)
}

/**
 * The capture rule for the Projects of one pubset.
 * @param {{ tbId: string, name: string, number: string }[]} projects
 * @returns {{ ok: object[], skipped: object[] }} each with `number` normalised; skipped have `reason` 'missing' | 'duplicate'
 */
export function checkProjectNumbers(projects = []) {
    const list = (projects || []).map(p => ({ ...p, number: normalizeProjectNumber(p?.number) }))
    const count = new Map()
    for (const p of list) if (p.number) count.set(p.number, (count.get(p.number) || 0) + 1)
    const ok = []
    const skipped = []
    for (const p of list) {
        if (!p.number) skipped.push({ ...p, reason: 'missing' })
        else if (count.get(p.number) > 1) skipped.push({ ...p, reason: 'duplicate' })
        else ok.push(p)
    }
    return { ok, skipped }
}

// The Project Finish milestone (Jim, 17 and 26 Dec 2026): every trended Project has a milestone (tbType) whose name holds
// "finish" and "project" / "proj" or "contract" / "cont", in any order (Project Finish, Proj Finish MS Cont, ...), in the
// baseline. Its date does not matter: before, on or after the Project bar's finish. It moves like any milestone. A Publish with Trend ticked stops while a Project has none or it is not baselined. Its date is the
// milestone's start, as everywhere in the app. Several match: the latest is the one.

/** 'Project Finish', 'Contract finish date', 'Finish of project', 'Proj Finish MS Cont' -> true ('Content finish' is not). */
export const isFinishMilestoneName = (name) => {
    const s = String(name ?? '')
    return /finish/i.test(s) && /project|contract|(^|[^a-z])(proj|cont)(?![a-z])/i.test(s)
}

/** '01.01.03.00.00' -> '01.01.03' (a bar's place; an ancestor's place is a prefix of it). */
export const hierarchyPlace = (order) => String(order ?? '').split('.').filter(Boolean).join('.').replace(/(\.00)+$/, '')

/**
 * Is this bar anywhere under the Project? By the parent link, as the baseline does: tbHierarchyOrder is only right after a
 * recalculation, so a milestone just dragged onto the Project still has its old place (Jim, 26 Dec 2026). The place is
 * read only when the bar's parent is not known.
 */
export function isUnderProject(bar, project, byId) {
    if (byId.has(String(bar?.parent ?? ''))) {
        let b = bar
        for (let i = 0; b && i < 20; i++) {   // the limit guards a hierarchy that loops
            if (String(b.parent ?? '') === String(project.tbId)) return true
            b = byId.get(String(b.parent ?? ''))
        }
        return false
    }
    const at = hierarchyPlace(project.order)
    return !!at && hierarchyPlace(bar?.order).startsWith(`${at}.`)
}

/**
 * The Project Finish milestone of one Project.
 * @param {{ tbId: string, order: string }} project the Project (order = its tbHierarchyOrder)
 * @param {{ tbId: string, name: string, type: string, parent: string, order: string, date: string, finish: string, baselined: boolean }[]} bars
 *        every bar of the workbook (risks, issues and CRs left out); parent = tbSelfKey2, date = start, finish = finish, both 'YYYY-MM-DD'
 *        (or any text that sorts the same way)
 * @returns {{ milestone: object|null, problem: ''|'missing'|'not-baselined', later: object[] }}
 *          later = bars of the Project that finish after the milestone's date
 */
export function findFinishMilestone(project, bars = []) {
    const byId = new Map((bars || []).map(b => [String(b?.tbId), b]))
    const mine = (bars || []).filter(b => b && isUnderProject(b, project, byId))
    const found = mine.filter(b => String(b.type || '').toLowerCase() === 'milestone' && isFinishMilestoneName(b.name))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    const milestone = found[0] || null
    if (!milestone) return { milestone: null, problem: 'missing', later: [] }
    const end = (b) => (String(b.type || '').toLowerCase() === 'milestone' ? b.date : b.finish)   // a milestone's date is its start
    const later = milestone.date ? mine.filter(b => b !== milestone && end(b) && end(b) > milestone.date) : []
    return { milestone, problem: milestone.baselined ? '' : 'not-baselined', later }
}

/** The snapshot's `project_numbers` text, searched with $contains: '|PNX001|PNX002|' ('' when none). */
export const projectNumbersKey = (numbers = []) => (numbers.length ? `|${numbers.join('|')}|` : '')

// The active baseline's header on each Project row (field version 3), from the Project's BL01 row in the published
// tbbaseline store. [source field, column, kind].
export const TREND_BASELINE_HEADER = Object.freeze([
    ['blTakenOn', 'baseline_taken_on', 'date'], ['blTakenBy', 'baseline_taken_by', 'text'], ['blNote', 'baseline_note', 'text'],
])
// Each Project row also carries `baselines`: one small row per slot (BL01 active, BL02 and up earlier), field version 3:
// { slot, taken_on, taken_by, note, start, finish, hours, cost }. At most TREND_BASELINE_SLOTS_KEPT slots.
export const TREND_BASELINE_SLOTS_KEPT = 10

// [source field, column in fact_bar_snapshot, kind]. Sources: the pubset's tb (tbTimebars) store, and for bl* the
// active baseline (BL01) values in its tbmdjoined store. kind: date -> 'YYYY-MM-DD' or null; number -> a number
// (empty = 0); baseline numbers stay null when the bar has no baseline.
export const TREND_BAR_COLUMNS = Object.freeze([
    ['tbStart', 'forecast_start', 'date'], ['tbFinish', 'forecast_finish', 'date'],
    ['tbAStart', 'actual_start', 'date'], ['tbAFinish', 'actual_finish', 'date'],
    ['tbDuration', 'duration_days', 'number'], ['tbRemainingDuration', 'remaining_days', 'number'],
    ['tbPercentComplete', 'percent_complete', 'number'],
    ['tbWork', 'work_hours', 'number'], ['tbAWork', 'actual_hours', 'number'],
    ['tbWorkRemaining', 'remaining_hours', 'number'], ['tbBudgetHours', 'budget_hours', 'number'],
    ['tbCost', 'cost', 'number'], ['tbACost', 'actual_cost', 'number'],
    ['tbCostRemaining', 'remaining_cost', 'number'], ['tbBudgetCost', 'budget_cost', 'number'],
])

export const TREND_BASELINE_COLUMNS = Object.freeze([
    ['blStart', 'baseline_start', 'date'], ['blFinish', 'baseline_finish', 'date'],
    ['blWork', 'baseline_hours', 'baseline'], ['blCost', 'baseline_cost', 'baseline'],
])

// Column names follow the source field (Jim, 16 Dec 2026): drop the tbMD / tb prefix (tbPAS -> pas_), then
// snake_case. tbMDSeniorLevelCommitment -> senior_level_commitment, tbPASComplexityScore -> pas_complexity_score.
export function trendColumnName(field) {
    return String(field)
        .replace(/^(tbPAS|tbMD|tb)/, m => (m === 'tbPAS' ? 'Pas' : ''))   // one prefix only: tbMDtbLastModified -> tb_last_modified
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
        .toLowerCase()
}

// Metadata on every bar (and project row). [source field in tbmdjoined, column, kind]. kind: text; score -> the
// health picklist as 3 / 2 / 1 (Green / Yellow / Red), null when Not Assessed or empty.
export const TREND_BAR_MD = Object.freeze([
    ['tbMDPM', 'project_manager', 'text'], ['tbMDEscalationLevel', 'escalation_level', 'text'],
    ['tbMDStatus', 'status', 'text'], ['tbMDStage', 'stage', 'text'], ['tbMDPhase', 'phase', 'text'],
    ['tbMDPriority', 'priority', 'text'], ['tbMDHealth', 'health_schedule_status', 'text'],
    ['tbMDHealthOverall', 'health_overall_score', 'score'], ['tbMDHealthScope', 'health_scope_score', 'score'],
    ['tbMDHealthCost', 'health_cost_score', 'score'], ['tbMDHealthIssues', 'health_issues_score', 'score'],
    ['tbMDHealthRisk', 'health_risk_score', 'score'], ['tbMDHealthSchedule', 'health_schedule_score', 'score'],
    ['tbMDHealthHours', 'health_hours_score', 'score'],
])

// tbMDScore scores risks, and risks are not in snapshots: left out everywhere (Jim, 16 Dec 2026).
export const TREND_LEFT_OUT = Object.freeze(['tbMDScore'])

// Metadata on project rows only: these four, then every BASELINE_MD_NUMBER_FIELDS field as a number.
export const TREND_PROJECT_MD = Object.freeze([
    ['tbMDRiskVsSizeAndComplexity', 'risk_vs_size_and_complexity', 'text'],
    ['tbMDExSponsor', 'executive_sponsor', 'text'],
    ['tbMDSeniorLevelCommitment', 'senior_level_commitment', 'text'],
    ['tbMDProduct', 'product', 'text'],
])

// Health picklist values (tbTags groups Health Overall, Health Scope...) -> score. Not Assessed or empty = null.
export const HEALTH_SCORES = Object.freeze({ green: 3, yellow: 2, amber: 2, red: 1 })

// Copy of BASELINE_MD_FIELDS. The wide metadata (TREND_METADATA_FIELDS, below) is this list without tbPAS* and
// without every field that already has a column on bars or project rows.
export const TREND_MD_FIELDS = Object.freeze([
    'tbMDStatus', 'tbMDProduct', 'tbMDHealth', 'tbMDPriority', 'tbMDState', 'tbMDStage', 'tbMDPhase', 'tbMDCategory',
    'tbMDGate', 'tbMDIssueCategory', 'tbMDEscalationLevel', 'tbMDProjectNumber', 'tbMDPM', 'tbMDExSponsor',
    'tbMDPrimaryContact', 'tbMDDepartment', 'tbMDHealthOverall', 'tbMDHealthScope', 'tbMDHealthCost',
    'tbMDHealthIssues', 'tbMDHealthRisk', 'tbMDHealthSchedule', 'tbMDHealthHours', 'tbMDProjectType',
    'tbMDRiskVsSizeAndComplexity', 'tbMDROMEstimate', 'tbMDEstimationClass', 'tbMDSize', 'tbMDSeniorLevelCommitment',
    'tbMDInvestmentCategory', 'tbMDInvestmentInitiative', 'tbMDInvestmentObjective', 'tbMDInvestmentStrategy',
    'tbMDYesNoSelector', 'tbMDPriorityStrategic', 'tbMDCostbarsScore', 'tbMDFinancialScore', 'tbMDDecisionStrategic',
    'tbMDPrimaryLineOfBusiness', 'tbMDSponsoringDepartment', 'tbMDContact', 'tbMDContactNumber',
    'tbMDResponsibleTeam', 'tbMDBusinessAdvisor', 'tbMDDeliveryManager', 'tbMDOrgManager', 'tbMDBenefitCostRatio',
    'tbMDEconomicValueAdded', 'tbMDInternalRateOfReturn', 'tbMDSunkCosts', 'tbMDNetPresentValue',
    'tbMDOpportunityCost', 'tbMDPaybackPeriod', 'tbMDBusinessOwner', 'tbMDWrittenBy', 'tbMDVersion',
    'tbMDCharterDateApproved', 'tbMDWBS', 'tbMDWeighting', 'tbMDLocation', 'tbMDResID', 'tbMDPrimarySkill',
    'tbMDPrimaryRole', 'tbMDResponsibility', 'tbMDExtSystemID1', 'tbMDStageApprover', 'tbMDRefID',
    'tbMDtbLastModified', 'tbMDCustomerID', 'tbMDContractNumber', 'tbMDSeverity', 'tbMDProbability', 'tbMDImpact',
    'tbMDScore', 'tbMDRiskCategory', 'tbPASTeamSize', 'tbPASStakeholderCount', 'tbPASTechnologyNovelty',
    'tbPASTeamTechExperience', 'tbPASProjectSimilarity', 'tbPASDomainExperience', 'tbPASExternalIntegrations',
    'tbPASVendorDependencies', 'tbPASCrossTeamCollaboration', 'tbPASRegulatoryApprovals', 'tbPASMarketTiming',
    'tbPASProjectType', 'tbPASOverallFeasibilityScore', 'tbPASComplexityScore', 'tbPASRiskScore',
    'tbPASPoliticalRiskScore', 'tbPASScaleScore', 'tbPASTechnologyScore', 'tbPASFamiliarityScore',
    'tbPASDependencyScore', 'tbPASRegulatoryScore', 'tbPASMarketScore', 'tbPASAssessmentVersion', 'tbPASStatus',
    'tbPASApprovalRequired', 'tbPASAssessmentDate', 'tbPASAssessorName', 'tbMDHierarchy', 'tbMDCategoryCR',
    'tbMDCategoryTask', 'tbMDStatusTask', 'tbMDStageRIC', 'tbMDStateRIC', 'tbMDStatusRIC', 'tbMDClientName',
    'tbMDVendorName', 'tbMDPurchaseOrderNumber', 'tbMDBillingType', 'tbMDCostCenter', 'tbMDFundingSource',
    'tbMDBudgetFiscalYear', 'tbMDCurrencyCode', 'tbMDBenefitOwner', 'tbMDBenefitRealizationDate', 'tbMDBenefitType',
    'tbMDValueStream', 'tbMDCharterApprovedBy', 'tbMDBaselineApprovedDate', 'tbMDChangeRequestNumber',
    'tbMDActualCloseDate', 'tbMDStatusSummary', 'tbMDEscalationOwner', 'tbMDBlockedReason', 'tbMDBlockedSince',
    'tbMDProductOwner', 'tbMDDefectCount', 'tbMDWbsDescription', 'tbMDLastModified',
])

// Copy of BASELINE_MD_NUMBER_FIELDS: numbers; on project rows (without TREND_LEFT_OUT), not in the metadata.
export const TREND_MD_NUMBER_FIELDS = Object.freeze([
    'tbMDPriorityStrategic', 'tbMDCostbarsScore', 'tbMDFinancialScore', 'tbMDEconomicValueAdded', 'tbMDSunkCosts',
    'tbMDOpportunityCost', 'tbMDWeighting', 'tbMDScore', 'tbPASOverallFeasibilityScore', 'tbPASComplexityScore',
    'tbPASRiskScore', 'tbPASPoliticalRiskScore', 'tbPASScaleScore', 'tbPASTechnologyScore', 'tbPASFamiliarityScore',
    'tbPASDependencyScore', 'tbPASRegulatoryScore', 'tbPASMarketScore', 'tbMDDefectCount',
])

// Project-row number columns: [source, column, 'number'].
export const TREND_PROJECT_NUMBER_MD = Object.freeze(TREND_MD_NUMBER_FIELDS
    .filter(f => !TREND_LEFT_OUT.includes(f)).map(f => Object.freeze([f, trendColumnName(f), 'number'])))

// The wide metadata: one column per field, always all of them (empty when the bar has none).
const ON_ROWS = new Set(['tbMDProjectNumber', ...TREND_LEFT_OUT, ...TREND_MD_NUMBER_FIELDS,
    ...TREND_BAR_MD.map(([f]) => f), ...TREND_PROJECT_MD.map(([f]) => f)])
export const TREND_METADATA_FIELDS = Object.freeze(TREND_MD_FIELDS
    .filter(f => !f.startsWith('tbPAS') && !ON_ROWS.has(f))
    .map(f => Object.freeze([f, trendColumnName(f)])))
