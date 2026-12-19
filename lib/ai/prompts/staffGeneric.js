// staff-tasks mode "generic" (Jim, 19 Dec 2026): which Generic roles each Task needs. The app
// sizes the allocations (hours, days, %) itself: tbrunp scripts/ai/aiCreateGenericAllocs.js and
// aiCreateSizing.js. Test: npm run test:staff-generic

const stripHtml = (html) => String(html || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim()

export function constructGenericPrompt(userAsk, tasks, roles) {
  const taskText = (tasks || []).map((t, i) => `
Task ${i + 1}:
  - taskID: ${t.tbID}
  - Name: ${t.tbName}${t.tbMDDescription ? `\n  - Description: ${stripHtml(t.tbMDDescription)}` : ''}
  - Window: ${t.tbStart} to ${t.tbFinish} (${t.tbDuration} work days)
  - Budget hours: ${Number(t.hours) > 0 ? t.hours : 'none - estimate them'}`).join('\n') || '(none)';
  const roleText = (roles || []).map(r =>
    `- tbResID: ${r.tbResID} | Role: ${r.tbResPrimaryRole}${r.tbResPrimarySkill ? ` | Skill: ${r.tbResPrimarySkill}` : ''}`).join('\n') || '(none)';
  return `You are an expert Resource Manager building a resource-loaded schedule with GENERIC ROLES
(placeholders, not named people).

TASKS:
${taskText}

GENERIC ROLES (use only these tbResID values):
${roleText}
${userAsk ? `
USER'S NOTES (HIGHEST PRIORITY):
${userAsk}
` : ''}
RULES:
1. For each Task list the roles that do its work, most important first, in "roles"
   (1 to 3 tbResID values). Match the Task's name and description to Role and Skill.
   The app decides how many allocations a Task needs from its hours and repeats the
   list in order, so put a second role only when the work really needs two kinds of skill.
2. "hours": ONLY for a Task whose budget says "none - estimate them": a realistic
   estimate of its total work in hours for its window. Otherwise use 0.
3. Never invent a tbResID.

REQUIRED OUTPUT FORMAT - return ONLY valid JSON:
{
  "_control": { "notes": "one sentence on your choices" },
  "assignments": [
    { "taskID": "the Task's tbID", "roles": ["tbResID", "..."], "hours": 0, "reason": "one line" }
  ]
}

IMPORTANT:
- Return ONLY valid JSON, no code fences.
- Exactly one assignment per Task.`;
}

