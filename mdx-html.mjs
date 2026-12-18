// Keeps compiled pages small.
//
// By default every KaTeX symbol and every coloured code token becomes its own React
// element. A 7 KB page then compiles to 300 KB of JavaScript, and building all pages
// needs more memory than the build machine has. Here both are rendered to HTML
// strings once, at build time. The resulting markup in the browser is the same.
import katex from 'katex'

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** <span dangerouslySetInnerHTML={{ __html: html }} /> as an MDX node. */
function htmlNode(html) {
  const expression = {
    type: 'ObjectExpression',
    properties: [
      {
        type: 'Property',
        kind: 'init',
        method: false,
        shorthand: false,
        computed: false,
        key: { type: 'Identifier', name: '__html' },
        value: { type: 'Literal', value: html }
      }
    ]
  }
  return {
    type: 'mdxJsxTextElement',
    name: 'span',
    attributes: [
      {
        type: 'mdxJsxAttribute',
        name: 'dangerouslySetInnerHTML',
        value: {
          type: 'mdxJsxAttributeValueExpression',
          value: '',
          data: {
            estree: {
              type: 'Program',
              sourceType: 'module',
              comments: [],
              body: [{ type: 'ExpressionStatement', expression }]
            }
          }
        }
      }
    ],
    children: []
  }
}

const textOf = (node) =>
  node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join('')

/**
 * Remark plugin: a paragraph that is only `$$...$$` on one line becomes a centred formula.
 * remark-math treats it as inline math unless the `$$` stand on their own lines.
 */
export function remarkDisplayMath() {
  return (tree, file) => {
    const source = String(file)
    const visit = (node) => {
      node.children?.forEach((child, i) => {
        const only = child.type === 'paragraph' && child.children.length === 1 && child.children[0]
        if (only && only.type === 'inlineMath' && source.startsWith('$$', only.position.start.offset)) {
          node.children[i] = {
            type: 'math',
            value: only.value,
            position: only.position,
            data: {
              hName: 'div',
              hProperties: { className: ['math', 'math-display'] },
              hChildren: [{ type: 'text', value: only.value }]
            }
          }
        } else visit(child)
      })
    }
    visit(tree)
  }
}

/** Rehype plugin: replaces the content of remark-math elements by rendered KaTeX. */
export function rehypeMathHtml() {
  const visit = (node) => {
    const classes = node.properties?.className
    if (Array.isArray(classes) && classes.includes('math')) {
      const html = katex.renderToString(textOf(node), {
        displayMode: classes.includes('math-display'),
        throwOnError: false
      })
      node.children = [htmlNode(html)]
      return
    }
    node.children?.forEach(visit)
  }
  return visit
}

function toHtml(node) {
  if (node.type === 'text') return escapeHtml(node.value)
  const { className, style } = node.properties ?? {}
  const attributes =
    (className ? ` class="${escapeHtml([].concat(className).join(' '))}"` : '') +
    (style ? ` style="${escapeHtml(style)}"` : '')
  return `<span${attributes}>${node.children.map(toHtml).join('')}</span>`
}

/** For rehype-pretty-code: turns the coloured tokens of one code line into a single node. */
export function collapseCodeLine(line) {
  line.children = line.children.length
    ? [htmlNode(line.children.map(toHtml).join(''))]
    : [{ type: 'text', value: ' ' }]
}
