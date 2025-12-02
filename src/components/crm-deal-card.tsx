"use client"

import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Link } from "next/link"
import type { DealListItem } from "@/modules/crm/actions"

interface CRMDealCardProps {
  deal: DealListItem
  isDragging?: boolean
}

export function CRMDealCard({ deal, isDragging }: CRMDealCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({
    id: deal.id,
    disabled: isDragging,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.5 : 1,
  }

  const formatValue = (cents: number | null, currency: string | null) => {
    if (!cents) return null
    const value = cents / 100
    const currencySymbol = currency === "BRL" ? "R$" : currency || ""
    return `${currencySymbol} ${value.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  const getStatusBadge = () => {
    if (deal.status === "WON") {
      return <Badge variant="default" className="text-xs">Ganho</Badge>
    }
    if (deal.status === "LOST") {
      return <Badge variant="destructive" className="text-xs">Perdido</Badge>
    }
    return <Badge variant="outline" className="text-xs">Aberto</Badge>
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`cursor-grab active:cursor-grabbing p-3 hover:shadow-md transition-shadow ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-medium text-sm flex-1">{deal.title}</h4>
          {getStatusBadge()}
        </div>

        {deal.contactName && (
          <p className="text-xs text-muted-foreground">
            👤 {deal.contactName}
          </p>
        )}

        {deal.valueCents && (
          <p className="text-sm font-semibold text-primary">
            {formatValue(deal.valueCents, deal.currency)}
          </p>
        )}

        {deal.conversationId && (
          <Link
            href={`/app/inbox?conversation=${deal.conversationId}`}
            className="text-xs text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            Ver conversa →
          </Link>
        )}
      </div>
    </Card>
  )
}

