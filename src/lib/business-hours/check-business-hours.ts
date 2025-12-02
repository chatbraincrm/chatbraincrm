import type { BusinessHours, Holiday } from "@prisma/client"
import { formatInTimeZone } from "date-fns-tz"

export type BusinessStatus = "OPEN" | "CLOSED_HOURS" | "CLOSED_HOLIDAY"

/**
 * Verifica se uma data/hora está dentro do horário comercial
 */
export function isWithinBusinessHours(
  now: Date,
  config: BusinessHours | null,
  holidays: Holiday[]
): BusinessStatus {
  // Se não há configuração ou está desabilitada, considerar sempre aberto
  if (!config || !config.enabled) {
    return "OPEN"
  }

  // Converter now para o timezone do workspace
  const timezone = config.timezone || "America/Sao_Paulo"
  const nowInTimezone = formatInTimeZone(now, timezone, "yyyy-MM-dd HH:mm:ss")
  const [datePart, timePart] = nowInTimezone.split(" ")
  const [year, month, day] = datePart.split("-").map(Number)
  const [hour, minute] = timePart.split(":").map(Number)

  // Criar data no timezone do workspace
  const localDate = new Date(year, month - 1, day, hour, minute)

  // 1. Verificar se é feriado
  for (const holiday of holidays) {
    const holidayDate = new Date(holiday.date)
    const holidayDateOnly = new Date(
      holidayDate.getFullYear(),
      holidayDate.getMonth(),
      holidayDate.getDate()
    )
    const currentDateOnly = new Date(localDate.getFullYear(), localDate.getMonth(), localDate.getDate())

    if (holidayDateOnly.getTime() === currentDateOnly.getTime()) {
      if (holiday.isFullDay) {
        return "CLOSED_HOLIDAY"
      }
      // Se não é dia inteiro, pode ter horários especiais (por enquanto, considerar fechado)
      return "CLOSED_HOLIDAY"
    }
  }

  // 2. Verificar dia da semana (0 = domingo, 1 = segunda, etc.)
  const dayOfWeek = localDate.getDay()
  const dayNames = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ] as const

  const dayName = dayNames[dayOfWeek]
  const openField = `${dayName}Open` as keyof BusinessHours
  const closeField = `${dayName}Close` as keyof BusinessHours

  const openTime = config[openField] as string | null
  const closeTime = config[closeField] as string | null

  // Se não há horário definido para o dia, considerar fechado
  if (!openTime || !closeTime) {
    return "CLOSED_HOURS"
  }

  // 3. Verificar se está dentro do horário
  const [openHour, openMinute] = openTime.split(":").map(Number)
  const [closeHour, closeMinute] = closeTime.split(":").map(Number)

  const currentMinutes = hour * 60 + minute
  const openMinutes = openHour * 60 + openMinute
  const closeMinutes = closeHour * 60 + closeMinute

  if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
    return "OPEN"
  }

  return "CLOSED_HOURS"
}

/**
 * Formata o horário de funcionamento para exibição
 */
export function formatBusinessHours(config: BusinessHours | null): string {
  if (!config || !config.enabled) {
    return "24 horas"
  }

  const days = [
    { name: "Segunda", open: config.mondayOpen, close: config.mondayClose },
    { name: "Terça", open: config.tuesdayOpen, close: config.tuesdayClose },
    { name: "Quarta", open: config.wednesdayOpen, close: config.wednesdayClose },
    { name: "Quinta", open: config.thursdayOpen, close: config.thursdayClose },
    { name: "Sexta", open: config.fridayOpen, close: config.fridayClose },
    { name: "Sábado", open: config.saturdayOpen, close: config.saturdayClose },
    { name: "Domingo", open: config.sundayOpen, close: config.sundayClose },
  ]

  const activeDays = days.filter((d) => d.open && d.close)

  if (activeDays.length === 0) {
    return "Fechado"
  }

  // Simplificar: se todos os dias têm o mesmo horário, mostrar uma vez
  const firstDay = activeDays[0]
  const allSame = activeDays.every(
    (d) => d.open === firstDay.open && d.close === firstDay.close
  )

  if (allSame && activeDays.length === 7) {
    return `Todos os dias: ${firstDay.open} - ${firstDay.close}`
  }

  // Caso contrário, mostrar os dias ativos
  return activeDays
    .map((d) => `${d.name}: ${d.open} - ${d.close}`)
    .join(", ")
}

