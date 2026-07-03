"use client"

import * as React from "react"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"
import { DayPicker } from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  buttonVariant = "ghost",
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
}) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "bg-background group/calendar p-3 [--cell-size:2rem] [[data-slot=card-content]_&]:bg-transparent [[data-slot=popover-content]_&]:bg-transparent",
        String.raw`rtl:**:[.rdp-button_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button_previous>svg]:rotate-180`,
        className
      )}
      classNames={{
        months: cn("relative flex flex-col gap-4 md:flex-row"),
        month: cn("flex w-full flex-col gap-4"),
        caption: cn(
          "flex h-[--cell-size] w-full items-center justify-between px-[--cell-size]"
        ),
        caption_label: cn(
          "select-none font-medium text-sm"
        ),
        nav: cn(
          "flex w-full items-center justify-between gap-1"
        ),
        nav_button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "h-[--cell-size] w-[--cell-size] select-none p-0 aria-disabled:opacity-50"
        ),
        nav_button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "h-[--cell-size] w-[--cell-size] select-none p-0 aria-disabled:opacity-50"
        ),
        table: "w-full border-collapse",
        head_row: "flex",
        head_cell: cn(
          "text-muted-foreground flex-1 select-none rounded-md text-[0.8rem] font-normal"
        ),
        row: cn("mt-2 flex w-full"),
        cell: cn(
          "group/day relative aspect-square h-full w-full select-none p-0 text-center"
        ),
        day: cn(
          "h-[--cell-size] w-[--cell-size] p-0 font-normal aria-selected:opacity-100 hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
        ),
        day_selected: cn(
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground"
        ),
        day_today: cn("bg-accent text-accent-foreground"),
        day_outside: cn("text-muted-foreground opacity-50"),
        day_disabled: cn("text-muted-foreground opacity-50"),
        day_range_middle: cn("rounded-none bg-accent"),
        day_hidden: cn("invisible"),
        ...classNames,
      }}
      components={{
        IconLeft: () => <ChevronLeftIcon className="size-4" />,
        IconRight: () => <ChevronRightIcon className="size-4" />,
      }}
      {...props}
    />
  )
}

export { Calendar }

