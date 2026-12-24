'use client'

import { Fragment } from 'react'
import DOMPurify from 'dompurify'

// Shows a rich text field of the app (tbrunp scripts/tbRichText.js), read only: Tiptap JSON, the older Quill
// Delta, HTML, or plain text. JSON becomes React elements, so no HTML from the data is ever trusted.

const parse = value => {
  if (typeof value !== 'string') return value
  const text = value.trim()
  if (!text.startsWith('{')) return text
  try { return JSON.parse(text) } catch { return text }
}

const safeUrl = url => (/^(https?:|mailto:)/i.test(String(url || '')) ? url : undefined)

const marked = (text, marks = []) => marks.reduce((node, m) => {
  if (m.type === 'bold') return <strong>{node}</strong>
  if (m.type === 'italic') return <em>{node}</em>
  if (m.type === 'underline') return <u>{node}</u>
  if (m.type === 'strike') return <s>{node}</s>
  if (m.type === 'link') return <a href={safeUrl(m.attrs?.href)} target="_blank" rel="noreferrer">{node}</a>
  return node
}, text)

const TAGS = {
  paragraph: 'p', bulletList: 'ul', orderedList: 'ol', listItem: 'li', blockquote: 'blockquote', codeBlock: 'pre',
  tableRow: 'tr', tableHeader: 'th', tableCell: 'td',
}
const CELL = 'border border-gray-300 px-2 py-1 text-left align-top [&_p]:my-0'
const span = n => (Number(n) > 1 ? Number(n) : undefined)

const Node = ({ node }) => {
  if (node.type === 'text') return marked(node.text, node.marks)
  if (node.type === 'hardBreak') return <br />
  if (node.type === 'horizontalRule') return <hr />
  const children = (node.content || []).map((n, i) => <Node key={i} node={n} />)
  if (node.type === 'table') {
    return <div className="overflow-x-auto"><table className="my-2 w-full border-collapse"><tbody>{children}</tbody></table></div>
  }
  if (node.type === 'tableHeader' || node.type === 'tableCell') {
    const Cell = TAGS[node.type]
    return <Cell className={node.type === 'tableHeader' ? `${CELL} bg-gray-100 font-semibold` : CELL} colSpan={span(node.attrs?.colspan)} rowSpan={span(node.attrs?.rowspan)}>{children}</Cell>
  }
  const Tag = node.type === 'heading' ? 'h4' : TAGS[node.type] || Fragment
  return <Tag>{children}</Tag>
}

const deltaText = ops => ops.map(op => (typeof op.insert === 'string' ? op.insert : '')).join('')

/** true when there is something to show (the app stores "", "0", "na" or an empty document for nothing) */
export const hasRichText = value => {
  const v = parse(value)
  if (v == null) return false
  if (typeof v === 'object') return Array.isArray(v.ops) ? deltaText(v.ops).trim() !== '' : JSON.stringify(v).includes('"text":')
  return !['', '0', 'na', 'null'].includes(String(v).trim())
}

const RichTextView = ({ value }) => {
  const v = parse(value)
  let body
  if (v && typeof v === 'object' && v.type === 'doc') body = <Node node={v} />
  else if (v && typeof v === 'object' && Array.isArray(v.ops)) body = deltaText(v.ops).split('\n').filter(Boolean).map((t, i) => <p key={i}>{t}</p>)
  else if (/^<[a-z]/i.test(String(v ?? ''))) return <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(v) }} />
  else body = <p className="whitespace-pre-line">{String(v ?? '')}</p>
  return <div className="prose prose-sm max-w-none">{body}</div>
}

export default RichTextView
