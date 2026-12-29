// Copy of tbrunp scripts/config/columnConfig.js. Change both, tests/report-engines.mjs compares them.

export const defaultFields = {
    tbID: { title: 'ID', width: '20px' },
    //tbL2: { title: 'Project Name', width: '100px' },
    tbName: { title: 'Name', width: '250px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbStart: { title: 'Start', width: '150px' },
    tbFinish: { title: 'Finish', width: '150px' },
    tbAStart: { title: 'A Start', width: '100px' },
    tbAFinish: { title: 'A Finish', width: '100px' },
    tbDuration: { title: 'Dur', width: '100px' },
    tbRemainingDuration: { title: 'Rem. Dur.', width: '150x' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbWork: { title: 'Hours', width: '50px' },
    tbAWork: { title: 'A Hours', width: '50px' },
    tbWorkRemaining: { title: 'Hours Rem.', width: '150x' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDCategory: { title: 'Category', width: '100px' },
    tbMDProjectNumber: { title: 'Project Number', width: '100px' },
    tbMDPM: { title: 'PM', width: '100px' },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbMDShowIn: { title: "Show In Report", width: "300px" },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbSelfKey2: { title: "Parent", width: "20px" },
    tbType: { title: 'Type', width: '50px' },
    tbSubType: { title: "Sub Type", width: "50px" },
};

export const portfolioMetaData = {
    tbID: { title: 'ID', width: '20px' },
    tbType: { title: 'Type', width: '50px' },
    tbName: { title: 'Name', width: '250px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbSelfKey2: { title: "Parent", width: "20px" },
    tbSubType: { title: "Sub Type", width: "50px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDPM: { title: 'PM', width: '100px' },
    tbMDExSponsor: { title: 'Ex Sponsor', width: '100px' },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDProjectNumber: { title: 'Project Number', width: '100px' },
    tbMDProduct: { title: 'Product', width: '100px' },
    tbMDCustomerID: { title: "Customer ID", width: "75px" },
    tbMDWBS: { title: "WBS No", width: "50" },
    tbMDWbsDescription: { title: "Wbs Description", width: "175px" },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbMDEscalationOwner: { title: "Escalation Owner", width: "200px" },
    tbMDPhase: { title: 'Phase', width: '100px' },
    tbMDState: { title: 'State', width: '100px' },
    tbMDStage: { title: 'Stage', width: '100px' },
    tbMDStageApprover: { title: "Stage Approver", width: "75px" },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDCategory: { title: 'Category', width: '100px' },
    tbMDBaselineApprovedDate: { title: "Baseline Approved Date", width: "175px" },
    tbMDDependsOnProject: { title: "Depends On Project", width: "175px" },
    tbMDBlockedReason: { title: "Blocked Reason", width: "200px" },
    tbMDBlockedSince: { title: "Blocked Since", width: "175px" },
    tbMDClosureReason: { title: "Closure Reason", width: "175px" },
    tbMDActualCloseDate: { title: "Actual Close Date", width: "175px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "275px" },
    tbMDStatusSummary: { title: "Status Summary", width: "300px" },
    tbMDLessonsLearned: { title: "Lessons Learned", width: "300px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },
    tbMDGate: { title: 'Gate', width: '100px' },
    tbMDPrimaryContact: { title: 'Primary Contact', width: '100px' },
    tbMDDepartment: { title: 'Department', width: '100px' },
    tbMDHealthOverall: { title: "Health Overall", width: "75px" },
    tbMDHealthScope: { title: "Health Scope", width: "75px" },
    tbMDHealthCost: { title: "Health Cost", width: "75px" },
    tbMDHealthIssues: { title: "Health Issues", width: "75px" },
    tbMDHealthRisk: { title: "Health Risk", width: "75px" },
    tbMDHealthSchedule: { title: "Health Schedule", width: "75px" },
    tbMDHealthHours: { title: "Health Hours", width: "75px" },
    tbMDSortOrder: { title: "Sort Order", width: "75px" },
    tbMDtbLastModified: { title: "tb Last Modified", width: "75px" },
    tbMDNameShort: { title: 'Name Short', width: '100px' },
    tbMDDefectCount: { title: "Open Defect Count", width: "175px" },
    tbMDNotesProject: { title: "Notes Project", width: "275px" },
    tbMDNotes: { title: "Notes", width: "275px" },
    tbMDInvestmentCategory: { title: 'Investment Category', width: '120px' },
    tbMDInvestmentInitiative: { title: 'Investment Initiative', width: '120px' },
    tbMDInvestmentObjective: { title: 'Investment Objective', width: '120px' },
    tbMDInvestmentStrategy: { title: 'Investment Strategy', width: '120px' },
    tbMDYesNoSelector: { title: 'Selected YN', width: '100px' },
    tbMDPriorityStrategic: { title: 'SV Score', width: '50' },
    tbMDCostbarsScore: { title: 'AE Score', width: '50' },
    tbMDFinancialScore: { title: 'Financial Score', width: '50' },
    tbMDDecisionStrategic: { title: 'Decision (By system)', width: '100px' },
    tbMDDecisionNotes: { title: 'Decision Results', width: '350px' },
    tbMDBenefitCostRatio: { title: 'BCR.', width: '150px' },
    tbMDEconomicValueAdded: { title: 'EVA', width: '150px' },
    tbMDInternalRateOfReturn: { title: 'IRR', width: '150px' },
    tbMDSunkCosts: { title: 'Sunk Costs', width: '150px' },
    tbMDNetPresentValue: { title: 'NPV', width: '150px' },
    tbMDOpportunityCost: { title: 'Opp. Cost.', width: '150px' },
    tbMDPaybackPeriod: { title: 'Payback P.', width: '150px' },
    tbMDBenefitOwner: { title: "Benefit Owner", width: "175px" },
    tbMDBenefitRealizationDate: { title: "Benefit Realisation Date", width: "175px" },
    tbMDBenefitType: { title: "Benefit Type", width: "175px" },
    tbMDValueStream: { title: "Value Stream", width: "200px" },
};;;

export const projectsMetaData = {
    tbID: { title: 'ID', width: '20px' },
    tbType: { title: 'Type', width: '50px' },
    tbName: { title: 'Name', width: '250px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbSelfKey2: { title: "Parent", width: "20px" },
    tbSubType: { title: "Sub Type", width: "50px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDPM: { title: 'PM', width: '100px' },
    tbMDExSponsor: { title: 'Ex Sponsor', width: '100px' },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDProjectNumber: { title: 'Project Number', width: '100px' },
    tbMDProduct: { title: 'Product', width: '100px' },
    tbMDCustomerID: { title: "Customer ID", width: "75px" },
    tbMDWBS: { title: "WBS No", width: "50" },
    tbMDWbsDescription: { title: "Wbs Description", width: "175px" },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbMDEscalationOwner: { title: "Escalation Owner", width: "200px" },
    tbMDPhase: { title: 'Phase', width: '100px' },
    tbMDState: { title: 'State', width: '100px' },
    tbMDStage: { title: 'Stage', width: '100px' },
    tbMDStageApprover: { title: "Stage Approver", width: "75px" },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDCategory: { title: 'Category', width: '100px' },
    tbMDBaselineApprovedDate: { title: "Baseline Approved Date", width: "175px" },
    tbMDDependsOnProject: { title: "Depends On Project", width: "175px" },
    tbMDBlockedReason: { title: "Blocked Reason", width: "200px" },
    tbMDBlockedSince: { title: "Blocked Since", width: "175px" },
    tbMDClosureReason: { title: "Closure Reason", width: "175px" },
    tbMDActualCloseDate: { title: "Actual Close Date", width: "175px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "275px" },
    tbMDStatusSummary: { title: "Status Summary", width: "300px" },
    tbMDLessonsLearned: { title: "Lessons Learned", width: "300px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },
    tbMDGate: { title: 'Gate', width: '100px' },
    tbMDPrimaryContact: { title: 'Primary Contact', width: '100px' },
    tbMDDepartment: { title: 'Department', width: '100px' },
    tbMDHealthOverall: { title: "Health Overall", width: "75px" },
    tbMDHealthScope: { title: "Health Scope", width: "75px" },
    tbMDHealthCost: { title: "Health Cost", width: "75px" },
    tbMDHealthIssues: { title: "Health Issues", width: "75px" },
    tbMDHealthRisk: { title: "Health Risk", width: "75px" },
    tbMDHealthSchedule: { title: "Health Schedule", width: "75px" },
    tbMDHealthHours: { title: "Health Hours", width: "75px" },
    tbMDSortOrder: { title: "Sort Order", width: "75px" },
    tbMDtbLastModified: { title: "tb Last Modified", width: "75px" },
    tbMDNameShort: { title: 'Name Short', width: '100px' },
    tbMDDefectCount: { title: "Open Defect Count", width: "175px" },
    tbMDNotesProject: { title: "Notes Project", width: "275px" },
    tbMDNotes: { title: "Notes", width: "275px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDProjectType: { title: 'Initiative Type', width: '100px' },
    tbMDRiskVsSizeAndComplexity: { title: 'Risk Vs Size And Complexity', width: '100px' },
    tbMDROMEstimate: { title: 'Budget Estimate', width: '100px' },
    tbMDEstimationClass: { title: 'Estimation Class', width: '100px' },
    tbMDSize: { title: 'Size', width: '100px' },
    tbMDWeighting: { title: 'Weighting', width: '100px' },
};;;;

export const subProjectsMetaData = {
    tbID: { title: 'ID', width: '20px' },
    tbType: { title: 'Type', width: '50px' },
    tbName: { title: 'Name', width: '250px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbSelfKey2: { title: "Parent", width: "20px" },
    tbSubType: { title: "Sub Type", width: "50px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDPM: { title: 'PM', width: '100px' },
    tbMDExSponsor: { title: 'Ex Sponsor', width: '100px' },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDProjectNumber: { title: 'Project Number', width: '100px' },
    tbMDProduct: { title: 'Product', width: '100px' },
    tbMDCustomerID: { title: "Customer ID", width: "75px" },
    tbMDWBS: { title: "WBS No", width: "50" },
    tbMDWbsDescription: { title: "Wbs Description", width: "175px" },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbMDEscalationOwner: { title: "Escalation Owner", width: "200px" },
    tbMDPhase: { title: 'Phase', width: '100px' },
    tbMDState: { title: 'State', width: '100px' },
    tbMDStage: { title: 'Stage', width: '100px' },
    tbMDStageApprover: { title: "Stage Approver", width: "75px" },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDCategory: { title: 'Category', width: '100px' },
    tbMDBaselineApprovedDate: { title: "Baseline Approved Date", width: "175px" },
    tbMDDependsOnProject: { title: "Depends On Project", width: "175px" },
    tbMDBlockedReason: { title: "Blocked Reason", width: "200px" },
    tbMDBlockedSince: { title: "Blocked Since", width: "175px" },
    tbMDClosureReason: { title: "Closure Reason", width: "175px" },
    tbMDActualCloseDate: { title: "Actual Close Date", width: "175px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "275px" },
    tbMDStatusSummary: { title: "Status Summary", width: "300px" },
    tbMDLessonsLearned: { title: "Lessons Learned", width: "300px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },
    tbMDGate: { title: 'Gate', width: '100px' },
    tbMDPrimaryContact: { title: 'Primary Contact', width: '100px' },
    tbMDDepartment: { title: 'Department', width: '100px' },
    tbMDHealthOverall: { title: "Health Overall", width: "75px" },
    tbMDHealthScope: { title: "Health Scope", width: "75px" },
    tbMDHealthCost: { title: "Health Cost", width: "75px" },
    tbMDHealthIssues: { title: "Health Issues", width: "75px" },
    tbMDHealthRisk: { title: "Health Risk", width: "75px" },
    tbMDHealthSchedule: { title: "Health Schedule", width: "75px" },
    tbMDHealthHours: { title: "Health Hours", width: "75px" },
    tbMDSortOrder: { title: "Sort Order", width: "75px" },
    tbMDtbLastModified: { title: "tb Last Modified", width: "75px" },
    tbMDNameShort: { title: 'Name Short', width: '100px' },
    tbMDDefectCount: { title: "Open Defect Count", width: "175px" },
    tbMDNotesProject: { title: "Notes Project", width: "275px" },
    tbMDNotes: { title: "Notes", width: "275px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDProjectType: { title: 'Initiative Type', width: '100px' },
    tbMDRiskVsSizeAndComplexity: { title: 'Risk Vs Size And Complexity', width: '100px' },
    tbMDROMEstimate: { title: 'Budget Estimate', width: '100px' },
    tbMDEstimationClass: { title: 'Estimation Class', width: '100px' },
    tbMDSize: { title: 'Size', width: '100px' },
    tbMDWeighting: { title: 'Weighting', width: '100px' },
};;;;

export const tasksMetaData = {
    tbID: { title: 'ID', width: '20px' },
    tbType: { title: 'Type', width: '50px' },
    tbName: { title: 'Name', width: '250px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbSelfKey2: { title: "Parent", width: "20px" },
    tbSubType: { title: "Sub Type", width: "50px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDPM: { title: 'PM', width: '100px' },
    tbMDExSponsor: { title: 'Ex Sponsor', width: '100px' },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDProjectNumber: { title: 'Project Number', width: '100px' },
    tbMDProduct: { title: 'Product', width: '100px' },
    tbMDCustomerID: { title: "Customer ID", width: "75px" },
    tbMDWBS: { title: "WBS No", width: "50" },
    tbMDWbsDescription: { title: "Wbs Description", width: "175px" },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbMDEscalationOwner: { title: "Escalation Owner", width: "200px" },
    tbMDPhase: { title: 'Phase', width: '100px' },
    tbMDState: { title: 'State', width: '100px' },
    tbMDStage: { title: 'Stage', width: '100px' },
    tbMDStageApprover: { title: "Stage Approver", width: "75px" },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDCategory: { title: 'Category', width: '100px' },
    tbMDBaselineApprovedDate: { title: "Baseline Approved Date", width: "175px" },
    tbMDDependsOnProject: { title: "Depends On Project", width: "175px" },
    tbMDBlockedReason: { title: "Blocked Reason", width: "200px" },
    tbMDBlockedSince: { title: "Blocked Since", width: "175px" },
    tbMDClosureReason: { title: "Closure Reason", width: "175px" },
    tbMDActualCloseDate: { title: "Actual Close Date", width: "175px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "275px" },
    tbMDStatusSummary: { title: "Status Summary", width: "300px" },
    tbMDLessonsLearned: { title: "Lessons Learned", width: "300px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDProjectType: { title: 'Initiative Type', width: '100px' },
    tbMDRiskVsSizeAndComplexity: { title: 'Risk Vs Size And Complexity', width: '100px' },
    tbMDROMEstimate: { title: 'Budget Estimate', width: '100px' },
    tbMDEstimationClass: { title: 'Estimation Class', width: '100px' },
    tbMDSize: { title: 'Size', width: '100px' },
    tbMDWeighting: { title: 'Weighting', width: '100px' },
    tbMDSeverity: { title: "Severity", width: "110px" },
    tbMDContingency: { title: "Contingency", width: "175px" },
    tbMDMitigationPlan: { title: 'Mitigation Plan', width: '300px' },
    tbMDMitigationStatus: { title: 'Mitigation Status', width: '100' },
    tbMDProbability: { title: 'Risk Probability', width: '150px' },
    tbMDImpact: { title: 'Risk Impact', width: '150px' },
    tbMDRiskResponseStrategy: { title: 'Risk Response Strategy', width: '300px' },
    tbMDContingencyPlan: { title: 'Contingency Plan', width: '300px' },
    tbMDTriggerEvent: { title: 'Trigger Event', width: '300px' },
    tbMDEarlyWarningIndicators: { title: 'Early Warning Indicators', width: '300px' },
    tbMDScore: { title: 'Rsk Score', width: '150px' },
    tbMDIssueCategory: { title: "Issue Category", width: "175px" },
    tbMDRiskCategory: { title: "Risk Category", width: "175px" },
    tbMDCategoryCR: { title: "CR Category", width: "175px" },
    tbMDStageRIC: { title: "R&I Stage", width: "175px" },
    tbMDStateRIC: { title: "R&I State", width: "175px" },
    tbMDStatusRIC: { title: "R&I Status", width: "175px" },
    tbMDChangeRequestNumber: { title: "Change Request No.", width: "175px" },
    tbMDChangeImpactSummary: { title: "Change Impact Summary", width: "300px" },
};;;;

export const allocationsMetaData = {
    tbID: { title: 'ID', width: '20px' },
    tbType: { title: 'Type', width: '50px' },
    tbName: { title: 'Name', width: '250px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbExpHoursPerWeek: { title: "Exp Hours Per Week", width: "75px" },
    tbResCostCode: { title: "Res Cost Code", width: "75px" },
    tbResID: { title: "Res ID", width: "50px" },
    tbCalendar: { title: "Calendar", width: "75px" },
    tbPercentTimeOn: { title: "Percent Time On", width: "75px" },
    tbCostType: { title: "Cost Type", width: "75px" },
    tbPayRate: { title: "Pay Rate", width: "75px" },
    tbSchEngOverride: { title: "Sch Eng Override", width: "75px" },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbSelfKey2: { title: "Parent", width: "20px" },
    tbSubType: { title: "Sub Type", width: "50px" },
    tbMDPM: { title: 'PM', width: '100px' },
    tbMDExSponsor: { title: 'Ex Sponsor', width: '100px' },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDProjectNumber: { title: 'Project Number', width: '100px' },
    tbMDProduct: { title: 'Product', width: '100px' },
    tbMDCustomerID: { title: "Customer ID", width: "75px" },
    tbMDWBS: { title: "WBS No", width: "50" },
    tbMDWbsDescription: { title: "Wbs Description", width: "175px" },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDLocation: { title: "Location", width: "120px" },
    tbMDResID: { title: "ResID", width: "175px" },
    tbMDPrimarySkill: { title: "Primary Skill", width: "75px" },
    tbMDPrimaryRole: { title: "Primary Role", width: "75px" },
    tbMDResponsibility: { title: "Responsibility", width: "110px" },
};;;;

export const notesColumns = {
    tbMDDescription: { title: "Description.", width: "275px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "275px" },
    tbMDNotesProject: { title: "Notes Project", width: "275px" },
    tbMDNotes: { title: "Notes", width: "275px" },
    tbMDDecisionNotes: { title: 'Decision Results', width: '350px' },
    tbMDSyncNotes: { title: "Sync Notes", width: "175px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },
    tbMDChangeImpactSummary: { title: "Change Impact Summary", width: "300px" },
    tbMDStatusSummary: { title: "Status Summary", width: "300px" },
};

export const projectCharter = {
    // Firstfields
    tbID: { title: "ID", width: "30px" },
    tbSelfKey2: { title: "Parent", width: "30px" },

    tbName: { title: "Name", width: "300px" },
    tbType: { title: "Type", width: "60px" },
    tbOwner: { title: "Owner", width: "100px" },
    tbHierarchyOrder: { title: "Hierarchy No.", width: "40px" },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbMDProjectNumber: { title: "Project Number", width: "75px" },

    // large text fields
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDNotes: { title: "Notes", width: "375px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "375px" },
    tbMDNotesProject: { title: "Notes Project", width: "375px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDDecisionNotes: { title: 'Costbars Analysis -  Prioritize Results & Decision Results', width: '250px' },
    //tbMDSyncNotes: { title: "Sync Notes", width: "175px" },

    // project charter

    tbMDPrimaryLineOfBusiness: { title: "Primary Line Of Business", width: "175px" },
    tbMDBackgroundInfo: { title: "Background Info", width: "175px" },
    tbMDCapabilitiesNeeded: { title: "Capabilities Needed", width: "175px" },
    tbMDConsequence: { title: "Consequence", width: "175px" },
    tbMDExpectedBenefits: { title: "Expected Benefits", width: "175px" },
    tbMDProblemOpportunity: { title: "Problem Opportunity", width: "175px" },
    tbMDConstraintsAssumptions: { title: "Constraints Assumptions", width: "175px" },
    tbMDCostBenefitAnalysis: { title: "Cost Benefit Analysis", width: "175px" },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDStakeholderDescription: { title: "Stakeholder Description", width: "175px" },
    tbMDObjectivesAndScope: { title: "Objectives And Scope", width: "175px" },
    tbMDOptionsAnalysis: { title: "Options Analysis", width: "175px" },
    tbMDImplementationApproach: { title: "Implementation Approach", width: "175px" },
    tbMDNextSteps: { title: "Next Steps", width: "175px" },
    tbMDVersion: { title: "B Case Version", width: "175px" },
    tbMDCharterDateApproved: { title: "B Case Date Approved", width: "175px" },

    // may 6
    tbMDKeyDependencies: { title: "Key Dependencies", width: "175px" },
    tbMDValueProposition: { title: "Value Proposition", width: "175px" },
    tbMDSuccessCriteria: { title: "Success Criteria", width: "175px" },
    tbMDDecisionsRequired: { title: "Decisions Required", width: "175px" },
    tbMDKeyRecommendations: { title: "Key Recommendations", width: "175px" },
    tbMDMarketAnalysis: { title: "Market Analysis", width: "175px" },
    tbMDPortfolioImpactAnalysis: { title: "Portfolio Impact Analysis", width: "175px" },
    tbMDKeyProjectMetrics: { title: "Key Project Metrics", width: "175px" },


    // commentary fields
    tbMDPrerequisitesChecklist: { title: "Prerequisites Checklist", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },


    // sched fields
    tbPredecessor: { title: "Pred -ecessor", width: "30px" },
    tbStart: { title: "Start", width: "110px" },
    tbFinish: { title: "Finish", width: "110px" },
    tbAStart: { title: "A Start", width: "110px" },
    tbAFinish: { title: "A Finish", width: "110px" },
    tbDuration: { title: "Duration", width: "50px" },
    tbRemainingDuration: { title: "Remaining Duration", width: "75px" },
    tbWork: { title: "Work", width: "50px" },
    tbAWork: { title: "A Work", width: "50px" },
    tbWorkRemaining: { title: "Work Remaining", width: "75px" },
    tbPercentComplete: { title: "Percent Complete", width: "75px" },
    tbCost: { title: "Cost", width: "50px" },
    tbACost: { title: "A Cost", width: "50px" },
    tbCostRemaining: { title: "Cost Remaining", width: "75px" },
    tbCostID: { title: "Cost ID", width: "75px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
};


// columnConfig.js - Contains all column configurations

// Core Column configuration
export const agileStandard = {
    tbID: { title: 'ID', width: '30px' },
    tbType: { title: 'Type', width: '120px' },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbName: { title: 'Name of Item', width: '4300px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbStart: { title: 'Start', width: '150px' },
    tbFinish: { title: 'Finish', width: '150px' },
    tbAStart: { title: 'A Start', width: '100px' },
    tbAFinish: { title: 'A Finish', width: '100px' },
    tbDuration: { title: 'Dur', width: '100px' },
    tbRemainingDuration: { title: 'Rem. Dur.', width: '150x' },
    tbWork: { title: 'Work', width: '50px' },
    tbAWork: { title: 'A Work', width: '50px' },
    tbWorkRemaining: { title: 'Work Rem.', width: '150x' },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDState: { title: 'Approval State', width: '100px' },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDSprintName: { title: "Sprint Name", width: "75px" },
    tbMDProductOwner: { title: "Product Owner", width: "200px" },
    tbMDScrumMaster: { title: "Scrum Master", width: "200px" },
    tbMDReleaseName: { title: "Release / PI", width: "175px" },
    tbMDDefinitionOfReady: { title: "Definition of Ready", width: "300px" },
    tbMDAcceptanceCriteria: { title: "Acceptance Criteria", width: "300px" },
};;

export const agileAdvanced = {
    tbID: { title: 'ID', width: '30px' },
    tbSelfKey2: { title: "Parent", width: "30px" },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbType: { title: 'Type', width: '120px' },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbName: { title: 'Name of Item', width: '300px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDNotes: { title: "Notes", width: "375px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "375px" },
    tbMDNotesProject: { title: "Notes Project", width: "375px" },
    tbStart: { title: 'Start', width: '150px' },
    tbFinish: { title: 'Finish', width: '150px' },
    tbAStart: { title: 'A Start', width: '100px' },
    tbAFinish: { title: 'A Finish', width: '100px' },
    tbDuration: { title: 'Dur', width: '100px' },
    tbRemainingDuration: { title: 'Rem. Dur.', width: '150x' },
    tbWork: { title: 'Work', width: '50px' },
    tbAWork: { title: 'A Work', width: '50px' },
    tbWorkRemaining: { title: 'Work Rem.', width: '150x' },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDState: { title: 'Approval State', width: '100px' },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDSprintName: { title: "Sprint Name", width: "75px" },
    tbMDProductOwner: { title: "Product Owner", width: "200px" },
    tbMDScrumMaster: { title: "Scrum Master", width: "200px" },
    tbMDReleaseName: { title: "Release / PI", width: "175px" },
    tbMDDefinitionOfReady: { title: "Definition of Ready", width: "300px" },
    tbMDAcceptanceCriteria: { title: "Acceptance Criteria", width: "300px" },
};;


export const scheduleStandard = {
    tbID: { title: "ID", width: "30px" },
    tbSelfKey2: { title: "Parent", width: "30px" },
    tbPredecessor: { title: "Predecessor", width: "30px" },
    tbName: { title: "Name", width: "300px" },
    tbType: { title: "Type", width: "60px" },
    tbOwner: { title: "Owner", width: "100px" },
    tbHierarchyOrder: { title: "Hierarchy No.", width: "40px" },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbMDProjectNumber: { title: "Project Number", width: "75px" },
    // sched fields
    tbStart: { title: "Start", width: "110px" },
    tbFinish: { title: "Finish", width: "110px" },
    tbAStart: { title: "A Start", width: "110px" },
    tbAFinish: { title: "A Finish", width: "110px" },
    tbDuration: { title: "Duration", width: "50px" },
    tbRemainingDuration: { title: "Remaining Duration", width: "75px" },
    tbWork: { title: "Work", width: "50px" },
    tbAWork: { title: "A Work", width: "50px" },
    tbWorkRemaining: { title: "Work Remaining", width: "75px" },
    tbPercentComplete: { title: "Percent Complete", width: "75px" },
    tbCost: { title: "Cost", width: "50px" },
    tbACost: { title: "A Cost", width: "50px" },
    tbCostRemaining: { title: "Cost Remaining", width: "75px" },
    tbCostID: { title: "Cost ID", width: "75px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },

    // core and progress
    tbMDHealth: { title: "Sch. Status", width: "75px" },
    tbMDStatus: { title: "Status", width: "110px" },
    tbMDState: { title: "State", width: "110px" },
    tbMDPriority: { title: "Priority", width: "110px" },
    tbMDStage: { title: "Stage", width: "110px" },
    tbMDPhase: { title: "Phase", width: "110px" },
    tbMDCategory: { title: "Category", width: "110px" },
    tbMDExSponsor: { title: "Ex Sponsor", width: "110px" },
    tbMDPM: { title: "PM", width: "110px" },
    tbMDProduct: { title: "Product", width: "210px" },
    tbMDEscalationLevel: { title: "Escalation Level", width: "110px" },
    tbMDNameShort: { title: "Name Short", width: "110px" },
    tbMDResponsibility: { title: "Responsibility", width: "110px" },
    tbMDDepartment: { title: "Department", width: "210px" },
    tbMDContact: { title: "Contact/Requestor", width: "110px" },
    tbMDWeighting: { title: "Weighting", width: "75px" },
    tbMDRiskVsSizeAndComplexity: { title: "Risk Vs Size And Complexity", width: "75px" },
    tbMDLocation: { title: "Location", width: "120px" },
    tbMDContractNumber: { title: "Contract Number", width: "75px" },
};

export const scheduleAdvanced = {
    tbID: { title: "ID", width: "30px" },
    tbSelfKey2: { title: "Parent", width: "30px" },
    tbPredecessor: { title: "Predecessor", width: "30px" },
    tbName: { title: "Name", width: "300px" },
    tbType: { title: "Type", width: "60px" },
    tbOwner: { title: "Owner", width: "100px" },
    tbHierarchyOrder: { title: "Hierarchy No.", width: "40px" },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbMDProjectNumber: { title: "Project Number", width: "75px" },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDNotes: { title: "Notes", width: "375px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "375px" },
    tbMDNotesProject: { title: "Notes Project", width: "375px" },
    // sched fields
    tbStart: { title: "Start", width: "110px" },
    tbFinish: { title: "Finish", width: "110px" },
    tbAStart: { title: "A Start", width: "110px" },
    tbAFinish: { title: "A Finish", width: "110px" },
    tbDuration: { title: "Duration", width: "50px" },
    tbRemainingDuration: { title: "Remaining Duration", width: "75px" },
    tbWork: { title: "Work", width: "50px" },
    tbAWork: { title: "A Work", width: "50px" },
    tbWorkRemaining: { title: "Work Remaining", width: "75px" },
    tbPercentComplete: { title: "Percent Complete", width: "75px" },
    tbCost: { title: "Cost", width: "50px" },
    tbACost: { title: "A Cost", width: "50px" },
    tbCostRemaining: { title: "Cost Remaining", width: "75px" },
    tbCostID: { title: "Cost ID", width: "75px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },

    // core and progress
    tbMDHealth: { title: "Sch. Status", width: "75px" },
    tbMDStatus: { title: "Status", width: "110px" },
    tbMDState: { title: "State", width: "110px" },
    tbMDPriority: { title: "Priority", width: "110px" },
    tbMDStage: { title: "Stage", width: "110px" },
    tbMDPhase: { title: "Phase", width: "110px" },
    tbMDCategory: { title: "Category", width: "110px" },
    tbMDExSponsor: { title: "Ex Sponsor", width: "110px" },
    tbMDPM: { title: "PM", width: "110px" },
    tbMDProduct: { title: "Product", width: "210px" },
    tbMDEscalationLevel: { title: "Escalation Level", width: "110px" },
    tbMDNameShort: { title: "Name Short", width: "110px" },
    tbMDResponsibility: { title: "Responsibility", width: "110px" },
    tbMDDepartment: { title: "Department", width: "210px" },
    tbMDContact: { title: "Contact/Requestor", width: "110px" },
    tbMDWeighting: { title: "Weighting", width: "75px" },
    tbMDRiskVsSizeAndComplexity: { title: "Risk Vs Size And Complexity", width: "75px" },
    tbMDLocation: { title: "Location", width: "120px" },
    tbMDContractNumber: { title: "Contract Number", width: "75px" },
};

export const ppmStandard = {
    tbID: { title: 'ID', width: '30px' },

    tbType: { title: 'Type', width: '60px' },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbName: { title: 'Name', width: '200px' },

    tbMDProduct: { title: 'Product', width: '100' },
    // tbPASStatus: { title: 'Asmt Risk', width: '50' },
    tbPASOverallFeasibilityScore: { title: 'PAS Score', width: '50px' },
    //tbPASPoliticalRiskScore: { title: 'Political Risk', width: '50px' },
    //tbPASRiskScore: { title: 'Tech Risk', width: '50px' },

    tbMDPriorityStrategic: { title: 'SV Score', width: '50' },
    tbMDCostbarsScore: { title: 'AE Score', width: '50' },
    //  tbFinalScore: { title: 'Final Score', width: '50px' }, // not added to system yet. New column added here
    tbMDYesNoSelector: { title: 'Selected YN', width: '100px' },
    tbMDDecisionStrategic: { title: 'Decision (By system)', width: '100px' },
    /*     tbPASRiskScore: { title: 'Asmt. Risk', width: '50px' },  using tbPASStatus instead*/
    tbMDRiskVsSizeAndComplexity: { title: "Risk Size And Complexity", width: "75px" },

    tbMDInvestmentCategory: { title: 'Investment Category', width: '120px' },
    tbMDInvestmentInitiative: { title: 'Investment Initiative', width: '120px' },
    tbMDInvestmentObjective: { title: 'Investment Objective', width: '120px' },
    tbMDInvestmentStrategy: { title: 'Investment Strategy', width: '120px' },
    tbMDFinancialScore: { title: 'Financial Score', width: '50' },
    tbMDState: { title: 'State', width: '100px' },
    tbWork: { title: 'Hours', width: '150px' },
    tbCost: { title: 'Cost', width: '150px' },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },

    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbStart: { title: 'Start', width: '150px' },
    tbFinish: { title: 'Finish', width: '150px' },
    tbAStart: { title: 'A Start', width: '120px' },
    tbAFinish: { title: 'A Finish', width: '120px' },

    tbOwner: { title: 'Owner', width: '120px' },
    tbMDSponsoringDepartment: { title: 'Sponsoring Department.', width: '150px' },
    tbMDProjectNumber: { title: 'Project No.', width: '150px' },
    tbMDBenefitCostRatio: { title: 'BCR.', width: '150px' },
    tbMDEconomicValueAdded: { title: 'EVA', width: '150px' },
    tbMDInternalRateOfReturn: { title: 'IRR', width: '150px' },
    tbMDSunkCosts: { title: 'Sunk Costs', width: '150px' },
    tbMDNetPresentValue: { title: 'NPV', width: '150px' },
    tbMDOpportunityCost: { title: 'Opp. Cost.', width: '150px' },
    tbMDPaybackPeriod: { title: 'Payback P.', width: '150px' },
};

export const ppmAdvanced = {
    tbID: { title: "ID", width: "30px" },
    tbSelfKey2: { title: "Parent", width: "30px" },
    tbPredecessor: { title: "Predecessor", width: "30px" },
    tbName: { title: "Name", width: "300px" },
    tbType: { title: "Type", width: "60px" },
    tbOwner: { title: "Owner", width: "100px" },
    tbHierarchyOrder: { title: "Hierarchy No.", width: "40px" },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbMDProjectNumber: { title: "Project Number", width: "75px" },

    tbMDPriorityStrategic: { title: "Priority Strategic", width: "175px" },
    tbMDInvestmentCategory: { title: "Investment Category", width: "175px" },
    tbMDInvestmentInitiative: { title: "Investment Initiative", width: "175px" },
    tbMDInvestmentObjective: { title: "Investment Objective", width: "175px" },
    tbMDInvestmentStrategy: { title: "Investment Strategy", width: "175px" },
    tbMDROMEstimate: { title: "Budget Estimate", width: "175px" },
    tbMDPortfolio: { title: "Portfolio", width: "175px" },
    tbMDProgram: { title: "Program", width: "175px" },
    tbMDProgActivityAlignment: { title: "Prog Activity Alignment", width: "75px" },
    tbMDSize: { title: "Size", width: "50px" },
    tbMDEstimationClass: { title: "Estimation Class", width: "100px" },


    tbMDDescription: { title: "Description", width: "375px" },
    tbMDDecisionNotes: { title: 'Costbars Analysis Results', width: '250px' },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "375px" },
    tbMDNotesProject: { title: "Notes Project", width: "375px" },
    tbMDNotes: { title: "Notes General", width: "375px" },
    //tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },


    tbStart: { title: "Start", width: "110px" },
    tbFinish: { title: "Finish", width: "110px" },
    tbAStart: { title: "A Start", width: "110px" },
    tbAFinish: { title: "A Finish", width: "110px" },
    tbDuration: { title: "Duration", width: "50px" },
    tbRemainingDuration: { title: "Remaining Duration", width: "75px" },
    tbWork: { title: "Work", width: "50px" },
    tbAWork: { title: "A Work", width: "50px" },
    tbWorkRemaining: { title: "Work Remaining", width: "75px" },
    tbPercentComplete: { title: "Percent Complete", width: "75px" },
    tbCost: { title: "Cost", width: "50px" },
    tbACost: { title: "A Cost", width: "50px" },
    tbCostRemaining: { title: "Cost Remaining", width: "75px" },
    tbCostID: { title: "Cost ID", width: "75px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },

    tbMDHealth: { title: "Sch. Status", width: "75px" },
    tbMDStatus: { title: "Status", width: "110px" },
    tbMDState: { title: "State", width: "110px" },
    tbMDPriority: { title: "Priority", width: "110px" },
    tbMDStage: { title: "Stage", width: "110px" },
    tbMDPhase: { title: "Phase", width: "110px" },
    tbMDCategory: { title: "Category", width: "110px" },
    tbMDExSponsor: { title: "Ex Sponsor", width: "110px" },
    tbMDPM: { title: "PM", width: "110px" },
    tbMDProduct: { title: "Product", width: "210px" },
    tbMDEscalationLevel: { title: "Escalation Level", width: "110px" },
    tbMDNameShort: { title: "Name Short", width: "110px" },
    tbMDResponsibility: { title: "Responsibility", width: "110px" },
    tbMDDepartment: { title: "Department", width: "210px" },
    tbMDContact: { title: "Contact/Requestor", width: "110px" },
    tbMDWeighting: { title: "Weighting", width: "75px" },
    tbMDRiskVsSizeAndComplexity: { title: "Risk Vs Size And Complexity", width: "75px" },
    tbMDLocation: { title: "Location", width: "120px" },
    tbMDContractNumber: { title: "Contract Number", width: "75px" },
    tbMDSeverity: { title: "Severity", width: "110px" },

};

// std Variance Column configuration
export const varianceColumnsStd = {
    tbID: { title: 'ID', width: '30px' },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '30px' },
    tbType: { title: 'Type', width: '50px' },
    tbName: { title: 'Name', width: '275px' },
    tbMDHealth: { title: 'Sch. Status', width: '75px' },
    tbMDPriority: { title: 'Priority', width: '75px' },

    blStartVariance: { title: 'Start Var.', width: '30px' },
    blFinishVariance: { title: 'Finish Var', width: '30px' },
    blDurationVariance: { title: 'Dur. Var', width: '50px' },
    blWorkVariance: { title: 'Work Var', width: '50px' },
    blCostVariance: { title: 'Cost Var', width: '50px' },

    // Baseline metadata (Jim, 12 Dec 2026): the value when the baseline was taken beside the value now
    tbMDHealthOverall: { title: 'Overall Health', width: '75px' },
    blMDHealthOverall: { title: 'BL Overall Health', width: '75px' },
    blMDHealth: { title: 'BL Sch. Status', width: '75px' },

    tbOwner: { title: 'Owner', width: '120px' },
    tbMDStatus: { title: 'Status', width: '100px' },
    blMDStatus: { title: 'BL Status', width: '100px' },
    tbMDState: { title: 'Approval State', width: '100px' },
    blTakenOn: { title: 'BL Taken On', width: '110px' },
    blNote: { title: 'BL Note', width: '150px' },

    tbStart: { title: 'Start', width: '100px' },
    tbFinish: { title: 'Finish', width: '100px' },
    tbAStart: { title: 'A Start', width: '100px' },
    tbAFinish: { title: 'A Finish', width: '100px' },

    blStart: { title: 'BL Start', width: '100px' },
    blFinish: { title: 'BL Finish', width: '100px' },

    tbDuration: { title: 'Dur', width: '50px' },
    tbRemainingDuration: { title: 'Rem. Dur.', width: '50px' },
    blDuration: { title: 'BL Dur', width: '50px' },
    blRemainingDuration: { title: 'BL Rem. Dur.', width: '50px' },

    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbWork: { title: 'Work', width: '50px' },
    tbAWork: { title: 'A Work', width: '50px' },
    tbWorkRemaining: { title: 'Rem Work', width: '50px' },

    blWork: { title: 'BL Work', width: '50px' },
    blAWork: { title: 'BL A Work', width: '50px' },
    blWorkRemaining: { title: 'BL Rem Work', width: '50px' },

    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbCost: { title: 'Cost', width: '50px' },
    tbACost: { title: 'A Cost', width: '50px' },
    tbCostRemaining: { title: 'Rem Cost', width: '50px' },

    blCost: { title: 'BL Cost', width: '50px' },
    blACost: { title: 'BL A Cost', width: '50px' },
    blCostRemaining: { title: 'BL Rem Cost', width: '50px' },
};

// adv variance cols.
export const varianceColumnsAdv = {
    tbID: { title: 'ID', width: '30px' },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '30px' },
    tbType: { title: 'Type', width: '50px' },
    tbName: { title: 'Name', width: '275px' },
    tbMDHealth: { title: 'Sch. Status', width: '75px' },
    tbMDPriority: { title: 'Priority', width: '75px' },

    tbOwner: { title: 'Owner', width: '120px' },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDState: { title: 'Approval State', width: '100px' },

    tbStart: { title: 'Start', width: '75px' },
    tbFinish: { title: 'Finish', width: '75px' },
    tbAStart: { title: 'A Start', width: '75px' },
    tbAFinish: { title: 'A Finish', width: '75px' },

    blStart: { title: 'BL Start', width: '100px' },
    blFinish: { title: 'BL Finish', width: '100px' },
    blStartVariance: { title: 'S Var.', width: '30px' },
    blFinishVariance: { title: 'F Var', width: '30px' },

    tbDuration: { title: 'Dur', width: '50px' },
    tbRemainingDuration: { title: 'Rem. Dur.', width: '50px' },
    blDuration: { title: 'BL Dur', width: '50px' },
    blRemainingDuration: { title: 'BL Rem. Dur.', width: '50px' },
    blDurationVariance: { title: 'Dur. Var', width: '50px' },

    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbWork: { title: 'Work', width: '50px' },
    tbAWork: { title: 'A Work', width: '50px' },
    tbWorkRemaining: { title: 'Rem Work', width: '50px' },

    blWork: { title: 'BL Work', width: '50px' },
    blAWork: { title: 'BL A Work', width: '50px' },
    blWorkRemaining: { title: 'BL Rem Work', width: '50px' },
    blWorkVariance: { title: 'Work Var', width: '50px' },

    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbCost: { title: 'Cost', width: '50px' },
    tbACost: { title: 'A Cost', width: '50px' },
    tbCostRemaining: { title: 'Rem Cost', width: '50px' },

    blCost: { title: 'BL Cost', width: '50px' },
    blACost: { title: 'BL A Cost', width: '50px' },
    blCostRemaining: { title: 'BL Rem Cost', width: '50px' },
    blCostVariance: { title: 'Cost Var', width: '50px' },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDState: { title: 'Approval State', width: '100px' },
}

// risks and issues
export const randiColumns = {
    tbID: { title: 'ID', width: '70px' },
    tbSubType: { title: 'Type', width: '70px' },
    tbName: { title: 'Name of Item', width: '350px' },
    tbOwner: { title: 'Owner', width: '150px' },
    tbMDProbability: { title: 'Risk Probability', width: '150px' },
    tbMDImpact: { title: 'Risk Impact', width: '150px' },
    tbMDScore: { title: 'Rsk Score', width: '150px' },
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '180px' },
    tbMDSeverity: { title: "Severity", width: "110px" },
    tbMDContingency: { title: "Contingency", width: "175px" },
    tbMDMitigationPlan: { title: 'Mitigation Plan', width: '300px' },
    tbMDMitigationStatus: { title: 'Mitigation Status', width: '100' },
    tbMDRiskResponseStrategy: { title: 'Risk Response Strategy', width: '300px' },
    tbMDContingencyPlan: { title: 'Contingency Plan', width: '300px' },
    tbMDTriggerEvent: { title: 'Trigger Event', width: '300px' },
    tbMDEarlyWarningIndicators: { title: 'Early Warning Indicators', width: '300px' },
    tbMDIssueCategory: { title: "Issue Category", width: "175px" },
    tbMDRiskCategory: { title: "Risk Category", width: "175px" },
    tbMDCategoryCR: { title: "CR Category", width: "175px" },
    tbMDStageRIC: { title: "R&I Stage", width: "175px" },
    tbMDStateRIC: { title: "R&I State", width: "175px" },
    tbMDStatusRIC: { title: "R&I Status", width: "175px" },
    tbMDChangeRequestNumber: { title: "Change Request No.", width: "175px" },
    tbMDChangeImpactSummary: { title: "Change Impact Summary", width: "300px" },
    tbStart: { title: 'Start', width: '120px' },
    tbFinish: { title: 'Finish', width: '120px' },
    tbAStart: { title: 'A Start', width: '120px' },
    tbAFinish: { title: 'A Finish', width: '120px' },
};;;;

// imvestment
// investment metadata (investmentFields merged in after tbMDOrgManager)
export const investmentMetadata = {
    tbMDPrimaryLineOfBusiness: { title: 'Primary Line Of Business', width: '100px' },
    tbMDSponsoringDepartment: { title: 'Sponsoring Department', width: '100px' },
    tbMDContact: { title: 'Contact/Requestor', width: '100px' },
    tbMDContactNumber: { title: 'Contact Number', width: '100px' },
    tbMDResponsibleTeam: { title: 'Responsible Team', width: '100px' },
    tbMDBusinessAdvisor: { title: 'Business Advisor', width: '100px' },
    tbMDDeliveryManager: { title: 'Delivery Manager', width: '100px' },
    tbMDOrgManager: { title: 'Org Manager', width: '100px' },
    tbMDInvestmentCategory: { title: 'Investment Category', width: '100px' },
    tbMDInvestmentInitiative: { title: 'Investment Initiative', width: '100px' },
    tbMDInvestmentObjective: { title: 'Investment Objective', width: '100px' },
    tbMDInvestmentStrategy: { title: 'Investment Strategy', width: '100px' },
    tbMDPriorityStrategic: { title: 'SV Score', width: '50' },
    tbMDCostbarsScore: { title: 'AE Score', width: '100px' },
    tbMDFinancialScore: { title: 'Financial Score', width: '100px' },
    tbMDDecisionStrategic: { title: 'Strategic Decision', width: '100px' },
    tbMDYesNoSelector: { title: 'Yes No Selector', width: '100px' },
    tbMDDecisionNotes: { title: 'Decision Notes', width: '100px' },
    // financial fields
    tbMDBenefitCostRatio: { title: 'Benefit Cost Ratio', width: '100px' },
    tbMDEconomicValueAdded: { title: 'Economic Value Added', width: '100px' },
    tbMDInternalRateOfReturn: { title: 'Internal Rate Of Return', width: '100px' },
    tbMDSunkCosts: { title: 'Sunk Costs', width: '100px' },
    tbMDNetPresentValue: { title: 'Net Present Value', width: '100px' },
    tbMDOpportunityCost: { title: 'Opportunity Cost', width: '100px' },
    tbMDPaybackPeriod: { title: 'Payback Period', width: '100px' },
};

// busoness case
// use this to make othe sets of fields
export const allColumns = {
    tbID: { title: "ID", width: "30px" },
    tbSelfKey2: { title: "Parent", width: "30px" },
    tbName: { title: "Name", width: "250px" },
    tbType: { title: "Type", width: "60px" },
    tbOwner: { title: "Owner", width: "100px" },
    tbHierarchyOrder: { title: "Hierarchy No.", width: "40px" },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbMDProjectNumber: { title: "Project Number", width: "75px" },
    tbPredecessor: { title: "Pred -ecessor", width: "30px" },
    tbStart: { title: "Start", width: "110px" },
    tbFinish: { title: "Finish", width: "110px" },
    tbAStart: { title: "A Start", width: "110px" },
    tbAFinish: { title: "A Finish", width: "110px" },
    tbDuration: { title: "Duration", width: "50px" },
    tbRemainingDuration: { title: "Remaining Duration", width: "75px" },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbWork: { title: "Work", width: "50px" },
    tbAWork: { title: "A Work", width: "50px" },
    tbWorkRemaining: { title: "Work Remaining", width: "75px" },
    tbPercentComplete: { title: "Percent Complete", width: "75px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbCost: { title: "Cost", width: "50px" },
    tbACost: { title: "A Cost", width: "50px" },
    tbCostRemaining: { title: "Cost Remaining", width: "75px" },
    tbCostID: { title: "Cost ID", width: "75px" },
    tbMDDescription: { title: "Description", width: "375px" },
    tbMDNotes: { title: "Notes", width: "375px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "375px" },
    tbMDNotesProject: { title: "Notes Project", width: "375px" },
    tbMDDecisionNotes: { title: 'Costbars Analysis -  Prioritize Results & Decision Results', width: '250px' },
    tbMDSyncNotes: { title: "Sync Notes", width: "175px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDHealth: { title: "Sch. Status", width: "75px" },
    tbMDStatus: { title: "Status", width: "110px" },
    tbMDState: { title: "State", width: "110px" },
    tbMDPriority: { title: "Priority", width: "110px" },
    tbMDStage: { title: "Stage", width: "110px" },
    tbMDPhase: { title: "Phase", width: "110px" },
    tbMDCategory: { title: "Category", width: "110px" },
    tbMDExSponsor: { title: "Ex Sponsor", width: "110px" },
    tbMDPM: { title: "PM", width: "110px" },
    tbMDProduct: { title: "Product", width: "210px" },
    tbMDEscalationLevel: { title: "Escalation Level", width: "110px" },
    tbMDNameShort: { title: "Name Short", width: "110px" },
    tbMDResponsibility: { title: "Responsibility", width: "110px" },
    tbMDDepartment: { title: "Department", width: "210px" },
    tbMDContact: { title: "Contact/Requestor", width: "110px" },
    tbMDWeighting: { title: "Weighting", width: "75px" },
    tbMDRiskVsSizeAndComplexity: { title: "Risk Vs Size And Complexity", width: "75px" },
    tbMDLocation: { title: "Location", width: "120px" },
    tbMDContractNumber: { title: "Contract Number", width: "75px" },
    tbMDSeverity: { title: "Severity", width: "110px" },
    tbMDShowIn: { title: "Show In", width: "75px" },
    tbMDYesNoSelector: { title: "Yes No Selector", width: "75px" },
    tbL1: { title: "L1", width: "175px" },
    tbL2: { title: "L2", width: "175px" },
    tbL3: { title: "L3", width: "175px" },
    tbL4: { title: "L4", width: "175px" },
    tbL5: { title: "L5", width: "175px" },
    tbCustomerID: { title: "Customer ID", width: "75px" },
    tbMDWBS: { title: "WBS", width: "75px" },
    tbMDWbsDescription: { title: "Wbs Description", width: "175px" },
    tbCoordTop: { title: "Coord Top", width: "75px" },
    tbExpHoursPerWeek: { title: "Exp Hours Per Week", width: "75px" },
    tbResCostCode: { title: "Res Cost Code", width: "75px" },
    tbResID: { title: "Res ID", width: "50px" },
    tbCalendar: { title: "Calendar", width: "75px" },
    tbPercentTimeOn: { title: "Percent Time On", width: "75px" },
    tbCostType: { title: "Cost Type", width: "75px" },
    tbPayRate: { title: "Pay Rate", width: "75px" },
    tbSchEngOverride: { title: "Sch Eng Override", width: "75px" },
    tbMDPrimarySkill: { title: "Primary Skill", width: "75px" },
    tbMDPrimaryRole: { title: "Primary Role", width: "75px" },
    tbMDHealthOverall: { title: "Health Overall", width: "75px" },
    tbMDHealthScope: { title: "Health Scope", width: "75px" },
    tbMDHealthCost: { title: "Health Cost", width: "75px" },
    tbMDHealthIssues: { title: "Health Issues", width: "75px" },
    tbMDHealthRisk: { title: "Health Risk", width: "75px" },
    tbMDHealthSchedule: { title: "Health Schedule", width: "75px" },
    tbMDHealthHours: { title: "Health Hours", width: "75px" },
    tbMDInvestmentCategory: { title: "Investment Category", width: "175px" },
    tbMDInvestmentInitiative: { title: "Investment Initiative", width: "175px" },
    tbMDInvestmentObjective: { title: "Investment Objective", width: "175px" },
    tbMDInvestmentStrategy: { title: "Investment Strategy", width: "175px" },
    tbMDPriorityStrategic: { title: 'SV Score', width: '50' },
    tbMDCostbarsScore: { title: 'AE Score', width: '100px' },
    tbMDFinancialScore: { title: 'Financial Score', width: '100px' },
    tbMDDecisionStrategic: { title: 'Strategic Decision', width: '100px' },
    tbMDROMEstimate: { title: "Budget Estimate", width: "175px" },
    tbMDSize: { title: "Size", width: "50px" },
    tbMDEstimationClass: { title: "Estimation Class", width: "100px" },
    tbMDBusinessAdvisor: { title: "Business Advisor", width: "75px" },
    tbMDBusinessOwner: { title: "Business Owner", width: "75px" },
    tbMDDeliveryManager: { title: "Delivery Manager", width: "75px" },
    tbMDOrgManager: { title: "Org Manager", width: "75px" },
    tbMDSponsoringDepartment: { title: "Sponsoring Department", width: "75px" },
    tbMDPrimaryContact: { title: "Primary Contact", width: "75px" },
    tbMDContactNumber: { title: "Contact Number", width: "75px" },
    tbMDResponsibleTeam: { title: "Responsible Team", width: "75px" },
    tbMDBenefitCostRatio: { title: "Benefit Cost Ratio", width: "75px" },
    tbMDEconomicValueAdded: { title: "Ecnomic Value Added", width: "75px" },
    tbMDInternalRateOfReturn: { title: "Internal Rate Of Return", width: "75px" },
    tbMDSunkCosts: { title: "Sunk Costs", width: "75px" },
    tbMDNetPresentValue: { title: "Net Present Value", width: "75px" },
    tbMDOpportunityCost: { title: "Opportunity Cost", width: "75px" },
    tbMDPaybackPeriod: { title: "Payback Period", width: "75px" },
    tbMDPrimaryLineOfBusiness: { title: "Primary Line Of Business", width: "175px" },
    tbMDBackgroundInfo: { title: "Background Info", width: "175px" },
    tbMDKeyDependencies: { title: "Key Dependencies", width: "175px" },
    tbMDValueProposition: { title: "Value Proposition", width: "175px" },
    tbMDSuccessCriteria: { title: "Success Criteria", width: "175px" },
    tbMDDecisionsRequired: { title: "Decisions Required", width: "175px" },
    tbMDKeyRecommendations: { title: "Key Recommendations", width: "175px" },
    tbMDMarketAnalysis: { title: "Market Analysis", width: "175px" },
    tbMDPortfolioImpactAnalysis: { title: "Portfolio Impact Analysis", width: "175px" },
    tbMDKeyProjectMetrics: { title: "Key Project Metrics", width: "175px" },
    tbMDCapabilitiesNeeded: { title: "Capabilities Needed", width: "175px" },
    tbMDConsequence: { title: "Consequence", width: "175px" },
    tbMDExpectedBenefits: { title: "Expected Benefits", width: "175px" },
    tbMDProblemOpportunity: { title: "Problem Opportunity", width: "175px" },
    tbMDConstraintsAssumptions: { title: "Constraints Assumptions", width: "175px" },
    tbMDCostBenefitAnalysis: { title: "Cost Benefit Analysis", width: "175px" },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDStakeholderDescription: { title: "Stakeholder Description", width: "175px" },
    tbMDObjectivesAndScope: { title: "Objectives And Scope", width: "175px" },
    tbMDOptionsAnalysis: { title: "Options Analysis", width: "175px" },
    tbMDImplementationApproach: { title: "Implementation Approach", width: "175px" },
    tbMDNextSteps: { title: "Next Steps", width: "175px" },
    tbMDVersion: { title: "B Case Version", width: "175px" },
    tbMDCharterDateApproved: { title: "B Case Date Approved", width: "175px" },
    tbMDOther2: { title: "Other 2", width: "75px" },
    tbMDOther3: { title: "Other 3", width: "75px" },
    tbMDOther4: { title: "Other 4", width: "75px" },
    tbMDOther5: { title: "Other 5", width: "75px" },
    tbMDOther6: { title: "Other 6", width: "75px" },
    tbMDOther7: { title: "Other 7", width: "75px" },
    tbMDOther8: { title: "Other 8", width: "75px" },
    tbMDOther9: { title: "Other 9", width: "75px" },
    tbMDOther10: { title: "Other 10", width: "75px" },
    tbMDOther11: { title: "Other 11", width: "75px" },
    tbMDOther12: { title: "Other 12", width: "75px" },
    tbMDPortfolio: { title: "Portfolio", width: "175px" },
    tbMDProgram: { title: "Program", width: "175px" },
    tbMDProgActivityAlignment: { title: "Prog Activity Alignment", width: "75px" },
    tbMDGate: { title: "Gate", width: "75px" },
    tbMDExtLink1: { title: "Ext Link 1", width: "75px" },
    tbMDExtSystemID1: { title: "Ext System ID 1", width: "75px" },
    tbMDSyncMaster: { title: "Sync Master", width: "75px" },
    tbMDOpUpdatedAt: { title: "OP Updated At", width: "75px" },
    tbMDRefID: { title: "Ref ID", width: "75px" },
    tbMDSprintName: { title: "Sprint Name", width: "75px" },
    tbMDStageApprover: { title: "Stage Approver", width: "75px" },
    tbMDWrittenBy: { title: "Written By", width: "75px" },
    tbMDCustomerID: { title: "Customer ID", width: "75px" },
    tbMDAzureID: { title: "Azure ID", width: "75px" },
    tbMDSortOrder: { title: "Sort Order", width: "75px" },
    tbMDtbLastModified: { title: "tb Last Modified", width: "75px" },
    tbMDLastModified: { title: "Modified", width: "110px" },
    tbPASTeamSize: { title: "Team Size", width: "75px" },
    tbPASStakeholderCount: { title: "Stakeholder Count", width: "75px" },
    tbPASTechnologyNovelty: { title: "Technology Novelty", width: "75px" },
    tbPASTeamTechExperience: { title: "Team Tech Experience", width: "75px" },
    tbPASProjectSimilarity: { title: "Project Similarity", width: "75px" },
    tbPASDomainExperience: { title: "Domain Experience", width: "75px" },
    tbPASExternalIntegrations: { title: "External Integrations", width: "75px" },
    tbPASVendorDependencies: { title: "Vendor Dependencies", width: "75px" },
    tbPASCrossTeamCollaboration: { title: "Cross Team Collaboration", width: "75px" },
    tbPASRegulatoryApprovals: { title: "Regulatory Approvals", width: "75px" },
    tbPASMarketTiming: { title: "Market Timing", width: "75px" },
    tbPASProjectType: { title: "Project Type", width: "75px" },
    tbPASOverallFeasibilityScore: { title: "Overall Feasibility Score", width: "75px" },
    tbPASComplexityScore: { title: "Complexity Score", width: "75px" },
    tbPASRiskScore: { title: "PAS Risk Score", width: "75px" },
    tbPASPoliticalRiskScore: { title: 'Political Risk', width: '70px' },
    tbPASScaleScore: { title: "Scale Score", width: "75px" },
    tbPASTechnologyScore: { title: "Technology Score", width: "75px" },
    tbPASFamiliarityScore: { title: "Familiarity Score", width: "75px" },
    tbPASDependencyScore: { title: "Dependency Score", width: "75px" },
    tbPASRegulatoryScore: { title: "Regulatory Score", width: "75px" },
    tbPASMarketScore: { title: "Market Score", width: "75px" },
    tbPASAssessmentVersion: { title: "Assessment Version", width: "75px" },
    tbPASStatus: { title: "Status", width: "75px" },
    tbPASApprovalRequired: { title: "Approval Required", width: "75px" },
    tbPASAssessmentDate: { title: "Assessment Date", width: "75px" },
    tbPASAssessorName: { title: "Assessor Name", width: "75px" },
    blStart: { title: "BL Start", width: "75px" },
    blFinish: { title: "BL Finish", width: "75px" },
    blAStart: { title: "BL A Start", width: "75px" },
    blAFinish: { title: "BL A Finish", width: "75px" },
    blDuration: { title: "BL Duration", width: "50px" },
    blRemainingDuration: { title: "BL Remaining Duration", width: "75px" },
    blWork: { title: "BL Work", width: "50px" },
    blAWork: { title: "BL A Work", width: "50px" },
    blWorkRemaining: { title: "BL Work Remaining", width: "75px" },
    blPercentComplete: { title: "BL Percent Complete", width: "75px" },
    blCost: { title: "BL Cost", width: "50px" },
    blACost: { title: "BL A Cost", width: "50px" },
    blCostRemaining: { title: "BL Cost Remaining", width: "75px" },
    blStartVariance: { title: "BL Start Variance", width: "75px" },
    blFinishVariance: { title: "BL Finish Variance", width: "75px" },
    blCostVariance: { title: "BL Cost Variance", width: "75px" },
    blWorkVariance: { title: "BL Work Variance", width: "75px" },
    blDurationVariance: { title: "BL Duration Variance", width: "75px" },
    blResCostCode: { title: "BL Res Cost Code", width: "75px" },
    blResID: { title: "BL Res ID", width: "50px" },
    blCalendar: { title: "BL Calendar", width: "75px" },
    blPercentTimeOn: { title: "BL Percent Time On", width: "75px" },
    blCostType: { title: "BL Cost Type", width: "75px" },
    blPayRate: { title: "BL Pay Rate", width: "75px" },
    blSchEngOverride: { title: "BL Sch Eng Override", width: "75px" },
    blOwner: { title: "BL Owner", width: "75px" },
    blExpHoursPerWeek: { title: "BL Exp Hours Per Week", width: "75px" },
    blID: { title: "BL ID", width: "30px" },
    blName: { title: "BL Name", width: "175px" },
    blSelfKey2: { title: "BL Self Key 2", width: "50px" },
    blType: { title: "BL Type", width: "50px" },
    blL1: { title: "BL L1", width: "175px" },
    blL2: { title: "BL L2", width: "175px" },
    blL3: { title: "BL L3", width: "175px" },
    blL4: { title: "BL L4", width: "175px" },
    blL5: { title: "BL L5", width: "175px" },
    blHierarchyOrder: { title: "BL WBS", width: "30px" },
    blSubType: { title: "BL Sub Type", width: "75px" },
    blPredecessor: { title: "BL Predecessor", width: "75px" },
    blCustomerID: { title: "BL Customer ID", width: "75px" },
    blCostID: { title: "BL Cost ID", width: "75px" },
    blWbsDescription: { title: "BL Wbs Description", width: "175px" },
    blCoordTop: { title: "BL Coord Top", width: "75px" },
    blCoordLeft: { title: "BL Coord Left", width: "75px" },
    tbMDID: { title: "MDUID", width: "175px" },
    tbMDParent: { title: "Parent", width: "175px" },
    tbMDName: { title: "Name", width: "200px" },
    tbMDTypes: { title: "Type", width: "175px" },
    tbMDSubtype: { title: "SubType", width: "175px" },
    tbMDHierarchy: { title: "Hierarchy", width: "175px" },
    tbMDProjectType: { title: 'Initiative Type', width: '100px' },
    tbMDResID: { title: "ResID", width: "175px" },
    tbMDContingency: { title: "Contingency", width: "175px" },
    tbMDMitigationPlan: { title: 'Mitigation Plan', width: '300px' },
    tbMDMitigationStatus: { title: 'Mitigation Status', width: '100' },
    tbMDProbability: { title: 'Risk Probability', width: '150px' },
    tbMDImpact: { title: 'Risk Impact', width: '150px' },
    tbMDRiskResponseStrategy: { title: 'Risk Response Strategy', width: '300px' },
    tbMDContingencyPlan: { title: 'Contingency Plan', width: '300px' },
    tbMDTriggerEvent: { title: 'Trigger Event', width: '300px' },
    tbMDEarlyWarningIndicators: { title: 'Early Warning Indicators', width: '300px' },
    tbMDScore: { title: 'Rsk Score', width: '150px' },
    tbMDIssueCategory: { title: "Issue Category", width: "175px" },
    tbMDRiskCategory: { title: "Risk Category", width: "175px" },
    tbMDOther11: { title: "tbMDOther11", width: "175px" },
    tbMDPrerequisitesChecklist: { title: "Prerequisites Checklist", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },
    tbMDCategoryCR: { title: "CR Category", width: "175px" },
    tbMDCategoryTask: { title: "Task Category", width: "175px" },
    tbMDStatusTask: { title: "Task Status", width: "175px" },
    tbMDStageRIC: { title: "R&I Stage", width: "175px" },
    tbMDStateRIC: { title: "R&I State", width: "175px" },
    tbMDStatusRIC: { title: "R&I Status", width: "175px" },
    tbMDClientName: { title: "Client Name", width: "200px" },
    tbMDVendorName: { title: "Vendor / Supplier", width: "200px" },
    tbMDPurchaseOrderNumber: { title: "Purchase Order No.", width: "175px" },
    tbMDBillingType: { title: "Billing Type", width: "175px" },
    tbMDCostCenter: { title: "Cost Centre", width: "175px" },
    tbMDFundingSource: { title: "Funding Source", width: "175px" },
    tbMDBudgetFiscalYear: { title: "Budget Fiscal Year", width: "175px" },
    tbMDCurrencyCode: { title: "Currency", width: "175px" },
    tbMDBenefitOwner: { title: "Benefit Owner", width: "175px" },
    tbMDBenefitRealizationDate: { title: "Benefit Realisation Date", width: "175px" },
    tbMDBenefitType: { title: "Benefit Type", width: "175px" },
    tbMDValueStream: { title: "Value Stream", width: "200px" },
    tbMDCharterApprovedBy: { title: "Charter Approved By", width: "200px" },
    tbMDBaselineApprovedDate: { title: "Baseline Approved Date", width: "175px" },
    tbMDChangeRequestNumber: { title: "Change Request No.", width: "175px" },
    tbMDChangeImpactSummary: { title: "Change Impact Summary", width: "300px" },
    tbMDClosureReason: { title: "Closure Reason", width: "175px" },
    tbMDActualCloseDate: { title: "Actual Close Date", width: "175px" },
    tbMDLessonsLearned: { title: "Lessons Learned", width: "300px" },
    tbMDStatusSummary: { title: "Status Summary", width: "300px" },
    tbMDEscalationOwner: { title: "Escalation Owner", width: "200px" },
    tbMDDependsOnProject: { title: "Depends On Project", width: "175px" },
    tbMDBlockedReason: { title: "Blocked Reason", width: "200px" },
    tbMDBlockedSince: { title: "Blocked Since", width: "175px" },
    tbMDProductOwner: { title: "Product Owner", width: "200px" },
    tbMDScrumMaster: { title: "Scrum Master", width: "200px" },
    tbMDReleaseName: { title: "Release / PI", width: "175px" },
    tbMDDefinitionOfReady: { title: "Definition of Ready", width: "300px" },
    tbMDAcceptanceCriteria: { title: "Acceptance Criteria", width: "300px" },
    tbMDTestStatus: { title: "Test Status", width: "175px" },
    tbMDDefectCount: { title: "Open Defect Count", width: "175px" },
    tbMDComplianceRequirement: { title: "Compliance Requirement", width: "200px" },
};

// other likely unused fields
export const otherFields = {
    canvasNo: { title: "canvasNo", width: "175px" },
    tbMDOther2: { title: "Other 2", width: "75px" },
    tbMDExtSystemID1: { title: "Ext System ID 1", width: "75px" },
    tbMDSyncMaster: { title: "Sync Master", width: "75px" },
    tbMDOpUpdatedAt: { title: "OP Updated At", width: "75px" },
    tbMDSyncNotes: { title: "Sync Notes", width: "175px" },
    tbMDExtLink1: { title: "Ext Link 1", width: "75px" },
    tbMDOther3: { title: "Other 3", width: "75px" },
    canvasNo: { title: "canvasNo", width: "175px" },
    tbMDRefID: { title: "Ref ID", width: "75px" },
    tbMDAzureID: { title: "Azure ID", width: "75px" },
    tbMDPortfolio: { title: "Portfolio", width: "175px" },
    tbMDProgram: { title: "Program", width: "175px" },
    tbMDProgActivityAlignment: { title: "Prog Activity Alignment", width: "75px" },
    tbMDOther4: { title: "Other 4", width: "75px" },
    tbMDOther5: { title: "Other 5", width: "75px" },
    tbMDOther6: { title: "Other 6", width: "75px" },
    tbMDOther7: { title: "Other 7", width: "75px" },
    tbMDOther8: { title: "Other 8", width: "75px" },
    tbMDOther9: { title: "Other 9", width: "75px" },
    tbMDOther10: { title: "Other 10", width: "75px" },
    tbMDOther11: { title: "Other 11", width: "175px" },
    tbMDOther12: { title: "Other 12", width: "75px" },
};;;;

// not used for now, using the report Health directly
export const healthIndicators = [
    {
        "data": "tbID",
        title: "ID",
        "render": function (data, type, row) {
            // Return HTML that includes the icon and the data
            return '<i class="material-icons edit-icon" style="cursor: pointer; margin-right: 5px;">create</i>' + data;
        }
    },
    {
        "data": "tbMDStatus",
        title: "Status"
    },
    {
        "data": "tbMDHealth",
        title: "Sch. KPI",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Late":
                    return '<div title="Late" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-pink-600"></div>';
                case "Slipping":
                    return '<div title="Slipping" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Early":
                    return '<div title="Early" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "On schedule":
                    return '<div title="On schedule" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Completed":
                    return '<div title="Completed" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Not Assessed" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbMDHealthOverall",
        title: "Health Overall",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Red":
                    return '<div title="Health Overall - Red - Needs attention" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-red-600"></div>';
                case "Yellow":
                    return '<div title="Health Overall - Yellow - Watching closely" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Green":
                    return '<div title="Health Overall - Green - All Ok" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Health Overall - Not Assessed yet" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbName",
        title: "Name",
        width: "250px"
    },

    {
        "data": "tbStart",
        title: "Start",
        width: "100px"
    },
    {
        "data": "tbFinish",
        title: "Finish",
        width: "100px"
    },
    {
        "data": "tbMDHealthHours",
        title: "Health Hours",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Red":
                    return '<div title="Hours - Red - Needs attention" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-red-600"></div>';
                case "Yellow":
                    return '<div title="Hours - Yellow - Watching closely" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Green":
                    return '<div title="Hours - Green - All Ok" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Hours - Not Assessed yet" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbMDHealthScope",
        title: "Health Scope",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Red":
                    return '<div title="Scope - Red - Needs attention" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-red-600"></div>';
                case "Yellow":
                    return '<div title="Scope - Yellow - Watching closely" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Green":
                    return '<div title="Scope - Green - All Ok" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Scope - Not Assessed yet" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbMDHealthCost",
        title: "Health Cost",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Red":
                    return '<div title="Cost - Red - Needs attention" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-red-600"></div>';
                case "Yellow":
                    return '<div title="Cost - Yellow - Watching closely" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Green":
                    return '<div title="Cost - Green - All Ok" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Cost - Not Assessed yet" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbMDHealthIssues",
        title: "Health Issues",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Red":
                    return '<div title="Issues - Red - Needs attention" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-red-600"></div>';
                case "Yellow":
                    return '<div title="Issues - Yellow - Watching closely" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Green":
                    return '<div title="Issues - Green - All Ok" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Issues - Not Assessed yet" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbMDHealthRisk",
        title: "Health Risk",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Red":
                    return '<div title="Risk - Red - Needs attention" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-red-600"></div>';
                case "Yellow":
                    return '<div title="Risk - Yellow - Watching closely" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Green":
                    return '<div title="Risk - Green - All Ok" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Risk - Not Assessed yet" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbMDHealthSchedule",
        title: "Health Schedule",
        width: "75px",
        render: function (data, type, row, meta) {
            switch (data) {
                case "Red":
                    return '<div title="Schedule - Red - Needs attention" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-red-600"></div>';
                case "Yellow":
                    return '<div title="Schedule - Yellow - Watching closely" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-yellow-400"></div>';
                case "Green":
                    return '<div title="Schedule - Green - All Ok" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-green-600"></div>';
                case "Not Assessed":
                    return '<div title="Schedule - Not Assessed yet" class="tw-w-6 tw-h-6 tw-rounded-full tw-bg-gray-300"></div>';
                default:
                    return data;
            }
        }
    },
    {
        "data": "tbMDEscalationLevel",
        title: "Escalation Level",
        width: "75px",
    },
    {
        "data": "tbPercentComplete",
        title: "Percent Complete",
        width: "75px",
    },
    {
        "data": "tbBudgetHours",
        title: "Budget Hours",
        width: "75px",
    },
    {
        "data": "tbWork",
        title: "Work",
        width: "75px",
    },
    {
        "data": "tbAWork",
        title: "Actual Work",
        width: "75px",
    },
    {
        "data": "tbWorkRemaining",
        title: "Work Remaining",
        width: "75px",
    },
    {
        "data": "tbDuration",
        title: "Duration",
        width: "75px",
    },
    {
        "data": "tbRemainingDuration",
        title: "Remaining Duration",
        width: "75px",
    },
    {
        "data": "tbAStart",
        title: "Actual Start",
        width: "100px"
    },
    {
        "data": "tbAFinish",
        title: "Actual Finish",
        width: "100px"
    },
    {
        "data": "tbOwner",
        title: "Owner",
        width: "120px"
    },
    {
        "data": "tbMDPM",
        title: "PM",
        width: "120px",
    },
    {
        "data": "tbMDPriority",
        title: "Priority",
        width: "75px",
    },

    {
        "data": "tbMDProjectNumber",
        title: "Project Number",
        width: "75px",
    },
    {
        "data": "tbMDProduct",
        title: "Product",
        width: "150px"
    },

    {
        "data": "tbMDState",
        title: "State",
        width: "75px",
    }, {
        "data": "tbHierarchyOrder",
        title: "Hierarchy",
        width: "75px",
    },
    {
        "data": "tbSelfKey2",
        title: "Parent ID",
        width: "75px",
    },
]


// resource pool not used for now
// Tags (picklist values) tabular view. One row per tbTags row - a single value
// inside one picklist. Order follows how the list is read: which picklist, what
// the value is, then the field it drives, then housekeeping and the OpenProject
// value mapping.
export const tagColumns = {
    tbTagID: { title: 'ID', width: '70px' },
    tbTagGroup: { title: 'Picklist', width: '150px' },
    tbTagName: { title: 'Value', width: '170px' },
    tbTagNameShort: { title: 'Short', width: '90px' },
    tbTagSortOrder: { title: 'Sort', width: '60px' },
    tbTagTbInternalName: { title: 'Drives Field', width: '160px' },
    tbTagPurpose: { title: 'Purpose', width: '200px' },
    tbTagDescription: { title: 'Description', width: '200px' },
    tbTagEntity: { title: 'Entity', width: '100px' },
    tbTagPopular: { title: 'Popular', width: '80px' },
    tbTagOwner: { title: 'Owner', width: '110px' },
    tbTagOpTagName: { title: 'OP Value', width: '130px' },
    tbTagOpCustomOptionID: { title: 'OP Option ID', width: '110px' },
    tbTagLastModified: { title: 'Modified', width: '110px' },
};

export const resourceColumns = {
    tbResID: { title: 'ID', width: '80px' },
    tbResName: { title: 'Full Name', width: '150px' },
    tbResPrimaryRole: { title: 'Role', width: '100px' },
    tbResResourceCalendar: { title: 'Res Cal', width: '50px' },
    tbResPercentGeneralAvailability: { title: '% Avail.', width: '50px' },
    tbResQuantity: { title: 'Qty', width: '60px' },
    tbResLabourType: { title: 'Type', width: '60px' },
    tbResPartTimeFullTime: { title: 'PT/FT', width: '60px' },
    tbResResourceType: { title: 'Type', width: '60px' },
    tbResPrimarySkill: { title: 'Skill', width: '150px' },
    tbResNameShort: { title: 'Short Name', width: '50px' },
    tbResDaysNotAvailableByMonth: { title: 'Vacation (Wk-Days Off)', width: '50px' },
    tbResStart: { title: 'Hire Date', width: '50px' },
    tbResFinish: { title: 'Finish', width: '50px' },
    tbResMonth1: { title: 'Month 1', width: '50px' },
    tbResMonth2: { title: 'Month 2', width: '50px' },
    tbResMonth3: { title: 'Month 3', width: '50px' },
    tbResMonth4: { title: 'Month 4', width: '50px' },
    tbResMonth5: { title: 'Month 5', width: '50px' },
    tbResMonth6: { title: 'Month 6', width: '50px' },
    tbResMonth7: { title: 'Month 7', width: '50px' },
    tbResMonth8: { title: 'Month 8', width: '50px' },
    tbResMonth9: { title: 'Month 9', width: '50px' },
    tbResMonth10: { title: 'Month 10', width: '50px' },
    tbResMonth11: { title: 'Month 11', width: '50px' },
    tbResMonth12: { title: 'Month 12', width: '50px' },
    tbResMonth13: { title: 'Month 13', width: '50px' },
    tbResMonth14: { title: 'Month 14', width: '50px' },
    tbResMonth15: { title: 'Month 15', width: '50px' },
    tbResMonth16: { title: 'Month 16', width: '50px' },
    tbResMonth17: { title: 'Month 17', width: '50px' },
    tbResMonth18: { title: 'Month 18', width: '50px' },
    tbResMonth19: { title: 'Month 19', width: '50px' },
    tbResMonth20: { title: 'Month 20', width: '50px' },
    tbResMonth21: { title: 'Month 21', width: '50px' },
    tbResMonth22: { title: 'Month 22', width: '50px' },
    tbResMonth23: { title: 'Month 23', width: '50px' },
    tbResMonth24: { title: 'Month 24', width: '50px' },
    tbResEmail: { title: 'Email', width: '150px' },
    tbResDepartment: { title: 'Department', width: '150px' },
    tbResManager: { title: 'Manager', width: '150px' },
    tbResSupervisor: { title: 'Supervisor', width: '150px' },
    tbResTeam: { title: 'Team', width: '120px' },
    tbResLocation: { title: 'Location', width: '120px' },
    tbResTeamLeader: { title: 'Team Leader', width: '150px' },
    tbResResourceClass: { title: 'Class', width: '120px' },
    tbResCostCode: { title: 'Cost Code', width: '100px' },
    tbResLastModified: { title: 'Modified', width: '110px' },


};




/* Project Assessment Score */
export const pasFields = {
    tbPASTeamSize: { title: "Team Size", width: "75px" },
    tbPASStakeholderCount: { title: "Stakeholder Count", width: "75px" },
    tbPASTechnologyNovelty: { title: "Technology Novelty", width: "75px" },
    tbPASTeamTechExperience: { title: "Team Tech Experience", width: "75px" },
    tbPASProjectSimilarity: { title: "Project Similarity", width: "75px" },
    tbPASDomainExperience: { title: "Domain Experience", width: "75px" },
    tbPASExternalIntegrations: { title: "External Integrations", width: "75px" },
    tbPASVendorDependencies: { title: "Vendor Dependencies", width: "75px" },
    tbPASCrossTeamCollaboration: { title: "Cross Team Collaboration", width: "75px" },
    tbPASRegulatoryApprovals: { title: "Regulatory Approvals", width: "75px" },
    tbPASMarketTiming: { title: "Market Timing", width: "75px" },
    tbPASProjectType: { title: "Project Type", width: "75px" },
    tbPASOverallFeasibilityScore: { title: 'PAS Score', width: '50px' },
    tbPASComplexityScore: { title: "Complexity Score", width: "75px" },
    tbPASRiskScore: { title: "PAS Risk Score", width: "75px" },
    tbPASPoliticalRiskScore: { title: 'Political Risk', width: '70px' },
    tbPASScaleScore: { title: "Scale Score", width: "75px" },
    tbPASTechnologyScore: { title: "Technology Score", width: "75px" },
    tbPASFamiliarityScore: { title: "Familiarity Score", width: "75px" },
    tbPASDependencyScore: { title: "Dependency Score", width: "75px" },
    tbPASRegulatoryScore: { title: "Regulatory Score", width: "75px" },
    tbPASMarketScore: { title: "Market Score", width: "75px" },
    tbPASAssessmentVersion: { title: "Assessment Version", width: "75px" },
    tbPASStatus: { title: "Status", width: "75px" },
    tbPASApprovalRequired: { title: "Approval Required", width: "75px" },
    tbPASAssessmentDate: { title: "Assessment Date", width: "75px" },
    tbPASAssessorName: { title: "Assessor Name", width: "75px" },
    tbMDComplianceRequirement: { title: "Compliance Requirement", width: "200px" },
};;;;

export const aiPromptFields = {
    tbID: { title: 'ID', width: '30px' },
    tbSelfKey2: { title: 'Parent ID', width: '30px' },
    tbType: { title: 'Type', width: '120px' },
    tbSubType: { title: "Sub Type", width: "75px" },
    tbCoordTop: { title: "Coord Top", width: "75px" },
    tbName: { title: 'Name of Item', width: '300px' },
    tbMDDescription: { title: "Description.", width: "275px" },
    tbMDProduct: { title: 'Product', width: '100px' },
    tbMDNotes: { title: "Notes.", width: "275px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "275px" },
    tbMDProblemOpportunity: { title: "Problem Opportunity", width: "175px" },
    tbMDObjectivesAndScope: { title: "Objectives And Scope", width: "175px" },
    tbMDOptionsAnalysis: { title: "Options Analysis", width: "175px" },
    tbMDBackgroundInfo: { title: "Background Info", width: "175px" },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbWork: { title: 'Work', width: '50px' },
    tbMDStatus: { title: 'Status', width: '100px' },
    tbStart: { title: 'Start', width: '150px' },
    tbFinish: { title: 'Finish', width: '150px' },
    tbDuration: { title: 'Dur', width: '100px' },
    tbPASTeamSize: { title: "Team Size", width: "75px" },
    tbPASStakeholderCount: { title: "Stakeholder Count", width: "75px" },
    tbPASTechnologyNovelty: { title: "Technology Novelty", width: "75px" },
    tbPASTeamTechExperience: { title: "Team Tech Experience", width: "75px" },
    tbPASProjectSimilarity: { title: "Project Similarity", width: "75px" },
    tbPASDomainExperience: { title: "Domain Experience", width: "75px" },
    tbPASExternalIntegrations: { title: "External Integrations", width: "75px" },
    tbPASVendorDependencies: { title: "Vendor Dependencies", width: "75px" },
    tbPASCrossTeamCollaboration: { title: "Cross Team Collaboration", width: "75px" },
    tbPASRegulatoryApprovals: { title: "Regulatory Approvals", width: "75px" },
    tbPASMarketTiming: { title: "Market Timing", width: "75px" },
    tbPASProjectType: { title: "Project Type", width: "75px" },
    tbPASOverallFeasibilityScore: { title: "Overall Feasibility Score", width: "75px" },

};

// =====================================================================
//  aiUpdatableFields — the ONLY fields AI may write on an existing row
// ---------------------------------------------------------------------
//  Used by the L2 AI Create Assistant's "Update this Project's fields"
//  mode (scripts/ai/aiCreateUpdateFields.js). This is deliberately its
//  own set and not a report column set: adding a field here must not
//  change what any report shows, and vice versa.
//
//  label  - what the USER calls the field. Users never type internal
//           names: a markdown "## heading" and a "Label: value" directive
//           are both matched against this, so it must read like the forms.
//  write  - 'mapped'    AI may fill it from the pasted text, and the user
//                       may also name it explicitly.
//           'directive' AI may NEVER infer it from prose - it is written
//                       only when the user names the field. Judgement
//                       calls that belong to the PM (status, health,
//                       priority, product, financial bands).
//  number - true when the field takes a plain number (see CLAUDE.md:
//           numeric fields are 0, never null or "na").
//
//  HOW A FIELD BEHAVES is NOT declared here. Picklist / people / date /
//  text is resolved at runtime by editKindForField() in
//  reports/editableCells.js, exactly as the inline grids resolve it, so a
//  field validates identically wherever it is edited. To give a field a
//  picklist, map it in the Tags admin (tbTagTbInternalName -> tbTagGroup)
//  - never in code (CLAUDE.md, MCTT rule 5). A field with no mapping
//  falls back to free text.
//
//  DELIBERATELY ABSENT: schedule, cost and progress fields (they drive the
//  scheduling engines - see docsOtherNew/AI_Project_Status_Update_Module_Brief.md),
//  calculated fields, identity/system fields, sync-owned fields, and the
//  Risk/Issue fields (meaningless on a Project).
//  Full rationale: docsOtherNew/AI_Update_Project_Fields_Plan.md
// =====================================================================
export const aiUpdatableFields = {
    // --- Charter narrative -------------------------------------------
    tbMDDescription: { label: "Description", write: "mapped" },
    tbMDExecutiveSummary: { label: "Executive Summary", write: "mapped" },
    tbMDProblemOpportunity: { label: "Problem Opportunity", write: "mapped" },
    tbMDBackgroundInfo: { label: "Background Info", write: "mapped" },
    tbMDObjectivesAndScope: { label: "Objectives And Scope", write: "mapped" },
    tbMDSuccessCriteria: { label: "Success Criteria", write: "mapped" },
    tbMDKeyProjectMetrics: { label: "Key Project Metrics", write: "mapped" },
    tbMDCapabilitiesNeeded: { label: "Capabilities Needed", write: "mapped" },
    tbMDKeyDependencies: { label: "Key Dependencies", write: "mapped" },
    tbMDPrerequisitesChecklist: { label: "Prerequisites Checklist", write: "mapped" },
    tbMDExpectedBenefits: { label: "Expected Benefits", write: "mapped" },
    tbMDValueProposition: { label: "Value Proposition", write: "mapped" },
    tbMDCostBenefitAnalysis: { label: "Cost Benefit Analysis", write: "mapped" },
    tbMDConsequence: { label: "Consequence", write: "mapped" },
    tbMDConstraintsAssumptions: { label: "Constraints Assumptions", write: "mapped" },
    tbMDStakeholderDescription: { label: "Stakeholder Description", write: "mapped" },
    tbMDOptionsAnalysis: { label: "Options Analysis", write: "mapped" },
    tbMDMarketAnalysis: { label: "Market Analysis", write: "mapped" },
    tbMDImplementationApproach: { label: "Implementation Approach", write: "mapped" },
    tbMDKeyRecommendations: { label: "Key Recommendations", write: "mapped" },
    tbMDDecisionsRequired: { label: "Decisions Required", write: "mapped" },
    tbMDNextSteps: { label: "Next Steps", write: "mapped" },
    tbMDNotes: { label: "Notes", write: "mapped" },
    tbMDNotesProject: { label: "Notes Project", write: "mapped" },

    // --- Commentary: the USER'S own content only, never AI-authored ---
    tbMDScheduleCommentary: { label: "Schedule Commentary", write: "mapped" },
    tbMDBudgetCommentary: { label: "Budget Commentary", write: "mapped" },
    tbMDScopeCommentary: { label: "Scope Commentary", write: "mapped" },
    tbMDResourceCommentary: { label: "Resource Commentary", write: "mapped" },
    tbMDFinancialCommentary: { label: "Financial Commentary", write: "mapped" },

    // --- Attribution --------------------------------------------------
    tbMDExSponsor: { label: "Executive Sponsor", write: "mapped" },
    tbMDPM: { label: "Project Manager", write: "mapped" },
    tbMDSponsoringDepartment: { label: "Sponsoring Department", write: "mapped" },
    tbMDBusinessOwner: { label: "Business Owner", write: "mapped" },
    tbMDPrimaryContact: { label: "Primary Contact", write: "mapped" },
    tbMDContactNumber: { label: "Contact Number", write: "mapped" },
    tbMDWrittenBy: { label: "Written By", write: "mapped" },
    tbMDProjectNumber: { label: "Project Number", write: "mapped" },
    tbMDPrimaryLineOfBusiness: { label: "Primary Line Of Business", write: "mapped" },
    tbMDSeniorLevelCommitment: { label: "Senior Level Commitment", write: "mapped" },
    tbMDCharterDateApproved: { label: "B Case Date Approved", write: "mapped" },

    // --- Roles: validated against the LIVE resource pool --------------
    // (these are in PEOPLE_PICKER_FIELDS, so a value must be a real Human)
    tbMDBusinessAdvisor: { label: "Business Advisor", write: "mapped" },
    tbMDDeliveryManager: { label: "Delivery Manager", write: "mapped" },
    tbMDOrgManager: { label: "Org Manager", write: "mapped" },
    tbMDStageApprover: { label: "Stage Approver", write: "mapped" },
    // A TEAM, not a person - stays a tbTags picklist
    tbMDResponsibleTeam: { label: "Responsible Team", write: "mapped" },

    // --- Investment classification ------------------------------------
    tbMDInvestmentCategory: { label: "Investment Category", write: "mapped" },
    tbMDInvestmentObjective: { label: "Investment Objective", write: "mapped" },
    tbMDInvestmentStrategy: { label: "Investment Strategy", write: "mapped" },
    tbMDInvestmentInitiative: { label: "Investment Initiative", write: "mapped" },
    tbMDProjectType: { label: "Initiative Type", write: "mapped" },
    // Assigning a product is a deliberate act, separate from portfolio
    // investment classification - the user must name it.
    tbMDProduct: { label: "Product", write: "directive" },

    // --- Sizing and estimation ----------------------------------------
    tbMDROMEstimate: { label: "Budget Estimate", write: "mapped" },
    tbMDEstimationClass: { label: "Estimation Class", write: "mapped" },
    tbMDSize: { label: "Size", write: "mapped" },
    tbMDWeighting: { label: "Weighting", write: "mapped", number: true },

    // --- Financial bands: banded picklists, PM judgement ---------------
    tbMDNetPresentValue: { label: "Net Present Value", write: "directive" },
    tbMDInternalRateOfReturn: { label: "Internal Rate of Return", write: "directive" },
    tbMDPaybackPeriod: { label: "Payback Period", write: "directive" },
    tbMDBenefitCostRatio: { label: "Benefit Cost Ratio", write: "directive" },

    // --- Governance: status, health, priority --------------------------
    // Directive-only by design: a health rating is the PM's call, never
    // something AI infers from the tone of a charter.
    tbMDStatus: { label: "Status", write: "directive" },
    tbMDHealth: { label: "Health", write: "directive" },
    tbMDPriority: { label: "Priority", write: "directive" },
    tbMDPhase: { label: "Phase", write: "directive" },
    tbMDStage: { label: "Stage", write: "directive" },
    tbMDGate: { label: "Gate", write: "directive" },
    tbMDHealthOverall: { label: "Health Overall", write: "directive" },
    tbMDHealthScope: { label: "Health Scope", write: "directive" },
    tbMDHealthCost: { label: "Health Cost", write: "directive" },
    tbMDHealthSchedule: { label: "Health Schedule", write: "directive" },
    tbMDHealthRisk: { label: "Health Risk", write: "directive" },
    tbMDHealthIssues: { label: "Health Issues", write: "directive" },
    tbMDHealthHours: { label: "Health Hours", write: "directive" },
};

export const aiResultFields = {
    tbMDResourceCommentary: { title: "Resource C", width: "175px" },
    tbMDPrerequisitesChecklist: { title: "Prereqs", width: "175px" },
    tbMDKeyDependencies: { title: "Key Dep", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial C", width: "175px" },
    tbMDScopeCommentary: { title: "Scope C", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget C", width: "175px" },
    tbMDScheduleCommentary: { title: "Sched C", width: "175px" },
    tbMDValueProposition: { title: "Value Proposition", width: "175px" },
    tbMDSuccessCriteria: { title: "Success Criteria", width: "175px" },
    tbMDDecisionsRequired: { title: "Decisions Required", width: "175px" },
    tbMDKeyRecommendations: { title: "Key Recommendations", width: "175px" },
    tbMDMarketAnalysis: { title: "Market Analysis", width: "175px" },
    tbMDKeyProjectMetrics: { title: "Key Project Metrics", width: "175px" },
    tbMDCapabilitiesNeeded: { title: "Capabilities Needed", width: "175px" },
    tbMDConsequence: { title: "Consequence", width: "175px" },
    tbMDExpectedBenefits: { title: "Expected Benefits", width: "175px" },
    tbMDConstraintsAssumptions: { title: "Constraints Assumptions", width: "175px" },
    tbMDCostBenefitAnalysis: { title: "Cost Benefit Analysis", width: "175px" },
    tbMDStakeholderDescription: { title: "Stakeholder Description", width: "175px" },
    tbMDImplementationApproach: { title: "Implementation Approach", width: "175px" },
    tbMDNextSteps: { title: "Next Steps", width: "175px" },
    tbMDPortfolioImpactAnalysis: { title: "Pf impact", width: "175px" },
    tbMDShowIn: { title: "Show in", width: "175px" },

};

// =====================================================================
// MASTER column-set registry — the single source of truth for every
// report's column-set picker. Imported by all reports that expose a
// #...ColumnPicker so they share one list. Each report used to keep its
// own local COLUMN_SETS (now commented out in each file for easy revert).
//
// NOTE: this must be declared AFTER all the field-set consts above — a
// const is not initialized until its line executes, so referencing these
// objects any earlier (e.g. at the very top of the module) throws a
// ReferenceError at import time.
export const essentialFacts = {
    tbMDPM: { title: 'PM', width: '100px' },
    tbMDExSponsor: { title: 'Ex Sponsor', width: '100px' },
    tbMDSeniorLevelCommitment: { title: "Senior Level Commitment", width: "175px" },
    tbMDProjectNumber: { title: 'Project Number', width: '100px' },
    tbMDProduct: { title: 'Product', width: '100px' },
    tbMDCustomerID: { title: "Customer ID", width: "75px" },
    tbMDWBS: { title: "WBS No", width: "50" },
    tbMDWbsDescription: { title: "Wbs Description", width: "175px" },
    tbMDDescription: { title: "Description", width: "375px" },
};;;

export const statusApprovalsEscalation = {
    tbMDStatus: { title: 'Status', width: '100px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
    tbMDEscalationLevel: { title: 'Escalation', width: '120px' },
    tbMDEscalationOwner: { title: "Escalation Owner", width: "200px" },
    tbMDPhase: { title: 'Phase', width: '100px' },
    tbMDState: { title: 'State', width: '100px' },
    tbMDStage: { title: 'Stage', width: '100px' },
    tbMDStageApprover: { title: "Stage Approver", width: "75px" },
    tbMDPriority: { title: 'Priority', width: '100px' },
    tbMDCategory: { title: 'Category', width: '100px' },
    tbMDBaselineApprovedDate: { title: "Baseline Approved Date", width: "175px" },
    tbMDDependsOnProject: { title: "Depends On Project", width: "175px" },
    tbMDBlockedReason: { title: "Blocked Reason", width: "200px" },
    tbMDBlockedSince: { title: "Blocked Since", width: "175px" },
    tbMDClosureReason: { title: "Closure Reason", width: "175px" },
    tbMDActualCloseDate: { title: "Actual Close Date", width: "175px" },
    tbMDExecutiveSummary: { title: "Executive Summary", width: "275px" },
    tbMDStatusSummary: { title: "Status Summary", width: "300px" },
    tbMDLessonsLearned: { title: "Lessons Learned", width: "300px" },
    tbMDNotesWorkflow: { title: "Notes Workflow", width: "175px" },
    tbMDScopeCommentary: { title: "Scope Commentary", width: "175px" },
    tbMDScheduleCommentary: { title: "Schedule Commentary", width: "175px" },
    tbMDBudgetCommentary: { title: "Budget Commentary", width: "175px" },
    tbMDResourceCommentary: { title: "Resource Commentary", width: "175px" },
    tbMDFinancialCommentary: { title: "Financial Commentary", width: "175px" },
};;;

export const reportingHealth = {
    tbMDShowIn: { title: "Show In Report", width: "300px" },
    tbMDCategoryTask: { title: "Task Category", width: "175px" },
    tbMDStatusTask: { title: "Task Status", width: "175px" },
    tbMDTestStatus: { title: "Test Status", width: "175px" },
    tbMDGate: { title: 'Gate', width: '100px' },
    tbMDPrimaryContact: { title: 'Primary Contact', width: '100px' },
    tbMDDepartment: { title: 'Department', width: '100px' },
    tbMDHealthOverall: { title: "Health Overall", width: "75px" },
    tbMDHealthScope: { title: "Health Scope", width: "75px" },
    tbMDHealthCost: { title: "Health Cost", width: "75px" },
    tbMDHealthIssues: { title: "Health Issues", width: "75px" },
    tbMDHealthRisk: { title: "Health Risk", width: "75px" },
    tbMDHealthSchedule: { title: "Health Schedule", width: "75px" },
    tbMDHealthHours: { title: "Health Hours", width: "75px" },
    tbMDSortOrder: { title: "Sort Order", width: "75px" },
    tbMDtbLastModified: { title: "tb Last Modified", width: "75px" },
    tbMDLastModified: { title: "Modified", width: "110px" },
    tbMDNameShort: { title: 'Name Short', width: '100px' },
    tbMDDefectCount: { title: "Open Defect Count", width: "175px" },
    tbMDNotesProject: { title: "Notes Project", width: "275px" },
    tbMDNotes: { title: "Notes", width: "275px" },
};;;

export const costScheduleEstimates = {
    tbBudgetCost: { title: 'Budget Cost', width: '50px' },
    tbBudgetHours: { title: 'Budget Hours', width: '50px' },
    tbMDProjectType: { title: 'Initiative Type', width: '100px' },
    tbMDRiskVsSizeAndComplexity: { title: 'Risk Vs Size And Complexity', width: '100px' },
    tbMDROMEstimate: { title: 'Budget Estimate', width: '100px' },
    tbMDEstimationClass: { title: 'Estimation Class', width: '100px' },
    tbMDSize: { title: 'Size', width: '100px' },
    tbMDWeighting: { title: 'Weighting', width: '100px' },
};;;

export const clientCommercialFunding = {
    tbMDContractNumber: { title: "Contract Number", width: "75px" },
    tbMDClientName: { title: "Client Name", width: "200px" },
    tbMDVendorName: { title: "Vendor / Supplier", width: "200px" },
    tbMDPurchaseOrderNumber: { title: "Purchase Order No.", width: "175px" },
    tbMDBillingType: { title: "Billing Type", width: "175px" },
    tbMDCostCenter: { title: "Cost Centre", width: "175px" },
    tbMDFundingSource: { title: "Funding Source", width: "175px" },
    tbMDBudgetFiscalYear: { title: "Budget Fiscal Year", width: "175px" },
    tbMDCurrencyCode: { title: "Currency", width: "175px" },
};;;

export const charterBusinessJustification = {
    tbMDBusinessOwner: { title: "Business Owner", width: "75px" },
    tbMDBackgroundInfo: { title: "Background Info", width: "175px" },
    tbMDCapabilitiesNeeded: { title: "Capabilities Needed", width: "175px" },
    tbMDConsequence: { title: "Consequence", width: "175px" },
    tbMDExpectedBenefits: { title: "Expected Benefits", width: "175px" },
    tbMDProblemOpportunity: { title: "Problem Opportunity", width: "175px" },
    tbMDConstraintsAssumptions: { title: "Constraints Assumptions", width: "175px" },
    tbMDCostBenefitAnalysis: { title: "Cost Benefit Analysis", width: "175px" },
    tbMDStakeholderDescription: { title: "Stakeholder Description", width: "175px" },
    tbMDWrittenBy: { title: "Written By", width: "75px" },
    tbMDOptionsAnalysis: { title: "Options Analysis", width: "175px" },
    tbMDKeyDependencies: { title: "Key Dependencies", width: "175px" },
    tbMDValueProposition: { title: "Value Proposition", width: "175px" },
    tbMDSuccessCriteria: { title: "Success Criteria", width: "175px" },
    tbMDDecisionsRequired: { title: "Decisions Required", width: "175px" },
    tbMDKeyRecommendations: { title: "Key Recommendations", width: "175px" },
    tbMDMarketAnalysis: { title: "Market Analysis", width: "175px" },
    tbMDPortfolioImpactAnalysis: { title: "Portfolio Impact Analysis", width: "175px" },
    tbMDKeyProjectMetrics: { title: "Key Project Metrics", width: "175px" },
    tbMDObjectivesAndScope: { title: "Objectives And Scope", width: "175px" },
    tbMDImplementationApproach: { title: "Implementation Approach", width: "175px" },
    tbMDNextSteps: { title: "Next Steps", width: "175px" },
    tbMDVersion: { title: "B Case Version", width: "175px" },
    tbMDCharterDateApproved: { title: "B Case Date Approved", width: "175px" },
    tbMDPrerequisitesChecklist: { title: "Prerequisites Checklist", width: "175px" },
    tbMDCharterApprovedBy: { title: "Charter Approved By", width: "200px" },
};;;

export const investmentAlignmentSection = {
    tbMDInvestmentCategory: { title: 'Investment Category', width: '120px' },
    tbMDInvestmentInitiative: { title: 'Investment Initiative', width: '120px' },
    tbMDInvestmentObjective: { title: 'Investment Objective', width: '120px' },
    tbMDInvestmentStrategy: { title: 'Investment Strategy', width: '120px' },
    tbMDYesNoSelector: { title: 'Selected YN', width: '100px' },
    tbMDPriorityStrategic: { title: 'SV Score', width: '50' },
    tbMDCostbarsScore: { title: 'AE Score', width: '50' },
    tbMDFinancialScore: { title: 'Financial Score', width: '50' },
    tbMDDecisionStrategic: { title: 'Decision (By system)', width: '100px' },
    tbMDDecisionNotes: { title: 'Decision Results', width: '350px' },
};;;

export const benefitsFinancialValue = {
    tbMDBenefitCostRatio: { title: 'BCR.', width: '150px' },
    tbMDEconomicValueAdded: { title: 'EVA', width: '150px' },
    tbMDInternalRateOfReturn: { title: 'IRR', width: '150px' },
    tbMDSunkCosts: { title: 'Sunk Costs', width: '150px' },
    tbMDNetPresentValue: { title: 'NPV', width: '150px' },
    tbMDOpportunityCost: { title: 'Opp. Cost.', width: '150px' },
    tbMDPaybackPeriod: { title: 'Payback P.', width: '150px' },
    tbMDBenefitOwner: { title: "Benefit Owner", width: "175px" },
    tbMDBenefitRealizationDate: { title: "Benefit Realisation Date", width: "175px" },
    tbMDBenefitType: { title: "Benefit Type", width: "175px" },
    tbMDValueStream: { title: "Value Stream", width: "200px" },
};;;

// =====================================================================
// What the General Tabular View opens with: 12 columns that fit a screen (Jim, 29 Dec 2026).
export const mainColumns = {
    tbHierarchyOrder: { title: 'Hierarchy No.', width: '80px' },
    tbID: { title: 'ID', width: '30px' },
    tbName: { title: 'Name', width: '300px' },
    tbType: { title: 'Type', width: '80px' },
    tbOwner: { title: 'Owner', width: '120px' },
    tbStart: { title: 'Start', width: '110px' },
    tbFinish: { title: 'Finish', width: '110px' },
    tbDuration: { title: 'Dur', width: '50px' },
    tbPercentComplete: { title: '% Complete', width: '75px' },
    tbWork: { title: 'Hours', width: '50px' },
    tbMDStatus: { title: 'Status', width: '110px' },
    tbMDHealth: { title: 'Sch. Status', width: '100px' },
};

export const COLUMN_SETS = {
    mainColumns:         { label: 'Main Columns',              config: mainColumns },
    defaultFields:       { label: 'Default Fields',            config: defaultFields },
    projectsMetaData:    { label: 'Projects MetaData',         config: projectsMetaData },
    subProjectsMetaData: { label: 'SubProjects MetaData',      config: subProjectsMetaData },
    tasksMetaData:       { label: 'Tasks MetaData',            config: tasksMetaData },
    allocationsMetaData: { label: 'Allocations MetaData',      config: allocationsMetaData },
    agileStandard:       { label: 'Agile Standard',           config: agileStandard },
    agileAdvanced:       { label: 'Agile Advanced',           config: agileAdvanced },
    scheduleStandard:    { label: 'Schedule Standard',         config: scheduleStandard },
    scheduleAdvanced:    { label: 'Schedule Advanced',         config: scheduleAdvanced },
    varianceColumnsAdv:  { label: 'Variance Columns Advanced', config: varianceColumnsAdv },
    varianceColumnsStd:  { label: 'Variance Columns Standard', config: varianceColumnsStd },
    ppmStandard:         { label: 'PPM Standard',              config: ppmStandard },
    ppmAdvanced:         { label: 'PPM Advanced',              config: ppmAdvanced },
    pasFields:           { label: 'PAS Fields',                config: pasFields },
    investmentMetadata:  { label: 'Investment Metadata',       config: investmentMetadata },
    projectCharter:      { label: 'Project Charter',           config: projectCharter },
    randiColumns:        { label: 'Risks Issues CRs',    config: randiColumns },
    notesColumns:        { label: 'Notes Columns',             config: notesColumns },
    allColumns:          { label: 'All Columns',               config: allColumns },
    otherFields:         { label: 'Other Fields',              config: otherFields },
    portfolioMetaData:    { label: 'Portfolio MetaData',         config: portfolioMetaData },
    essentialFacts:       { label: 'Essential Facts',            config: essentialFacts },
    statusApprovalsEscalation: { label: 'Status Approvals & Escalation',  config: statusApprovalsEscalation },
    reportingHealth:      { label: 'Reporting & Health',         config: reportingHealth },
    costScheduleEstimates: { label: 'Cost & Schedule Estimates',  config: costScheduleEstimates },
    clientCommercialFunding: { label: 'Client Commercial Funding',  config: clientCommercialFunding },
    charterBusinessJustification: { label: 'Charter & Business Justification',  config: charterBusinessJustification },
    investmentAlignmentSection: { label: 'Investment Alignment Section',  config: investmentAlignmentSection },
    benefitsFinancialValue: { label: 'Benefits & Financial Value',  config: benefitsFinancialValue },
};

// Build an ordered SUBSET of the master COLUMN_SETS for a single report's
// picker. Pass the keys (in the order the report should list them); unknown
// keys are skipped with a console warning. This lets every report share the
// master registry (one source of truth) while choosing which sets it offers.
//   const COLUMN_SETS = pickColumnSets('defaultFields', 'scheduleStandard');
export function pickColumnSets(...keys) {
    const out = {};
    for (const key of keys) {
        if (COLUMN_SETS[key]) {
            out[key] = COLUMN_SETS[key];
        } else {
            console.warn(`%cpickColumnSets: unknown column-set key "${key}"`, 'color: orange;');
        }
    }
    return out;
}

// Fields Values tabular view - one row per field placed on one FOCD form.
// dfName is the join key into tbSchema and is never editable; dfID is the key.
export const fieldsValuesColumns = {
    dfID: { title: 'ID', width: '70px' },
    dfFormName: { title: 'Form', width: '130px' },
    dfName: { title: 'Field', width: '170px' },
    dfLabel: { title: 'Label', width: '150px' },
    dfType: { title: 'Type', width: '110px' },
    dfPicklist: { title: 'Picklist', width: '140px' },
    dfTitle: { title: 'Tooltip', width: '200px' },
    dfShowYN: { title: 'Show', width: '70px' },
    dfCoordTop: { title: 'Top', width: '60px' },
    dfCoordLeft: { title: 'Left', width: '60px' },
    dfWidth: { title: 'Width', width: '70px' },
    dfOther1: { title: 'Other 1', width: '100px' },
    dfOther2: { title: 'Other 2', width: '100px' },
    dfOther3: { title: 'Other 3', width: '100px' },
    dfOther5: { title: 'Other 5', width: '100px' },
};

// Schema Values tabular view - one row per unique internal field name. The spine
// the other config tables join to, so the internal name is never editable.
export const schemaValuesColumns = {
    tbSchID: { title: 'ID', width: '70px' },
    tbSchInternalFieldName: { title: 'Field', width: '190px' },
    tbSchLabel: { title: 'Label', width: '150px' },
    tbSchSheetName: { title: 'Sheet', width: '100px' },
    tbSchDataType: { title: 'Type', width: '80px' },
    tbSchAlignment: { title: 'Align', width: '70px' },
    tbSchWidth: { title: 'Width', width: '70px' },
    tbSchValidate: { title: 'Validate', width: '80px' },
    tbSchMandatory: { title: 'Mandatory', width: '90px' },
    tbSchPicklistName: { title: 'Picklist', width: '150px' },
    tbSchPicklistSource: { title: 'Source', width: '90px' },
    tbSchPurpose: { title: 'Purpose', width: '220px' },
    tbSchOwner: { title: 'Owner', width: '100px' },
    tbSchOpFieldName: { title: 'OP Field', width: '130px' },
    tbSchOpInternalName: { title: 'OP Internal', width: '130px' },
};

// CoreReport Values tabular view - one row per field placed on one Core Form
// section, per level. tbCRFieldName is the join key into tbSchema.
export const coreReportValuesColumns = {
    tbCRID: { title: 'ID', width: '70px' },
    tbCRForm: { title: 'Form', width: '80px' },
    tbCRSection: { title: 'Section Key', width: '190px' },
    tbCRSectionName: { title: 'Section Name', width: '170px' },
    tbCRFieldName: { title: 'Field', width: '180px' },
    tbCRLabel: { title: 'Label', width: '150px' },
    tbCRPortfolio: { title: 'Portfolio', width: '80px' },
    tbCRProject: { title: 'Project', width: '80px' },
    tbCRSubProject: { title: 'Sub-Project', width: '90px' },
    tbCRTask: { title: 'Task', width: '70px' },
    tbCRAllocation: { title: 'Allocation', width: '85px' },
    tbCRNoOfColumns: { title: 'Columns', width: '80px' },
};


/* ----- Baseline metadata (Jim, 11 Dec 2026) -----
 * tbMetaData fields copied onto each tbBaseline row when a baseline is set, flat and under the same
 * names (the spreadsheet sync takes only flat values). Taken from the tbBaseline sheet ("Baseline_2",
 * tbBaselinewithMD.ods): every tbMD / tbPAS column marked "y". tbMDID is never copied.
 * Keep this list and the tbBaseline sheet columns the same. Design: "Baselines with metadata and
 * project trends" (Part 1). */
export const BASELINE_MD_FIELDS = Object.freeze([
    'tbMDStatus', 'tbMDProduct', 'tbMDHealth', 'tbMDPriority', 'tbMDState', 'tbMDStage', 'tbMDPhase',
    'tbMDCategory', 'tbMDGate', 'tbMDIssueCategory', 'tbMDEscalationLevel', 'tbMDProjectNumber', 'tbMDPM',
    'tbMDExSponsor', 'tbMDPrimaryContact', 'tbMDDepartment', 'tbMDHealthOverall', 'tbMDHealthScope', 'tbMDHealthCost',
    'tbMDHealthIssues', 'tbMDHealthRisk', 'tbMDHealthSchedule', 'tbMDHealthHours', 'tbMDProjectType',
    'tbMDRiskVsSizeAndComplexity', 'tbMDROMEstimate', 'tbMDEstimationClass', 'tbMDSize', 'tbMDSeniorLevelCommitment',
    'tbMDInvestmentCategory', 'tbMDInvestmentInitiative', 'tbMDInvestmentObjective', 'tbMDInvestmentStrategy',
    'tbMDYesNoSelector', 'tbMDPriorityStrategic', 'tbMDCostbarsScore', 'tbMDFinancialScore', 'tbMDDecisionStrategic',
    'tbMDPrimaryLineOfBusiness', 'tbMDSponsoringDepartment', 'tbMDContact', 'tbMDContactNumber', 'tbMDResponsibleTeam',
    'tbMDBusinessAdvisor', 'tbMDDeliveryManager', 'tbMDOrgManager', 'tbMDBenefitCostRatio', 'tbMDEconomicValueAdded',
    'tbMDInternalRateOfReturn', 'tbMDSunkCosts', 'tbMDNetPresentValue', 'tbMDOpportunityCost', 'tbMDPaybackPeriod',
    'tbMDBusinessOwner', 'tbMDWrittenBy', 'tbMDVersion', 'tbMDCharterDateApproved', 'tbMDWBS', 'tbMDWeighting',
    'tbMDLocation', 'tbMDResID', 'tbMDPrimarySkill', 'tbMDPrimaryRole', 'tbMDResponsibility', 'tbMDExtSystemID1',
    'tbMDStageApprover', 'tbMDRefID', 'tbMDtbLastModified', 'tbMDCustomerID', 'tbMDContractNumber', 'tbMDSeverity',
    'tbMDProbability', 'tbMDImpact', 'tbMDScore', 'tbMDRiskCategory', 'tbPASTeamSize', 'tbPASStakeholderCount',
    'tbPASTechnologyNovelty', 'tbPASTeamTechExperience', 'tbPASProjectSimilarity', 'tbPASDomainExperience',
    'tbPASExternalIntegrations', 'tbPASVendorDependencies', 'tbPASCrossTeamCollaboration', 'tbPASRegulatoryApprovals',
    'tbPASMarketTiming', 'tbPASProjectType', 'tbPASOverallFeasibilityScore', 'tbPASComplexityScore', 'tbPASRiskScore',
    'tbPASPoliticalRiskScore', 'tbPASScaleScore', 'tbPASTechnologyScore', 'tbPASFamiliarityScore', 'tbPASDependencyScore',
    'tbPASRegulatoryScore', 'tbPASMarketScore', 'tbPASAssessmentVersion', 'tbPASStatus', 'tbPASApprovalRequired',
    'tbPASAssessmentDate', 'tbPASAssessorName', 'tbMDHierarchy', 'tbMDCategoryCR', 'tbMDCategoryTask',
    'tbMDStatusTask', 'tbMDStageRIC', 'tbMDStateRIC', 'tbMDStatusRIC', 'tbMDClientName', 'tbMDVendorName',
    'tbMDPurchaseOrderNumber', 'tbMDBillingType', 'tbMDCostCenter', 'tbMDFundingSource', 'tbMDBudgetFiscalYear',
    'tbMDCurrencyCode', 'tbMDBenefitOwner', 'tbMDBenefitRealizationDate', 'tbMDBenefitType', 'tbMDValueStream',
    'tbMDCharterApprovedBy', 'tbMDBaselineApprovedDate', 'tbMDChangeRequestNumber', 'tbMDActualCloseDate',
    'tbMDStatusSummary', 'tbMDEscalationOwner', 'tbMDBlockedReason', 'tbMDBlockedSince', 'tbMDProductOwner',
    'tbMDDefectCount', 'tbMDWbsDescription', 'tbMDLastModified',
]);

// BASELINE_MD_FIELDS that are numbers (tbSchema Number / Currency): a missing value is 0, not "".
export const BASELINE_MD_NUMBER_FIELDS = Object.freeze([
    'tbMDPriorityStrategic', 'tbMDCostbarsScore', 'tbMDFinancialScore', 'tbMDEconomicValueAdded', 'tbMDSunkCosts',
    'tbMDOpportunityCost', 'tbMDWeighting', 'tbMDScore', 'tbPASOverallFeasibilityScore', 'tbPASComplexityScore',
    'tbPASRiskScore', 'tbPASPoliticalRiskScore', 'tbPASScaleScore', 'tbPASTechnologyScore', 'tbPASFamiliarityScore',
    'tbPASDependencyScore', 'tbPASRegulatoryScore', 'tbPASMarketScore', 'tbMDDefectCount',
]);

// Audit fields written on every baseline row by Set Baseline (also tbBaseline sheet columns).
export const BASELINE_AUDIT_FIELDS = Object.freeze(['blTakenOn', 'blTakenBy', 'blSource', 'blNote']);

// BL01 is the active baseline every reader uses; BL02, BL03... hold earlier baselines.
export const BASELINE_ACTIVE_PREFIX = 'BL01';

// History slots kept per subtree when Set Baseline overwrites; the oldest is dropped past this.
export const BASELINE_MAX_HISTORY = 3;
