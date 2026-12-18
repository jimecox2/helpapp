// The bar fields the WBS build plans from (create-wbs, Jim 18 Dec 2026). The app picks and sends
// them as plain text (tbrunp scripts/ai/aiCreateWbsFields.js: core, supporting, sizing, and the
// Project's core fields for Create the Tasks). Add a field on both sides: the app list, and a
// label here. Fields without a label here are still shown, under their internal name.
// Test: npm run test:wbs-fields

export const WBS_FIELD_LABELS = {
  tbMDDescription: 'Description',
  tbMDObjectivesAndScope: 'Objectives and Scope',
  tbMDImplementationApproach: 'Implementation Approach',
  tbMDCapabilitiesNeeded: 'Capabilities Needed',
  tbMDConstraintsAssumptions: 'Constraints / Assumptions',
  tbMDKeyDependencies: 'Key Dependencies',
  tbMDSuccessCriteria: 'Success Criteria',
  tbMDPrerequisitesChecklist: 'Prerequisites Checklist',
  tbMDNextSteps: 'Next Steps',
  tbMDComplianceRequirement: 'Compliance Requirement',
  tbPASRegulatoryApprovals: 'Regulatory Approvals',
  tbPASExternalIntegrations: 'External Integrations',
  tbPASVendorDependencies: 'Vendor Dependencies',
  tbMDScopeCommentary: 'Scope Commentary (latest scope changes)',
  tbMDWbsDescription: 'WBS Description',
  tbMDStakeholderDescription: 'Stakeholders',
  tbMDAcceptanceCriteria: 'Acceptance Criteria',
  tbMDDefinitionOfReady: 'Definition of Ready',
  tbBudgetHours: 'Budget Hours',
  tbBudgetCost: 'Budget Cost',
  tbMDSize: 'Size',
  tbMDEstimationClass: 'Estimation Class',
  tbMDROMEstimate: 'ROM Estimate',
  tbPASTeamSize: 'Team Size',
  tbPASProjectType: 'Project Type',
  tbMDProjectType: 'Initiative Type',
}

// The server caps again so an old or odd client cannot crowd out the user's ask.
const CAPS = { core: 3000, supporting: 1000, sizing: 200 }

const oneLine = (v) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

function lines(group, cap) {
  return Object.entries(group && typeof group === 'object' ? group : {})
    .map(([field, value]) => {
      const text = oneLine(value)
      if (!text) return ''
      return `- ${WBS_FIELD_LABELS[field] || field}: ${text.length > cap ? text.slice(0, cap) + '...' : text}`
    })
    .filter(Boolean)
}

/**
 * The prompt block for the bar's fields. wbsFields = { core, supporting, sizing }, projectFields =
 * { tbName, core } (Create the Tasks only). '' when the app sent none (an older app: the parent
 * summary still carries Description and Objectives and Scope).
 */
export function wbsFieldsBlock(wbsFields, projectFields) {
  const core = lines(wbsFields?.core, CAPS.core)
  const supporting = lines(wbsFields?.supporting, CAPS.supporting)
  const sizing = lines(wbsFields?.sizing, CAPS.sizing)
  const project = lines(projectFields?.core, CAPS.core)
  const parts = []
  if (core.length) parts.push(`WHAT THE WORK IS (the parent's main fields - base the breakdown on these):\n${core.join('\n')}`)
  if (supporting.length) parts.push(`MORE ABOUT THE WORK (each can add work: constraints shape the approach, dependencies and
integrations add hand-off or interface work, criteria and approvals add test, acceptance and
sign-off steps, vendors add procurement, prerequisites and next steps add start-up work):\n${supporting.join('\n')}`)
  if (sizing.length) parts.push(`SIZE (use to judge how many items and how many hours; when Budget Hours is given the
Tasks' tbWork should add up to roughly that, not far over it):\n${sizing.join('\n')}`)
  if (project.length) parts.push(`THE PROJECT THIS WORK PACKAGE BELONGS TO (${oneLine(projectFields?.tbName)}) - keep the Tasks within its scope:\n${project.join('\n')}`)
  if (!parts.length) return ''
  return `\n${parts.join('\n\n')}\n(The user's ask below still wins where it differs from these fields.)`
}

/** True when the app sent the bar's fields (then the parent summary leaves out its own copies). */
export const hasWbsFields = (wbsFields) =>
  ['core', 'supporting', 'sizing'].some(g => wbsFields?.[g] && Object.keys(wbsFields[g]).length)
