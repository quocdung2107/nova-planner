import React from "react"
import { Check, Copy, RotateCcw } from "lucide-react"

import logoLight from "#assets/logo-light.svg"
import logoDark from "#assets/logo-dark.svg"
import { Button } from "#components/ui/button"

interface State {
  error: Error | null
  showDetails: boolean
  copied: boolean
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null, showDetails: false, copied: false }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("NOVA Planner crashed:", error, info)
  }

  private copyDetails = async () => {
    const { error } = this.state
    if (!error) return
    try {
      await navigator.clipboard.writeText(`${error.message}\n\n${error.stack ?? ""}`)
      this.setState({ copied: true })
      setTimeout(() => this.setState({ copied: false }), 2000)
    } catch {
      this.setState({ showDetails: true })
    }
  }

  render() {
    const { error, showDetails, copied } = this.state
    if (!error) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="flex justify-center">
            <img src={logoLight} alt="NOVA Planner" className="size-12 dark:hidden" />
            <img src={logoDark} alt="NOVA Planner" className="hidden size-12 dark:block" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
            <p className="text-sm text-muted-foreground">
              NOVA hit an unexpected error. Your data is stored on this device and
              hasn't been touched — reloading the app should get you back in.
            </p>
          </div>
          <div className="flex justify-center gap-2">
            <Button onClick={() => window.location.reload()}>
              <RotateCcw className="size-4" />
              Reload app
            </Button>
            <Button variant="outline" onClick={this.copyDetails}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy error details"}
            </Button>
          </div>
          <div>
            <button
              type="button"
              className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              onClick={() => this.setState(s => ({ showDetails: !s.showDetails }))}
            >
              {showDetails ? "Hide technical details" : "Show technical details"}
            </button>
            {showDetails && (
              <pre className="mt-3 max-h-64 overflow-auto rounded-lg border bg-card p-3 text-left font-mono text-xs whitespace-pre-wrap text-muted-foreground">
                {error.message}
                {"\n\n"}
                {error.stack}
              </pre>
            )}
          </div>
        </div>
      </div>
    )
  }
}
