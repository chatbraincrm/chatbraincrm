"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

type LeadFormPublicProps = {
  form: {
    id: string
    name: string
    slug: string
    description: string | null
    redirectUrl: string | null
  }
  utms?: {
    utm_source?: string
    utm_medium?: string
    utm_campaign?: string
    utm_term?: string
    utm_content?: string
  }
}

export function LeadFormPublic({ form, utms }: LeadFormPublicProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [message, setMessage] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      // Construir URL com UTM params
      const submitUrl = new URL(`/api/forms/${form.slug}/submit`, window.location.origin)
      if (utms?.utm_source) submitUrl.searchParams.set("utm_source", utms.utm_source)
      if (utms?.utm_medium) submitUrl.searchParams.set("utm_medium", utms.utm_medium)
      if (utms?.utm_campaign)
        submitUrl.searchParams.set("utm_campaign", utms.utm_campaign)
      if (utms?.utm_term) submitUrl.searchParams.set("utm_term", utms.utm_term)
      if (utms?.utm_content)
        submitUrl.searchParams.set("utm_content", utms.utm_content)

      const response = await fetch(submitUrl.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          email: email || undefined,
          phone: phone || undefined,
          message: message || undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Erro ao enviar formulário")
      }

      setSubmitted(true)

      // Redirecionar se houver redirectUrl
      if (data.redirectUrl) {
        setTimeout(() => {
          window.location.href = data.redirectUrl
        }, 2000)
      }
    } catch (err: any) {
      setError(err.message || "Erro ao enviar formulário. Tente novamente.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
          <div className="mb-4">
            <svg
              className="mx-auto h-12 w-12 text-green-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Formulário enviado com sucesso!
          </h2>
          <p className="text-gray-600">
            {form.redirectUrl
              ? "Você será redirecionado em instantes..."
              : "Entraremos em contato em breve."}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">
            {form.name}
          </h1>
          {form.description && (
            <p className="text-gray-600 text-sm">{form.description}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Campos ocultos para UTM */}
          {utms?.utm_source && (
            <input type="hidden" name="utm_source" value={utms.utm_source} />
          )}
          {utms?.utm_medium && (
            <input type="hidden" name="utm_medium" value={utms.utm_medium} />
          )}
          {utms?.utm_campaign && (
            <input type="hidden" name="utm_campaign" value={utms.utm_campaign} />
          )}
          {utms?.utm_term && (
            <input type="hidden" name="utm_term" value={utms.utm_term} />
          )}
          {utms?.utm_content && (
            <input type="hidden" name="utm_content" value={utms.utm_content} />
          )}

          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Nome completo <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Seu nome completo"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              E-mail
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Telefone
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="(00) 00000-0000"
            />
          </div>

          <div>
            <label
              htmlFor="message"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Mensagem
            </label>
            <textarea
              id="message"
              name="message"
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Conte-nos mais sobre você..."
            />
            <p className="text-xs text-gray-500 mt-1">
              {message.length}/2000 caracteres
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Enviando..." : "Enviar"}
          </button>
        </form>
      </div>
    </div>
  )
}

