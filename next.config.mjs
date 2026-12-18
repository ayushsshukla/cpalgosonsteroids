import nextra from 'nextra'
import remarkMath from 'remark-math'
import { getHighlighter } from 'shiki'
import { collapseCodeLine, rehypeMathHtml, remarkDisplayMath } from './mdx-html.mjs'

// Only load the grammars this site uses. Shiki loads every language by default,
// which costs a lot of memory in each build process.
const LANGS = ['cpp', 'c', 'python', 'java', 'bash', 'json']

const withNextra = nextra({
  theme: 'nextra-theme-docs',
  themeConfig: './theme.config.tsx',
  // Formulas are handled by rehypeMathHtml; its CSS is imported in styles/globals.css.
  latex: false,
  defaultShowCopyCode: true,
  flexsearch: {
    codeblocks: true
  },
  mdxOptions: {
    remarkPlugins: [remarkMath, remarkDisplayMath],
    rehypePlugins: [rehypeMathHtml],
    rehypePrettyCodeOptions: {
      onVisitLine: collapseCodeLine,
      getHighlighter: (options) => getHighlighter({ ...options, langs: LANGS })
    }
  }
})

export default withNextra({
  reactStrictMode: true,
  images: {
    unoptimized: true
  }
})
