import { useQuery } from '@tanstack/react-query'
import RefreshIcon from 'lucide-react/icons/refresh-cw'
import { Button } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'
import { healthQueryOptions } from '@/lib/api/health'

export function ApiStatus() {
  const { data, isError, isFetching, isPaused, refetch } = useQuery(healthQueryOptions())
  const unavailable = isError || isPaused
  const checking = isFetching || (!data && !unavailable)
  const status = checking ? 'checking…' : unavailable ? 'unreachable' : data?.status

  return (
    <section aria-label="API health" className="min-w-0 rounded-2xl border bg-card text-card-foreground shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
        <p role="status" className="flex items-center gap-2.5 text-sm font-semibold">
          <span
            aria-hidden="true"
            className={cn(
              'size-2 rounded-full ring-4',
              checking
                ? 'bg-primary ring-primary/15'
                : unavailable
                  ? 'bg-destructive ring-destructive/15'
                  : 'bg-emerald-500 ring-emerald-500/15',
            )}
          />
          API health: {status}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={checking || isPaused}
          className="h-10 min-w-24"
          onClick={() => void refetch({ cancelRefetch: false })}
        >
          <RefreshIcon className={cn('size-3.5', checking && 'motion-safe:animate-spin')} />
          {isPaused ? 'Offline' : isError ? 'Retry' : 'Refresh'}
        </Button>
      </div>
      <dl className="grid gap-4 px-5 py-5 text-sm sm:px-6">
        <div className="flex justify-between gap-4">
          <dt className="shrink-0 text-muted-foreground">Version</dt>
          <dd className="min-w-0 text-right font-mono wrap-anywhere">{data?.version ?? '—'}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">{unavailable ? 'Last success' : 'Last checked'}</dt>
          <dd className="font-mono tabular-nums">
            {data ? (
              <time dateTime={data.timestamp} title={data.timestamp}>
                {data.timestamp.slice(11, 19)} UTC
              </time>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>
    </section>
  )
}
