import { useHydrated } from '@tanstack/react-router'
import MonitorIcon from 'lucide-react/icons/monitor'
import MoonIcon from 'lucide-react/icons/moon'
import SunIcon from 'lucide-react/icons/sun'
import { useTheme, type Theme } from '@/components/theme-provider'
import { Button } from '@workspace/ui/components/button'

const CYCLE: Record<Theme, Theme> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
}

/**
 * Cycles light → dark → system. Icons are CSS-driven off `html[data-theme]`
 * (set by the inline init script and ThemeProvider) so SSR markup never
 * mismatches the client.
 */
export function ModeSwitcher() {
  const { theme, setTheme } = useTheme()
  const hydrated = useHydrated()
  const nextTheme = CYCLE[theme]

  return (
    <Button
      variant="ghost"
      size="icon"
      className="group/toggle h-8 w-8 px-0"
      aria-label={hydrated ? `Toggle theme: ${theme} selected; switch to ${nextTheme}` : 'Toggle theme'}
      onClick={() => setTheme(nextTheme)}
    >
      <SunIcon className="hidden [html[data-theme=light]_&]:block" />
      <MoonIcon className="hidden [html[data-theme=dark]_&]:block" />
      <MonitorIcon className="hidden [html[data-theme=system]_&]:block" />
    </Button>
  )
}
