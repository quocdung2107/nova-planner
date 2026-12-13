import type { ComponentProps } from "react"
import { Button } from "#components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/ui/tooltip"

interface IconButtonProps extends Omit<ComponentProps<typeof Button>, "aria-label"> {
  /** Accessible name; also used as the tooltip unless `tooltip` overrides it. */
  label: string
  /** Tooltip text when it should say more than the label (e.g. a shortcut). */
  tooltip?: string
  tooltipSide?: ComponentProps<typeof TooltipContent>["side"]
}

/**
 * Icon-only button that cannot ship without an aria-label + tooltip
 * (audit Q4). For dropdown-menu triggers, wrap in the order
 * <Tooltip><TooltipTrigger asChild><DropdownMenuTrigger asChild>… instead,
 * since the menu trigger must compose directly onto the button.
 */
export function IconButton({ label, tooltip, tooltipSide, ...props }: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button aria-label={label} {...props} />
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>{tooltip ?? label}</TooltipContent>
    </Tooltip>
  )
}
