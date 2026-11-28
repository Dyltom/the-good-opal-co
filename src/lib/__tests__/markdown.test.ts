import { describe, expect, it } from 'vitest'
import { markdownToLexical } from '@/lib/markdown'

type Node = {
  type: string
  text?: string
  format?: number
  fields?: { url: string }
  children?: Node[]
}

function inlineOf(markdown: string): Node[] {
  const root = markdownToLexical(markdown).root as unknown as { children: Node[] }
  return root.children[0]?.children ?? []
}

describe('markdownToLexical inline formatting', () => {
  it('keeps bold, italic and links with the words around them', () => {
    const nodes = inlineOf(
      'Post **within 30 days**, *unused*, see [our FAQ](https://goodopalco.com/faq) now.'
    )

    expect(
      nodes.map((node) => [
        node.type,
        node.text ?? node.children?.[0]?.text,
        node.type === 'link' ? node.children?.[0]?.format : node.format,
      ])
    ).toEqual([
      ['text', 'Post ', 0],
      ['text', 'within 30 days', 1],
      ['text', ', ', 0],
      ['text', 'unused', 2],
      ['text', ', see ', 0],
      ['link', 'our FAQ', 0],
      ['text', ' now.', 0],
    ])
    expect(nodes[5]?.fields?.url).toBe('https://goodopalco.com/faq')
  })

  it('formats list items and leaves underscores inside words alone', () => {
    const root = markdownToLexical('- __Faulty__ items: _always_ covered\n- file_name_here')
      .root as unknown as {
      children: Node[]
    }
    const items = root.children[0]?.children ?? []

    expect(items[0]?.children?.[0]?.children?.map((node) => [node.text, node.format])).toEqual([
      ['Faulty', 1],
      [' items: ', 0],
      ['always', 2],
      [' covered', 0],
    ])
    expect(items[1]?.children?.[0]?.children?.map((node) => node.text)).toEqual(['file_name_here'])
  })
})
