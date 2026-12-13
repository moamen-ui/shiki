import { codeToHtml } from 'shiki'
import { describe, expect, it } from 'vitest'
import { transformerNotationHighlight } from '../src'

function text(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&#x3C;/g, '<')
}

describe('notation comments in JSX that share a token with code', () => {
  // github-dark gives ` /> {` and `}` the same color, so the braces of
  // `{/* [!code highlight] */}` are merged into the tokens around the comment
  for (const matchAlgorithm of ['v1', 'v3'] as const) {
    it(`removes the braces after a tag (${matchAlgorithm})`, async () => {
      const code = [
        'const Test = () => (',
        '  <div>',
        '    <div /> {/* [!code highlight] */}',
        '    <span>a</span> {/* [!code highlight] */}',
        '  </div>',
        ')',
      ].join('\n')

      const html = await codeToHtml(code, {
        lang: 'tsx',
        theme: 'github-dark',
        transformers: [
          transformerNotationHighlight({ matchAlgorithm }),
        ],
      })

      expect(html.match(/class="line highlighted"/g)).toHaveLength(2)
      expect(text(html)).toBe([
        'const Test = () => (',
        '  <div>',
        '    <div /> ',
        '    <span>a</span> ',
        '  </div>',
        ')',
      ].join('\n'))
    })
  }

  // v3 only reads a notation at the end of the line, v1 also reads it in the middle
  it('removes the braces between tags (v1)', async () => {
    const code = '<p>{/* [!code highlight] */}</p>'

    const html = await codeToHtml(code, {
      lang: 'tsx',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ matchAlgorithm: 'v1' }),
      ],
    })

    expect(html).toContain('line highlighted')
    expect(text(html)).toBe('<p></p>')
  })

  // github-dark merges the `>` of a generic and the `{` of a block into `> {`
  for (const code of [
    'function f() {/* [!code highlight] */}',
    'function f(): Promise<void> {/* [!code highlight] */}',
    'class A extends B<T> {/* [!code highlight] */}',
  ]) {
    it(`keeps the braces of code: ${code}`, async () => {
      const html = await codeToHtml(code, {
        lang: 'tsx',
        theme: 'github-dark',
        transformers: [
          transformerNotationHighlight(),
        ],
      })

      expect(html).toContain('line highlighted')
      expect(text(html)).toBe(code.replace('/* [!code highlight] */', ''))
    })
  }
})
