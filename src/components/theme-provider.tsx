import { createContext, useContext, useEffect, useState } from "react"

type Theme = "light" | "dark" | "system"

interface ThemeContextValue {
  theme: Theme
  /** The concrete theme currently applied ("system" resolved via the OS). */
  resolvedTheme: "light" | "dark"
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const STORAGE_KEY = "personal-os-theme"

function systemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function storedTheme(fallback: Theme): Theme {
  const value = localStorage.getItem(STORAGE_KEY)
  return value === "light" || value === "dark" || value === "system" ? value : fallback
}

export function ThemeProvider({
  defaultTheme = "dark",
  children,
}: {
  defaultTheme?: Theme
  children: React.ReactNode
}) {
  const [theme, setThemeState] = useState<Theme>(() => storedTheme(defaultTheme))
  const [osTheme, setOsTheme] = useState<"light" | "dark">(systemTheme)

  // Follow the OS while "system" is selected (audit T4/GĐ6).
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = () => setOsTheme(query.matches ? "dark" : "light")
    onChange()
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  const resolvedTheme = theme === "system" ? osTheme : theme

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(resolvedTheme)
  }, [resolvedTheme])

  function setTheme(theme: Theme) {
    localStorage.setItem(STORAGE_KEY, theme)
    setThemeState(theme)
  }

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider")
  return ctx
}
