import { cn } from "@/lib/utils"
import React, { useEffect, useState } from "react"
import { createHighlighterCore, type HighlighterCore } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"

const SUPPORTED_LANGS = {
  bash: () => import("shiki/langs/bash.mjs"),
  sh: () => import("shiki/langs/bash.mjs"),
  shell: () => import("shiki/langs/bash.mjs"),
  shellscript: () => import("shiki/langs/bash.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
  yml: () => import("shiki/langs/yaml.mjs"),
  ts: () => import("shiki/langs/typescript.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  js: () => import("shiki/langs/javascript.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  py: () => import("shiki/langs/python.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  xml: () => import("shiki/langs/xml.mjs"),
  md: () => import("shiki/langs/markdown.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
} as const

type SupportedLang = keyof typeof SUPPORTED_LANGS

const SUPPORTED_THEMES = {
  "github-light": () => import("shiki/themes/github-light.mjs"),
  "github-dark": () => import("shiki/themes/github-dark.mjs"),
} as const

type SupportedTheme = keyof typeof SUPPORTED_THEMES

let highlighterPromise: Promise<HighlighterCore> | null = null

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [SUPPORTED_THEMES["github-light"], SUPPORTED_THEMES["github-dark"]],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    })
  }
  return highlighterPromise
}

export type CodeBlockProps = {
  children?: React.ReactNode
  className?: string
} & React.HTMLProps<HTMLDivElement>

function CodeBlock({ children, className, ...props }: CodeBlockProps) {
  return (
    <div
      className={cn(
        "not-prose flex w-full flex-col overflow-clip border",
        "border-border bg-card text-card-foreground rounded-xl",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export type CodeBlockCodeProps = {
  code: string
  language?: string
  theme?: string
  className?: string
} & React.HTMLProps<HTMLDivElement>

function CodeBlockCode({
  code,
  language = "tsx",
  theme = "github-light",
  className,
  ...props
}: CodeBlockCodeProps) {
  const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function highlight() {
      if (!code) {
        if (!cancelled) setHighlightedHtml("<pre><code></code></pre>")
        return
      }

      const normalizedLang = language.toLowerCase()
      const langLoader =
        normalizedLang in SUPPORTED_LANGS
          ? SUPPORTED_LANGS[normalizedLang as SupportedLang]
          : null

      if (!langLoader) {
        if (!cancelled) setHighlightedHtml(null)
        return
      }

      const safeTheme: SupportedTheme =
        theme in SUPPORTED_THEMES ? (theme as SupportedTheme) : "github-light"

      try {
        const highlighter = await getHighlighter()
        const loadedLangs = highlighter.getLoadedLanguages()
        if (!loadedLangs.includes(normalizedLang)) {
          await highlighter.loadLanguage(langLoader)
        }
        const html = highlighter.codeToHtml(code, {
          lang: normalizedLang,
          theme: safeTheme,
        })
        if (!cancelled) setHighlightedHtml(html)
      } catch {
        if (!cancelled) setHighlightedHtml(null)
      }
    }

    highlight()
    return () => {
      cancelled = true
    }
  }, [code, language, theme])

  const classNames = cn(
    "w-full overflow-x-auto text-[13px] [&>pre]:px-4 [&>pre]:py-4",
    className
  )

  return highlightedHtml ? (
    <div
      className={classNames}
      dangerouslySetInnerHTML={{ __html: highlightedHtml }}
      {...props}
    />
  ) : (
    <div className={classNames} {...props}>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  )
}

export type CodeBlockGroupProps = React.HTMLAttributes<HTMLDivElement>

function CodeBlockGroup({
  children,
  className,
  ...props
}: CodeBlockGroupProps) {
  return (
    <div
      className={cn("flex items-center justify-between", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export { CodeBlockGroup, CodeBlockCode, CodeBlock }
