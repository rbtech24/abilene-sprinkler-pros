import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

const Input = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(40),
  email: z.string().trim().max(255).optional(),
  address: z.string().trim().min(4).max(200),
  zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter a 5-digit ZIP code."),
  serviceDate: z.string().trim().max(20),
  message: z.string().trim().max(2000),
  company: z.string().max(80).optional(),
})

export const submitLead = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    // Honeypot: bots fill the hidden "company" field. Pretend success, send nothing.
    if (data.company) return { ok: true as const }

    const digits = data.phone.replace(/\D+/g, "")
    if (digits.length < 10 || digits.length > 11) throw new Error("Enter a valid phone number.")

    const email = (data.email ?? "").trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email or leave it blank.")

    const sd = data.serviceDate
    const todayCT = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date())
    const maxD = new Date()
    maxD.setFullYear(maxD.getFullYear() + 2)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sd) || Number.isNaN(Date.parse(sd + "T12:00:00Z"))) throw new Error("Please choose a preferred service date.")
    if (sd < todayCT) throw new Error("Preferred service date cannot be in the past.")
    if (sd > maxD.toISOString().slice(0, 10)) throw new Error("Please choose a date within the next two years.")
    const sdPretty = new Date(sd + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

    const apiKey = process.env["RESEND_API_KEY"]
    if (!apiKey) throw new Error("Online requests are not available right now. Please call (855) 695-1000.")
    const to = process.env["LEAD_TO"] || "admin@mrsprinklerrepair.com"
    const from = process.env["RESEND_FROM"] || "Abilene Sprinkler Repair <forms@mrsprinklerrepair.com>"
    const subject = `Abilene Sprinkler Repair - new service request - ${data.name}`
    const text = [
      `From: ${data.name}`,
      `Phone: ${data.phone}`,
      `Email: ${email || "not provided"}`,
      `Street Address: ${data.address}`,
      `Zip Code: ${data.zip}`,
      `Preferred Service Date: ${sdPretty} (${sd})`,
      `Message: ${data.message || "(no message)"}`,
      "",
      "-- ",
      "Sent from the contact form on https://abilenesprinklerrepair.com",
    ].join("\n")

    const payload: Record<string, unknown> = { from, to: [to], subject, text }
    if (email) payload["reply_to"] = email

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      console.error("Resend failed", res.status, (await res.text()).slice(0, 300))
      throw new Error("We could not send that request. Please call (855) 695-1000.")
    }
    return { ok: true as const }
  })
