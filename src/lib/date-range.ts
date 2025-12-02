import { subDays, startOfDay, endOfDay } from "date-fns"

export type DashboardRange = "7d" | "30d" | "90d"

export function getRangeDates(range: DashboardRange): { from: Date; to: Date } {
  const to = endOfDay(new Date())
  let days = 7

  switch (range) {
    case "7d":
      days = 7
      break
    case "30d":
      days = 30
      break
    case "90d":
      days = 90
      break
  }

  const from = startOfDay(subDays(new Date(), days - 1))

  return { from, to }
}

export function getRangeLabel(range: DashboardRange): string {
  switch (range) {
    case "7d":
      return "7 dias"
    case "30d":
      return "30 dias"
    case "90d":
      return "90 dias"
  }
}

