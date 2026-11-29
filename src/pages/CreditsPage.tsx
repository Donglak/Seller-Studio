import { useCreditBalance, useCreditHistory } from '@/core/credits/useCreditBalance'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { t } from '@/strings/en'

export function CreditsPage() {
  const balance = useCreditBalance()
  const history = useCreditHistory()

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t.credits.title}</h1>
        <p className="text-sm text-muted-foreground">{t.credits.sub}</p>
      </div>

      <Card>
        <CardHeader>
          <CardDescription>{t.credits.balance}</CardDescription>
          <CardTitle className="text-3xl">{balance.data ?? '…'}</CardTitle>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t.credits.history}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {history.data && history.data.length === 0 && <p className="text-sm text-muted-foreground">{t.credits.empty}</p>}
          {history.data && history.data.length > 0 && (
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 font-normal">{t.credits.cols.date}</th>
                  <th className="py-2 font-normal">{t.credits.cols.activity}</th>
                  <th className="py-2 text-right font-normal">{t.credits.cols.change}</th>
                  <th className="py-2 text-right font-normal">{t.credits.cols.balance}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {history.data.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 whitespace-nowrap">{new Date(tx.created_at).toLocaleString()}</td>
                    <td className="py-2">{t.credits.types[tx.transaction_type] ?? tx.transaction_type}</td>
                    <td className={`py-2 text-right tabular-nums ${tx.amount < 0 ? 'text-destructive' : 'text-emerald-700'}`}>
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                    </td>
                    <td className="py-2 text-right tabular-nums">{tx.balance_after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
