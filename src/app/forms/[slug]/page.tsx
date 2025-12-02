import { notFound } from "next/navigation"
import { getLeadFormBySlug } from "@/modules/crm/lead-form-actions"
import { LeadFormPublic } from "@/components/lead-form-public"

export const dynamic = "force-dynamic"

export default async function LeadFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { slug } = await params
  const search = await searchParams

  const form = await getLeadFormBySlug(slug)

  if (!form) {
    notFound()
  }

  // Extrair UTM params
  const utms = {
    utm_source: search.utm_source as string | undefined,
    utm_medium: search.utm_medium as string | undefined,
    utm_campaign: search.utm_campaign as string | undefined,
    utm_term: search.utm_term as string | undefined,
    utm_content: search.utm_content as string | undefined,
  }

  return <LeadFormPublic form={form} utms={utms} />
}

