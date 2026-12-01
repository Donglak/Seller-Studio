import { Link } from 'react-router'
import { BRAND } from '@/config/brand'
import { Button } from '@/components/ui/button'
import { t } from '@/strings/en'

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-semibold">{BRAND.name}</p>
      <h1 className="text-3xl font-bold">{t.notFound.title}</h1>
      <p className="max-w-sm text-muted-foreground">{t.notFound.body}</p>
      <Button asChild><Link to="/">{t.notFound.home}</Link></Button>
    </main>
  )
}
