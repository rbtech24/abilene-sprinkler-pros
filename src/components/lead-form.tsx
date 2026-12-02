import { useState, type FormEvent } from "react"
import { submitLead } from "@/lib/lead.functions"

const field = "mt-1.5 w-full rounded-[12px] bg-background px-3.5 py-3 text-sm text-foreground ring-1 ring-line outline-none transition focus:ring-2 focus:ring-primary"

export function LeadForm() {
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const v = (k: string) => String(f.get(k) ?? "")
    setBusy(true)
    setError("")
    try {
      await submitLead({ data: { name: v("name"), phone: v("phone"), email: v("email"), address: v("address"), zip: v("zip"), serviceDate: v("serviceDate"), message: v("message"), company: v("company") } })
      form.reset()
      setDone(true)
    } catch (err) {
      setError(err instanceof Error && err.message && !err.message.startsWith("[") ? err.message : "Please check the form and try again, or call (855) 695-1000.")
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div id="request-form" role="status" className="rounded-[20px] bg-card p-6 ring-1 ring-line md:p-8">
        <h2 className="font-display text-2xl font-bold">Thank you. Your request was sent.</h2>
        <p className="mt-3 text-sm leading-6 text-cool">We will call you to confirm a time before any work begins. For anything urgent, call (855) 695-1000.</p>
      </div>
    )
  }

  return (
    <form id="request-form" onSubmit={onSubmit} className="rounded-[20px] bg-card p-6 ring-1 ring-line md:p-8" aria-labelledby="request-form-title">
      <h2 id="request-form-title" className="font-display text-2xl font-bold">Request service online</h2>
      <p className="mt-2 text-sm leading-6 text-cool">Tell us what the system is doing. We call back to confirm a time before any work begins.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Name *<input name="name" required maxLength={80} autoComplete="name" className={field} /></label>
        <label className="text-sm font-medium">Phone *<input name="phone" type="tel" required maxLength={40} autoComplete="tel" className={field} /></label>
        <label className="text-sm font-medium sm:col-span-2">Email (optional, for replies)<input name="email" type="email" maxLength={255} autoComplete="email" className={field} /></label>
        <label className="text-sm font-medium sm:col-span-2">Service address *<input name="address" required maxLength={200} autoComplete="street-address" className={field} /></label>
        <label className="text-sm font-medium">ZIP code *<input name="zip" required inputMode="numeric" pattern="\d{5}(-\d{4})?" maxLength={10} autoComplete="postal-code" className={field} /></label>
        <label className="text-sm font-medium">Preferred service date *<input name="serviceDate" type="date" required min={today} className={field} /></label>
        <label className="text-sm font-medium sm:col-span-2">Message<textarea name="message" rows={4} maxLength={2000} placeholder="Dry zone, leak, broken head, controller message..." className={field} /></label>
      </div>
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
        <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {error ? <p role="alert" className="mt-4 text-sm font-semibold text-destructive">{error}</p> : null}
      <button type="submit" disabled={busy} className="mt-6 w-full rounded-[14px] bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition disabled:opacity-60 sm:w-auto">{busy ? "Sending..." : "Request service"}</button>
    </form>
  )
}
