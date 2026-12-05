// /help/ask — the Ask AI help assistant (login needed). The help library is /help.
import AskAiHelp from '@/components/AskAiHelp'

export const metadata = {
  title: 'Ask AI',
  robots: { index: false, follow: false },
}

const PRODUCT_CODES = ['TB', 'AB', 'CB']

export default function HelpPage({ searchParams }) {
  const requested = String(searchParams?.product || '').toUpperCase()
  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <h1 className="text-3xl font-bold text-gray-900">Ask AI</h1>
      <div className="text-gray-600 mt-2 mb-6 space-y-2">
        <p>
          Ask how to do something in Agilebars, Timebars or Costbars. Pick your product and ask in plain words.
        </p>
        <p className="text-sm">
          This is a custom AI solution built by Timebars Ltd. The AI Help Assistant answers only from our official help
          guides, and tells you when the guides do not cover your question. To have AI create projects from your own
          documents, use the AI Create Assistant in the app (right-click a Portfolio bar).
        </p>
      </div>
      <AskAiHelp
        initialProduct={PRODUCT_CODES.includes(requested) ? requested : undefined}
        initialTool={String(searchParams?.tool || '').toLowerCase()}
      />
    </div>
  )
}
