// Minimal ambient types so `tsc -p tsconfig.functions.json` can type-check Edge Functions
// without a local Deno install. The real runtime is Supabase Edge Runtime (Deno).
declare namespace Deno {
  const env: { get(key: string): string | undefined }
  function serve(handler: (req: Request) => Response | Promise<Response>): unknown
}

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void }
