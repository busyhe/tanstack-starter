import { Link } from '@tanstack/react-router'
import { siteConfig } from '@/config/site'
import { Logo } from '@/components/logo'

export function MainNav() {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2 rounded-sm focus-visible:ring-2 focus-visible:ring-ring">
      <Logo className="size-6 shrink-0 rounded-sm" />
      <span className="truncate font-semibold">{siteConfig.name}</span>
    </Link>
  )
}
