// NOVA v1 is local-only: cloud sync (Turso) is intentionally disabled in this
// setup UI. The supporting code remains in #lib/config, #lib/turso and
// #lib/sync so cloud mode can be re-enabled in a future release.
import { useState } from "react"
import { useNavigate } from "react-router"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowRight, HardDrive, Loader2, ShieldCheck, WifiOff } from "lucide-react"

import logoLight from "#assets/logo-light.svg"
import logoDark from "#assets/logo-dark.svg"
import { setAppMode } from "#lib/config"
import { saveProfile } from "#lib/profile"
import { Button } from "#components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "#components/ui/form"
import { Input } from "#components/ui/input"
import { cn } from "#lib/utils"

// ── Schemas ───────────────────────────────────────────────────────
const profileSchema = z.object({
  name: z.string().min(1, "Name is required"),
})

type ProfileValues = z.infer<typeof profileSchema>
type Step = "choose" | "profile"

const benefits = [
  { icon: ShieldCheck, text: "Private by design — your data never leaves this device" },
  { icon: WifiOff,     text: "Works fully offline, no account and no sign-up" },
  { icon: HardDrive,   text: "Back up, restore or move your data whenever you like" },
]

export default function SetupPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>("choose")
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "" },
  })

  function handleLocalOnly() {
    setAppMode("local")
    setStep("profile")
  }

  async function handleProfileSubmit(values: ProfileValues) {
    setSubmitting(true)
    setSubmitError(null)
    try {
      await saveProfile({ name: values.name.trim(), email: "" })
      navigate("/dashboard", { replace: true })
    } catch (err) {
      console.error("Failed to save profile:", err)
      setSubmitError("We couldn't save your profile on this device. Please try again.")
      setSubmitting(false)
    }
  }

  const stepIndex = step === "choose" ? 0 : 1

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      {/* Starlight wash */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_50%_-10%,var(--accent),transparent_70%)] opacity-70"
      />
      <div className="relative w-full max-w-md space-y-8">
        {/* Brand */}
        <div className="space-y-4 text-center">
          <div className="flex justify-center">
            <img src={logoLight} alt="NOVA Planner" className="size-14 dark:hidden" />
            <img src={logoDark} alt="NOVA Planner" className="hidden size-14 dark:block" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {step === "choose" ? "Welcome to NOVA Planner" : "What should we call you?"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {step === "choose"
                ? "Your planner lives on this device — private by design. No account, no cloud."
                : "Just your name, so NOVA can greet you. It stays on this device."}
            </p>
          </div>
          {/* Step indicator */}
          <div className="flex items-center justify-center gap-2" aria-label={`Step ${stepIndex + 1} of 2`}>
            {[0, 1].map(i => (
              <span
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === stepIndex ? "w-8 bg-primary" : "w-3 bg-border"
                )}
              />
            ))}
          </div>
        </div>

        {/* Step 1 — Local only */}
        {step === "choose" && (
          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border bg-card p-6 shadow-xs">
              {benefits.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-start gap-3 text-sm">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-4" />
                  </span>
                  <span className="pt-1.5">{text}</span>
                </div>
              ))}
            </div>
            <Button size="lg" className="w-full" onClick={handleLocalOnly}>
              Continue — local only
              <ArrowRight className="size-4" />
            </Button>
          </div>
        )}

        {/* Step 2 — Profile */}
        {step === "profile" && (
          <Form {...profileForm}>
            <form onSubmit={profileForm.handleSubmit(handleProfileSubmit)} className="space-y-4">
              <FormField control={profileForm.control} name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your name" autoFocus autoComplete="name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {submitError && (
                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {submitError}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  disabled={submitting}
                  onClick={() => setStep("choose")}
                >
                  Back
                </Button>
                <Button type="submit" className="flex-1" disabled={submitting}>
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  {submitting ? "Setting up…" : "Get started"}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </div>
    </div>
  )
}
