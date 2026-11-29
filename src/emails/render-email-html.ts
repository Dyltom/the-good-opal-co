import type { ReactElement } from 'react'

export async function renderEmailHtml(email: ReactElement): Promise<string> {
  const { renderToStaticMarkup } = await import('react-dom/server')
  return `<!DOCTYPE html>${renderToStaticMarkup(email)}`
}
