const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Bolds the parts of `text` that match the search words. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const tokens = query.trim().split(/\s+/).filter(Boolean).map(escape)
  if (tokens.length === 0) return <>{text}</>

  // Splitting on a capturing group puts the matches at the odd positions.
  const parts = text.split(new RegExp(`(${tokens.join('|')})`, 'ig'))
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-transparent font-semibold text-primary">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  )
}