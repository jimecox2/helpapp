// AI route /api/ai/samples: sample documents for "Insert sample" in the app's AI Create Assistant
// (tbrunp scripts/ai/aiCreateInput.js, at /ai/samples). The files are public/projectArtifacts here;
// add, change or delete a file there and the list follows, no code change.
//
// GET /api/ai/samples              -> { success: true, files: [{ name, type, size }] }
// GET /api/ai/samples?file=<name>  -> the file itself (text for .md/.csv/.txt, bytes for .xlsx)
// Login is checked like every /api/ai/* route.
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { corsHeaders, optionsResponse, guard } from '@/lib/ai/guard'

export const dynamic = 'force-dynamic'

const DIR = path.join(process.cwd(), 'public', 'projectArtifacts')
const TYPES = {
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

const json = (request, data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
})

async function listFiles() {
  const names = (await readdir(DIR).catch(() => [])).filter(n => TYPES[path.extname(n).toLowerCase()])
  const files = []
  for (const name of names.sort()) {
    const s = await stat(path.join(DIR, name)).catch(() => null)
    if (s?.isFile()) files.push({ name, type: path.extname(name).slice(1).toLowerCase(), size: s.size })
  }
  return files
}

export async function OPTIONS(request) {
  return optionsResponse(request)
}

export async function GET(request) {
  const denied = await guard(request)
  if (denied) return denied

  const files = await listFiles()
  const want = new URL(request.url).searchParams.get('file')
  if (!want) return json(request, { success: true, files })

  // Only a name from the list: no paths, nothing outside the folder.
  const hit = files.find(f => f.name === want)
  if (!hit) return json(request, { success: false, error: 'No such sample.' }, 404)
  const bytes = await readFile(path.join(DIR, hit.name))
  return new Response(bytes, {
    headers: {
      ...corsHeaders(request),
      'Content-Type': TYPES[path.extname(hit.name).toLowerCase()],
      'Content-Disposition': `inline; filename="${hit.name}"`,
    },
  })
}
