import * as React from "react"

type Theme = "dark" | "light" | "system"
type ResolvedTheme = "dark" | "light"
export type ColorTheme = "gradient" | "mono" | "marine"

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  defaultColorTheme?: ColorTheme
  storageKey?: string
  colorStorageKey?: string
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
  colorTheme: ColorTheme
  setColorTheme: (colorTheme: ColorTheme) => void
}

const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)"
const THEME_VALUES: Theme[] = ["dark", "light", "system"]

const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined)

function isTheme(value: string | null): value is Theme {
  if (value === null) {
    return false
  }

  return THEME_VALUES.includes(value as Theme)
}

function getSystemTheme(): ResolvedTheme {
  if (window.matchMedia(COLOR_SCHEME_QUERY).matches) {
    return "dark"
  }

  return "light"
}

function disableTransitionsTemporarily() {
  const style = document.createElement("style")
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"
    )
  )
  document.head.appendChild(style)

  return () => {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        style.remove()
      })
    })
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const editableParent = target.closest(
    "input, textarea, select, [contenteditable='true']"
  )
  if (editableParent) {
    return true
  }

  return false
}

export function ThemeProvider({
  children,
  defaultTheme = "dark",
  defaultColorTheme = "mono",
  storageKey = "theme",
  colorStorageKey = "color-theme",
  disableTransitionOnChange = true,
  ...props
}: ThemeProviderProps) {
  // Always start strictly on the configured default theme (shadcn + dark mode).
  const [theme, setThemeState] = React.useState<Theme>(defaultTheme)
  const [colorTheme, setColorThemeState] = React.useState<ColorTheme>(defaultColorTheme)

  const applyThemeDom = React.useCallback(
    (nextTheme: Theme, nextColorTheme: ColorTheme, skipTransitionReset = false) => {
      const root = document.documentElement
      const nextResolved =
        nextTheme === "system" ? getSystemTheme() : nextTheme
      const restoreTransitions =
        disableTransitionOnChange && !skipTransitionReset
          ? disableTransitionsTemporarily()
          : null

      root.classList.remove("light", "dark")
      root.classList.add(nextResolved)
      root.dataset.colorTheme = nextColorTheme

      const faviconMap: Record<ColorTheme, string> = {
        gradient: "/Logogradient.svg",
        mono: "/Logoshadcn.svg",
        marine: "/Logomarine.svg",
      }
      const favicon = document.querySelector<HTMLLinkElement>("link[rel='icon']")
      if (favicon) {
        favicon.href = faviconMap[nextColorTheme]
      }

      if (restoreTransitions) {
        restoreTransitions()
      }
    },
    [disableTransitionOnChange]
  )

  const runViewTransition = React.useCallback(
    (nextTheme: Theme, nextColorTheme: ColorTheme) => {
      const update = () => {
        applyThemeDom(nextTheme, nextColorTheme, true)
        setThemeState(nextTheme)
        setColorThemeState(nextColorTheme)
      }

      const startVT = (
        document as Document & {
          startViewTransition?: (cb: () => void) => unknown
        }
      ).startViewTransition

      if (typeof startVT !== "function") {
        update()
        return
      }

      startVT.call(document, update)
    },
    [applyThemeDom]
  )

  const setTheme = React.useCallback(
    (nextTheme: Theme) => {
      localStorage.setItem(storageKey, nextTheme)
      runViewTransition(nextTheme, colorTheme)
    },
    [storageKey, colorTheme, runViewTransition]
  )

  const setColorTheme = React.useCallback(
    (nextColorTheme: ColorTheme) => {
      localStorage.setItem(colorStorageKey, nextColorTheme)
      runViewTransition(theme, nextColorTheme)
    },
    [colorStorageKey, theme, runViewTransition]
  )

  const resolvedTheme: ResolvedTheme =
    theme === "system" ? getSystemTheme() : theme

  React.useEffect(() => {
    applyThemeDom(theme, colorTheme)

    if (theme !== "system") {
      return undefined
    }

    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleChange = () => {
      applyThemeDom("system", colorTheme)
    }

    mediaQuery.addEventListener("change", handleChange)

    return () => {
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [theme, colorTheme, applyThemeDom])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (isEditableTarget(event.target)) {
        return
      }

      const key = event.key.toLowerCase()

      if (key === "d") {
        const nextTheme: Theme =
          theme === "dark"
            ? "light"
            : theme === "light"
              ? "dark"
              : getSystemTheme() === "dark"
                ? "light"
                : "dark"

        localStorage.setItem(storageKey, nextTheme)
        runViewTransition(nextTheme, colorTheme)
        return
      }

      if (key === "s") {
        setColorTheme("mono")
        return
      }

      if (key === "g") {
        setColorTheme("gradient")
        return
      }

      if (key === "m") {
        setColorTheme("marine")
      }
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [storageKey, theme, colorTheme, setColorTheme, runViewTransition])

  React.useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) {
        return
      }

      if (event.key !== storageKey) {
        return
      }

      if (isTheme(event.newValue)) {
        setThemeState(event.newValue)
        return
      }

      setThemeState(defaultTheme)
    }

    window.addEventListener("storage", handleStorageChange)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
    }
  }, [defaultTheme, storageKey])

  const value = React.useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      colorTheme,
      setColorTheme,
    }),
    [theme, resolvedTheme, setTheme, colorTheme, setColorTheme]
  )

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext)

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }

  return context
}
