type JewellerQuote = { handle: string; text: string }

export function JewellerQuotes({ quotes }: { quotes: JewellerQuote[] }) {
  return (
    <div>
      <ul className="grid gap-5 sm:grid-cols-2 sm:gap-[clamp(16px,2vw,32px)]">
        {quotes.map((quote, index) => (
          <li key={`${index}-${quote.text}`}>
            <figure>
              <blockquote className="text-pretty font-serif text-[19px] leading-[1.3] tracking-[-0.01em] text-ink">
                <p>&ldquo;{quote.text}&rdquo;</p>
              </blockquote>
              <figcaption className="mt-2 text-[13px] text-ink-3">
                <a
                  href={`https://www.instagram.com/${quote.handle}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-my-3 inline-block py-3 text-ink-2 underline decoration-rule-2 underline-offset-4 hover:text-ink hover:decoration-ink"
                >
                  @{quote.handle}
                </a>
                , jeweller, on Instagram
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  )
}
