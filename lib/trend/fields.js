// Project trends: the fields a trend snapshot captures (Jim, 15 Dec 2026).
// Same file in tbrunp scripts/config/trendFields.js and helpapp lib/trend/fields.js. Pure: no imports.
// Change both together and raise TREND_FIELD_VERSION, which is stored on every snapshot.
// TREND_MD_FIELDS and TREND_MD_NUMBER_FIELDS are copies of tbrunp BASELINE_MD_FIELDS and
// BASELINE_MD_NUMBER_FIELDS (scripts/config/columnConfig.js); tbrunp tests/trendFields.test.mjs checks they match.
// Design: tbcdn markdown/Design Docs/Project Trends tbtrend Design and Plan.md.

export const TREND_FIELD_VERSION = 1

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

// Metadata charted often: a column of its own in fact_bar_snapshot. Health columns also get a `_score`.
export const TREND_CHARTED_MD = Object.freeze([
    ['tbMDStatus', 'status', 'text'], ['tbMDStage', 'stage', 'text'], ['tbMDPhase', 'phase', 'text'],
    ['tbMDPriority', 'priority', 'text'], ['tbMDScore', 'risk_score', 'number'],
    ['tbMDHealthOverall', 'health_overall', 'health'], ['tbMDHealthScope', 'health_scope', 'health'],
    ['tbMDHealthCost', 'health_cost', 'health'], ['tbMDHealthIssues', 'health_issues', 'health'],
    ['tbMDHealthRisk', 'health_risk', 'health'], ['tbMDHealthSchedule', 'health_schedule', 'health'],
    ['tbMDHealthHours', 'health_hours', 'health'],
])

// Health picklist values (tbTags groups Health Overall, Health Scope...) -> score. Not Assessed or empty = null.
export const HEALTH_SCORES = Object.freeze({ green: 3, yellow: 2, amber: 2, red: 1 })

// Copy of BASELINE_MD_FIELDS: every metadata field a snapshot keeps. Those not in TREND_CHARTED_MD become
// fact_bar_metadata rows (non-empty values only).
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

// Copy of BASELINE_MD_NUMBER_FIELDS: metadata that is a number (value_number is set for these).
export const TREND_MD_NUMBER_FIELDS = Object.freeze([
    'tbMDPriorityStrategic', 'tbMDCostbarsScore', 'tbMDFinancialScore', 'tbMDEconomicValueAdded', 'tbMDSunkCosts',
    'tbMDOpportunityCost', 'tbMDWeighting', 'tbMDScore', 'tbPASOverallFeasibilityScore', 'tbPASComplexityScore',
    'tbPASRiskScore', 'tbPASPoliticalRiskScore', 'tbPASScaleScore', 'tbPASTechnologyScore', 'tbPASFamiliarityScore',
    'tbPASDependencyScore', 'tbPASRegulatoryScore', 'tbPASMarketScore', 'tbMDDefectCount',
])
