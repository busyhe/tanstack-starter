import { siteConfig } from '@/config/site'
import { MainNav } from '@/components/header/main-nav'
import { ModeSwitcher } from '@/components/header/mode-switcher'
import { Button } from '@workspace/ui/components/button'
import FolderGitIcon from 'lucide-react/icons/folder-git'

export function SiteHeader() {
  return (
    <header className="border-grid sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container-wrapper">
        <div className="container flex h-14 items-center gap-2 md:gap-4">
          <MainNav />
          <div className="ml-auto flex items-center gap-2 md:flex-1 md:justify-end">
            <nav className="flex items-center gap-0.5">
              {siteConfig.links.github && (
                <Button asChild variant="ghost" size="icon" className="h-8 w-8 px-0">
                  <a href={siteConfig.links.github} target="_blank" rel="noreferrer">
                    <FolderGitIcon className="size-4" />
                    <span className="sr-only">GitHub</span>
                  </a>
                </Button>
              )}
              <ModeSwitcher />
            </nav>
          </div>
        </div>
      </div>
    </header>
  )
}
