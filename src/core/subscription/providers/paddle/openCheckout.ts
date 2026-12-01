// The only frontend file that knows Paddle (CLAUDE.md rule 7). Paddle.js is downloaded on first checkout only.
// VITE_PADDLE_CLIENT_TOKEN is a client-side token — public by design (not an API key).
import type { Paddle, PaddleEventData } from '@paddle/paddle-js'

let paddlePromise: Promise<Paddle> | null = null
let listener: ((e: PaddleEventData) => void) | null = null

function loadPaddle(): Promise<Paddle> {
  const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string | undefined
  if (!token) return Promise.reject(new Error('Checkout is not configured.'))
  paddlePromise ??= import('@paddle/paddle-js')
    .then(({ initializePaddle }) => initializePaddle({
      environment: import.meta.env.VITE_PADDLE_ENVIRONMENT === 'production' ? 'production' : 'sandbox',
      token,
      eventCallback: (e) => listener?.(e),
    }))
    .then((p) => {
      if (!p) throw new Error('Could not load checkout.')
      return p
    })
    .catch((e: unknown) => {
      paddlePromise = null
      throw e
    })
  return paddlePromise
}

/** Opens the Paddle overlay for a server-created transaction. */
export async function openPaddleCheckout(transactionId: string): Promise<'completed' | 'closed'> {
  const paddle = await loadPaddle()
  return new Promise((resolve) => {
    let completed = false
    listener = (e) => {
      if (e.name === 'checkout.completed') {
        completed = true
        // Let the user see Paddle's success screen briefly, then return to the app.
        setTimeout(() => paddle.Checkout.close(), 1500)
        resolve('completed')
      } else if (e.name === 'checkout.closed') {
        listener = null
        resolve(completed ? 'completed' : 'closed')
      }
    }
    paddle.Checkout.open({ transactionId })
  })
}
