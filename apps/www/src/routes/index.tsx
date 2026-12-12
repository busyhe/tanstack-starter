import { createFileRoute } from '@tanstack/react-router'
import ArrowUpRightIcon from 'lucide-react/icons/arrow-up-right'
import { Button } from '@workspace/ui/components/button'
import { ApiStatus } from '@/components/api-status'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { siteConfig } from '@/config/site'
import { healthQueryOptions } from '@/lib/api/health'
import { createSeo } from '@/lib/seo'

export const Route = createFileRoute('/')({
  head: () => createSeo(),
  // A failed status check should leave the page available for a manual retry.
  loader: ({ context }) => context.queryClient.prefetchQuery(healthQueryOptions()),
  component: HomePage,
})

function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="container-wrapper relative isolate flex flex-1 items-center overflow-hidden">
        <div aria-hidden="true" className="status-backdrop pointer-events-none absolute inset-0 -z-10" />
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
          <div className="min-w-0">
            <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance wrap-anywhere sm:text-6xl lg:text-7xl">
              {siteConfig.name}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-pretty wrap-anywhere text-muted-foreground sm:text-lg">
              {siteConfig.description}
            </p>
            <Button asChild className="mt-7 h-11 px-4">
              <a href="/api/health" target="_blank" rel="noreferrer">
                View API response
                <ArrowUpRightIcon />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Button>
          </div>
          <ApiStatus />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
