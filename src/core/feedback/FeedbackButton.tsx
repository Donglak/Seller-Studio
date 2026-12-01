import { useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { MessageSquareIcon } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { t } from '@/strings/en'

const f = t.feedback

/** Beta feedback: stored via submit_feedback() (rate-limited), read by the team in Supabase. */
export function FeedbackButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const { pathname } = useLocation()
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('submit_feedback', { p_message: message, p_page: pathname })
      if (error) throw new Error(error.message.includes('feedback_rate_limit') ? f.rateLimited : f.error)
    },
    onSuccess: () => setMessage(''),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (message.trim().length >= 3) send.mutate()
  }

  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) send.reset() }}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className={`justify-start ${className}`}>
          <MessageSquareIcon /> {f.open}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full p-6 sm:max-w-md">
        <SheetHeader className="p-0">
          <SheetTitle>{f.title}</SheetTitle>
          <SheetDescription>{f.description}</SheetDescription>
        </SheetHeader>
        {send.isSuccess ? (
          <p role="status" className="mt-4 text-sm">{f.thanks}</p>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <Label htmlFor="feedback-message">{f.label}</Label>
            <textarea id="feedback-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={6}
              maxLength={2000} placeholder={f.placeholder}
              className="w-full rounded-md border border-input bg-transparent p-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
            {send.error && <p role="alert" className="text-sm text-destructive">{send.error.message}</p>}
            <Button type="submit" disabled={send.isPending || message.trim().length < 3}>{send.isPending ? f.sending : f.send}</Button>
          </form>
        )}
      </SheetContent>
    </Sheet>
  )
}
