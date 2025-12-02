import { PrismaClient } from "@prisma/client"
import { hashPassword } from "../src/lib/auth"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Iniciando seed...")

  // 1. Criar usuário administrador da plataforma
  const adminEmail = "admin@chatbrain.dev"
  const adminPassword = "admin123"

  let adminUser = await prisma.user.findUnique({
    where: { email: adminEmail },
  })

  if (!adminUser) {
    const passwordHash = await hashPassword(adminPassword)
    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        name: "Admin ChatBrain",
        passwordHash,
        isPlatformAdmin: true,
      },
    })
    console.log("✅ Usuário administrador criado:", adminUser.email)
  } else {
    console.log("ℹ️  Usuário administrador já existe:", adminUser.email)
  }

  // 2. Criar Workspace Demo
  let workspace = await prisma.workspace.findFirst({
    where: { slug: "workspace-demo" },
  })

  if (!workspace) {
    workspace = await prisma.workspace.create({
      data: {
        name: "Workspace Demo",
        slug: "workspace-demo",
        status: "ACTIVE",
      },
    })
    console.log("✅ Workspace Demo criado:", workspace.name)
  } else {
    console.log("ℹ️  Workspace Demo já existe:", workspace.name)
  }

  // 3. Criar relacionamento WorkspaceUser
  const workspaceUser = await prisma.workspaceUser.findFirst({
    where: {
      userId: adminUser.id,
      workspaceId: workspace.id,
    },
  })

  if (!workspaceUser) {
    await prisma.workspaceUser.create({
      data: {
        userId: adminUser.id,
        workspaceId: workspace.id,
        role: "OWNER",
      },
    })
    console.log("✅ Relacionamento WorkspaceUser criado")
  } else {
    console.log("ℹ️  Relacionamento WorkspaceUser já existe")
  }

  // 4. Criar AiConfig básico para o workspace
  let aiConfig = await prisma.aiConfig.findUnique({
    where: { workspaceId: workspace.id },
  })

  if (!aiConfig) {
    aiConfig = await prisma.aiConfig.create({
      data: {
        workspaceId: workspace.id,
        openaiApiKey: "sk-DEMO-PLACEHOLDER-KEY-REPLACE-WITH-REAL-KEY",
        defaultModel: "gpt-4o-mini",
        temperature: 0.3,
        maxTokens: 1024,
        systemPrompt: `Você é o agente de atendimento da empresa usando o ChatBrain.
Responda em português do Brasil de forma amigável, profissional e prestativa.
Se o cliente pedir para falar com um humano, seja educado e deixe claro que vai encaminhar a solicitação.
Use as informações da base de conhecimento quando relevante para responder às perguntas do cliente.`,
        canScheduleAppointments: false,
        canRescheduleAppointments: false,
        canCancelAppointments: false,
        isEnabled: true,
        autoStartOnNewConversations: true,
      },
    })
    console.log("✅ AiConfig criado para o workspace")
  } else {
    // Atualizar valores padrão se já existir
    await prisma.aiConfig.update({
      where: { id: aiConfig.id },
      data: {
        temperature: 0.3,
        maxTokens: 1024,
      },
    })
    console.log("ℹ️  AiConfig já existe para o workspace (valores atualizados)")
  }

  // 4.1. Criar documentos de Base de Conhecimento
  const knowledgeDocs = [
    {
      title: "Sobre o ChatBrain",
      content: `O ChatBrain é uma plataforma completa de atendimento ao cliente que centraliza conversas de múltiplos canais (WhatsApp, Instagram, Facebook) em uma única interface.

Principais funcionalidades:
- Inbox unificada para gerenciar todas as conversas
- Atendimento com IA integrado
- CRM em formato Kanban para gestão de vendas
- Calendário e agendamento de compromissos
- Base de conhecimento para treinar a IA

Nossa missão é facilitar o atendimento ao cliente e melhorar a experiência tanto para os clientes quanto para as equipes de suporte.`,
      tags: "produto, plataforma, funcionalidades",
      sourceType: "manual",
    },
    {
      title: "Política de Atendimento",
      content: `Nossa política de atendimento prioriza:

1. Respeito e cordialidade: Sempre trate o cliente com educação e respeito, independente da situação.

2. Resolução rápida: Busque resolver o problema do cliente de forma eficiente e rápida.

3. Transparência: Seja honesto sobre o que podemos ou não fazer. Se não souber algo, seja transparente e ofereça buscar a informação.

4. Escalação para humano: Se o cliente solicitar explicitamente falar com um atendente humano, ou se a situação for complexa demais, encaminhe para um agente humano imediatamente.

5. Follow-up: Após resolver um problema, verifique se o cliente ficou satisfeito com a solução.`,
      tags: "política, atendimento, regras",
      sourceType: "manual",
    },
    {
      title: "Regras de Agendamento",
      content: `Ao agendar compromissos para clientes, siga estas regras:

1. Horário comercial: Agendamentos devem ser feitos apenas em horário comercial (segunda a sexta, 9h às 18h).

2. Feriados: Não agende compromissos em feriados nacionais ou regionais.

3. Disponibilidade: Sempre verifique a disponibilidade no calendário antes de confirmar um agendamento.

4. Confirmação: Sempre confirme o agendamento com o cliente, informando data, horário e local (se aplicável).

5. Lembretes: Informe ao cliente que ele receberá um lembrete antes do compromisso.

6. Cancelamento: Se o cliente solicitar cancelamento, seja prestativo e ofereça reagendar se necessário.`,
      tags: "agendamento, calendário, regras",
      sourceType: "manual",
    },
  ]

  for (const doc of knowledgeDocs) {
    const existing = await prisma.aiKnowledgeDocument.findFirst({
      where: {
        workspaceId: workspace.id,
        title: doc.title,
      },
    })

    if (!existing) {
      await prisma.aiKnowledgeDocument.create({
        data: {
          workspaceId: workspace.id,
          title: doc.title,
          content: doc.content,
          tags: doc.tags,
          sourceType: doc.sourceType,
        },
      })
      console.log(`✅ Documento de conhecimento criado: ${doc.title}`)
    }
  }

  // 5. Criar canais de exemplo
  const channels = []
  const channelData = [
    {
      name: "WhatsApp Principal",
      type: "WHATSAPP_OFFICIAL" as const,
      whatsappPhoneNumber: "+5511999999999",
      whatsappBusinessId: "123456789",
      whatsappCloudApiToken: "demo_token_whatsapp_cloud",
    },
    {
      name: "@empresa_demo",
      type: "INSTAGRAM_DM" as const,
      instagramPageId: "123456789012345",
      instagramAppId: "demo_instagram_app_id",
      instagramAppSecret: "demo_instagram_app_secret",
    },
    {
      name: "Facebook Messenger",
      type: "FACEBOOK_MESSENGER" as const,
      facebookPageId: "987654321098765",
      facebookAppId: "demo_facebook_app_id",
      facebookAppSecret: "demo_facebook_app_secret",
    },
    {
      name: "Webchat Interno",
      type: "INTERNAL_WEBCHAT" as const,
    },
  ]

  for (const channelInfo of channelData) {
    let channel = await prisma.channel.findFirst({
      where: {
        workspaceId: workspace.id,
        name: channelInfo.name,
      },
    })

    if (!channel) {
      channel = await prisma.channel.create({
        data: {
          workspaceId: workspace.id,
          name: channelInfo.name,
          type: channelInfo.type,
          status: "ACTIVE",
          ...channelInfo,
        },
      })
      channels.push(channel)
      console.log(`✅ Canal criado: ${channelInfo.name}`)
    } else {
      channels.push(channel)
      console.log(`ℹ️  Canal já existe: ${channelInfo.name}`)
    }
  }

  // Usar o primeiro canal (WhatsApp) como padrão para conversas existentes
  const channel = channels[0] || await prisma.channel.findFirst({
    where: { workspaceId: workspace.id },
  })

  // 6. Criar 3 contatos de teste
  const contacts = []
  const contactNames = ["João Silva", "Maria Santos", "Pedro Oliveira"]
  const contactPhones = ["+5511999999999", "+5511888888888", "+5511777777777"]

  for (let i = 0; i < 3; i++) {
    let contact = await prisma.contact.findFirst({
      where: {
        workspaceId: workspace.id,
        phone: contactPhones[i],
      },
    })

    if (!contact) {
      contact = await prisma.contact.create({
        data: {
          workspaceId: workspace.id,
          name: contactNames[i],
          phone: contactPhones[i],
          email: `contato${i + 1}@exemplo.com`,
        },
      })
      contacts.push(contact)
      console.log(`✅ Contato criado: ${contact.name}`)
    } else {
      contacts.push(contact)
      console.log(`ℹ️  Contato já existe: ${contact.name}`)
    }
  }

  // 7. Criar 3 conversas de exemplo

  // Conversa A: IA ativa
  let conversationA = await prisma.conversation.findFirst({
    where: {
      workspaceId: workspace.id,
      contactId: contacts[0].id,
    },
  })

  if (!conversationA) {
    conversationA = await prisma.conversation.create({
      data: {
        workspaceId: workspace.id,
        contactId: contacts[0].id,
        channelId: channel.id,
        status: "OPEN",
        currentHandler: "AI",
        aiStatus: "ENABLED",
        humanRequested: false,
        lastMessageAt: new Date(),
      },
    })

    // Mensagens da Conversa A
    await prisma.message.createMany({
      data: [
        {
          workspaceId: workspace.id,
          conversationId: conversationA.id,
          direction: "INCOMING",
          content: "Olá, gostaria de saber mais sobre seus produtos.",
          sentAt: new Date(Date.now() - 3600000), // 1 hora atrás
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationA.id,
          direction: "AI",
          content: "Olá! Fico feliz em ajudar. Que tipo de produto você está procurando?",
          sentAt: new Date(Date.now() - 3500000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationA.id,
          direction: "INCOMING",
          content: "Estou interessado em planos empresariais.",
          sentAt: new Date(Date.now() - 3400000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationA.id,
          direction: "AI",
          content: "Perfeito! Temos vários planos empresariais. Posso enviar mais informações?",
          sentAt: new Date(Date.now() - 3300000),
        },
      ],
    })
    console.log("✅ Conversa A criada (IA ativa)")
  } else {
    console.log("ℹ️  Conversa A já existe")
  }

  // Conversa B: Cliente pediu humano
  let conversationB = await prisma.conversation.findFirst({
    where: {
      workspaceId: workspace.id,
      contactId: contacts[1].id,
    },
  })

  if (!conversationB) {
    conversationB = await prisma.conversation.create({
      data: {
        workspaceId: workspace.id,
        contactId: contacts[1].id,
        channelId: channel.id,
        status: "OPEN",
        currentHandler: "HUMAN",
        aiStatus: "PAUSED",
        aiPausedByUserId: adminUser.id,
        aiPausedReason: "Cliente solicitou atendimento humano",
        humanRequested: true,
        humanRequestedAt: new Date(Date.now() - 1800000), // 30 min atrás
        assignedToUserId: adminUser.id,
        lastMessageAt: new Date(),
      },
    })

    // Mensagens da Conversa B
    await prisma.message.createMany({
      data: [
        {
          workspaceId: workspace.id,
          conversationId: conversationB.id,
          direction: "INCOMING",
          content: "Preciso de ajuda urgente!",
          sentAt: new Date(Date.now() - 2000000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationB.id,
          direction: "AI",
          content: "Olá! Como posso ajudá-lo hoje?",
          sentAt: new Date(Date.now() - 1950000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationB.id,
          direction: "INCOMING",
          content: "Quero falar com um atendente humano, por favor.",
          sentAt: new Date(Date.now() - 1900000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationB.id,
          direction: "OUTGOING",
          content: "Olá! Sou o atendente humano. Como posso ajudá-lo?",
          authorUserId: adminUser.id,
          sentAt: new Date(Date.now() - 1800000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationB.id,
          direction: "INCOMING",
          content: "Obrigado! Preciso resolver um problema com minha conta.",
          sentAt: new Date(Date.now() - 1700000),
        },
      ],
    })
    console.log("✅ Conversa B criada (cliente pediu humano)")
  } else {
    console.log("ℹ️  Conversa B já existe")
  }

  // Conversa C: IA desativada definitivamente
  let conversationC = await prisma.conversation.findFirst({
    where: {
      workspaceId: workspace.id,
      contactId: contacts[2].id,
    },
  })

  if (!conversationC) {
    conversationC = await prisma.conversation.create({
      data: {
        workspaceId: workspace.id,
        contactId: contacts[2].id,
        channelId: channel.id,
        status: "OPEN",
        currentHandler: "HUMAN",
        aiStatus: "DISABLED",
        aiPausedByUserId: adminUser.id,
        aiPausedReason: "Solicitado pelo cliente",
        humanRequested: false,
        assignedToUserId: adminUser.id,
        lastMessageAt: new Date(),
      },
    })

    // Mensagens da Conversa C
    await prisma.message.createMany({
      data: [
        {
          workspaceId: workspace.id,
          conversationId: conversationC.id,
          direction: "INCOMING",
          content: "Olá, preciso de suporte técnico.",
          sentAt: new Date(Date.now() - 900000), // 15 min atrás
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationC.id,
          direction: "OUTGOING",
          content: "Olá! Sou o atendente. Em que posso ajudá-lo?",
          authorUserId: adminUser.id,
          sentAt: new Date(Date.now() - 800000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationC.id,
          direction: "INCOMING",
          content: "Tenho um problema com o sistema.",
          sentAt: new Date(Date.now() - 700000),
        },
        {
          workspaceId: workspace.id,
          conversationId: conversationC.id,
          direction: "OUTGOING",
          content: "Pode me descrever melhor o problema?",
          authorUserId: adminUser.id,
          sentAt: new Date(Date.now() - 600000),
        },
      ],
    })
    console.log("✅ Conversa C criada (IA desativada)")
  } else {
    console.log("ℹ️  Conversa C já existe")
  }

  // 8. Criar 3 calendários
  const calendarNames = [
    "Calendário Comercial",
    "Suporte Técnico",
    "Consultas – Dr. João",
  ]
  const calendarColors = ["#3B82F6", "#10B981", "#F59E0B"]
  const calendars = []

  for (let i = 0; i < 3; i++) {
    let calendar = await prisma.calendar.findFirst({
      where: {
        workspaceId: workspace.id,
        name: calendarNames[i],
      },
    })

    if (!calendar) {
      calendar = await prisma.calendar.create({
        data: {
          workspaceId: workspace.id,
          name: calendarNames[i],
          type: "INTERNAL",
          timezone: "America/Sao_Paulo",
          color: calendarColors[i],
          isActive: true,
        },
      })
      calendars.push(calendar)
      console.log(`✅ Calendário criado: ${calendar.name}`)
    } else {
      calendars.push(calendar)
      console.log(`ℹ️  Calendário já existe: ${calendar.name}`)
    }
  }

  // 9. Criar appointments de exemplo
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  
  // Appointments no Calendário Comercial
  const commercialAppointments = [
    {
      title: "Reunião com Cliente ABC",
      description: "Apresentação de proposta comercial",
      startDate: new Date(today.getTime() + 9 * 60 * 60 * 1000), // 9h hoje
      endDate: new Date(today.getTime() + 10 * 60 * 60 * 1000), // 10h hoje
      status: "SCHEDULED" as const,
      source: "AGENT_HUMAN" as const,
      contactId: contacts[0].id,
    },
    {
      title: "Follow-up Cliente XYZ",
      description: "Acompanhamento pós-venda",
      startDate: new Date(today.getTime() + 14 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000), // 14h amanhã
      endDate: new Date(today.getTime() + 15 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000), // 15h amanhã
      status: "SCHEDULED" as const,
      source: "MANUAL" as const,
      contactId: contacts[1].id,
    },
  ]

  for (const apt of commercialAppointments) {
    const existing = await prisma.appointment.findFirst({
      where: {
        workspaceId: workspace.id,
        calendarId: calendars[0].id,
        title: apt.title,
        startDate: apt.startDate,
      },
    })

    if (!existing) {
      await prisma.appointment.create({
        data: {
          workspaceId: workspace.id,
          calendarId: calendars[0].id,
          contactId: apt.contactId,
          title: apt.title,
          description: apt.description,
          startDate: apt.startDate,
          endDate: apt.endDate,
          status: apt.status,
          source: apt.source,
          createdByUserId: adminUser.id,
        },
      })
      console.log(`✅ Appointment criado: ${apt.title}`)
    }
  }

  // Appointments no Suporte Técnico
  const supportAppointments = [
    {
      title: "Manutenção Preventiva",
      description: "Atualização de sistema",
      startDate: new Date(today.getTime() + 10 * 60 * 60 * 1000), // 10h hoje
      endDate: new Date(today.getTime() + 11 * 60 * 60 * 1000), // 11h hoje
      status: "SCHEDULED" as const,
      source: "MANUAL" as const,
      contactId: null,
    },
    {
      title: "Suporte Cliente VIP",
      description: "Atendimento prioritário",
      startDate: new Date(today.getTime() + 15 * 60 * 60 * 1000), // 15h hoje
      endDate: new Date(today.getTime() + 16 * 60 * 60 * 1000), // 16h hoje
      status: "SCHEDULED" as const,
      source: "AGENT_HUMAN" as const,
      contactId: contacts[2].id,
    },
  ]

  for (const apt of supportAppointments) {
    const existing = await prisma.appointment.findFirst({
      where: {
        workspaceId: workspace.id,
        calendarId: calendars[1].id,
        title: apt.title,
        startDate: apt.startDate,
      },
    })

    if (!existing) {
      await prisma.appointment.create({
        data: {
          workspaceId: workspace.id,
          calendarId: calendars[1].id,
          contactId: apt.contactId,
          title: apt.title,
          description: apt.description,
          startDate: apt.startDate,
          endDate: apt.endDate,
          status: apt.status,
          source: apt.source,
          createdByUserId: adminUser.id,
        },
      })
      console.log(`✅ Appointment criado: ${apt.title}`)
    }
  }

  // Appointments no Calendário do Dr. João (simulando IA)
  const doctorAppointments = [
    {
      title: "Consulta - Maria Santos",
      description: "Consulta de rotina agendada pela IA",
      startDate: new Date(today.getTime() + 8 * 60 * 60 * 1000 + 2 * 24 * 60 * 60 * 1000), // 8h em 2 dias
      endDate: new Date(today.getTime() + 9 * 60 * 60 * 1000 + 2 * 24 * 60 * 60 * 1000), // 9h em 2 dias
      status: "SCHEDULED" as const,
      source: "AGENT_AI" as const,
      contactId: contacts[1].id,
    },
    {
      title: "Consulta - Pedro Oliveira",
      description: "Retorno agendado pela IA",
      startDate: new Date(today.getTime() + 14 * 60 * 60 * 1000 + 3 * 24 * 60 * 60 * 1000), // 14h em 3 dias
      endDate: new Date(today.getTime() + 15 * 60 * 60 * 1000 + 3 * 24 * 60 * 60 * 1000), // 15h em 3 dias
      status: "SCHEDULED" as const,
      source: "AGENT_AI" as const,
      contactId: contacts[2].id,
    },
  ]

  for (const apt of doctorAppointments) {
    const existing = await prisma.appointment.findFirst({
      where: {
        workspaceId: workspace.id,
        calendarId: calendars[2].id,
        title: apt.title,
        startDate: apt.startDate,
      },
    })

    if (!existing) {
      await prisma.appointment.create({
        data: {
          workspaceId: workspace.id,
          calendarId: calendars[2].id,
          contactId: apt.contactId,
          title: apt.title,
          description: apt.description,
          startDate: apt.startDate,
          endDate: apt.endDate,
          status: apt.status,
          source: apt.source,
          createdByUserId: null, // IA não tem userId
        },
      })
      console.log(`✅ Appointment criado: ${apt.title}`)
    }
  }

  console.log("\n✨ Seed concluído com sucesso!")
  console.log("\n📋 Credenciais de acesso:")
  console.log("   Email: admin@chatbrain.dev")
  console.log("   Senha: admin123")
  console.log("\n📬 Dados da Inbox criados:")
  console.log("   - 3 contatos de teste")
  console.log("   - 3 conversas de exemplo (A, B, C)")
  console.log("   - Mensagens de exemplo em cada conversa")
  console.log("\n📅 Dados do Calendário criados:")
  console.log("   - 3 calendários (Comercial, Suporte, Dr. João)")
  console.log("   - 6 appointments de exemplo")

  // 10. Criar Pipeline Principal
  let pipeline = await prisma.pipeline.findFirst({
    where: {
      workspaceId: workspace.id,
      isDefault: true,
    },
  })

  if (!pipeline) {
    pipeline = await prisma.pipeline.create({
      data: {
        workspaceId: workspace.id,
        name: "Pipeline Principal",
        isDefault: true,
        isActive: true,
      },
    })
    console.log("✅ Pipeline Principal criado")
  } else {
    console.log("ℹ️  Pipeline Principal já existe")
  }

  // 11. Criar Stages do Pipeline
  const stageNames = [
    "Novo",
    "Contato feito",
    "Proposta enviada",
    "Fechamento",
    "Fechado",
  ]
  const stages = []

  for (let i = 0; i < stageNames.length; i++) {
    let stage = await prisma.stage.findFirst({
      where: {
        pipelineId: pipeline.id,
        name: stageNames[i],
      },
    })

    if (!stage) {
      stage = await prisma.stage.create({
        data: {
          pipelineId: pipeline.id,
          name: stageNames[i],
          order: i,
        },
      })
      stages.push(stage)
      console.log(`✅ Stage criado: ${stage.name}`)
    } else {
      stages.push(stage)
      console.log(`ℹ️  Stage já existe: ${stage.name}`)
    }
  }

  // 12. Criar Deals de exemplo
  const deals = [
    {
      title: "Oportunidade - João Silva",
      valueCents: 500000, // R$ 5.000,00
      currency: "BRL",
      stageName: "Novo",
      contactId: contacts[0].id,
      conversationId: null,
      status: "OPEN" as const,
    },
    {
      title: "Projeto Empresarial XYZ",
      valueCents: 1200000, // R$ 12.000,00
      currency: "BRL",
      stageName: "Novo",
      contactId: null,
      conversationId: null,
      status: "OPEN" as const,
    },
    {
      title: "Contrato - Maria Santos",
      valueCents: 800000, // R$ 8.000,00
      currency: "BRL",
      stageName: "Contato feito",
      contactId: contacts[1].id,
      conversationId: null,
      status: "OPEN" as const,
    },
    {
      title: "Venda Premium",
      valueCents: 2500000, // R$ 25.000,00
      currency: "BRL",
      stageName: "Contato feito",
      contactId: contacts[2].id,
      conversationId: null,
      status: "OPEN" as const,
    },
    {
      title: "Negociação Avançada",
      valueCents: 1500000, // R$ 15.000,00
      currency: "BRL",
      stageName: "Proposta enviada",
      contactId: contacts[0].id,
      conversationId: null,
      status: "OPEN" as const,
    },
    {
      title: "Deal Fechado - Sucesso",
      valueCents: 3000000, // R$ 30.000,00
      currency: "BRL",
      stageName: "Fechado",
      contactId: contacts[1].id,
      conversationId: null,
      status: "WON" as const,
    },
    {
      title: "Oportunidade Perdida",
      valueCents: 2000000, // R$ 20.000,00
      currency: "BRL",
      stageName: "Fechado",
      contactId: contacts[2].id,
      conversationId: null,
      status: "LOST" as const,
    },
  ]

  for (const dealData of deals) {
    const stage = stages.find((s) => s.name === dealData.stageName)
    if (!stage) continue

    const existing = await prisma.deal.findFirst({
      where: {
        workspaceId: workspace.id,
        pipelineId: pipeline.id,
        title: dealData.title,
      },
    })

    if (!existing) {
      await prisma.deal.create({
        data: {
          workspaceId: workspace.id,
          pipelineId: pipeline.id,
          stageId: stage.id,
          contactId: dealData.contactId,
          conversationId: dealData.conversationId,
          title: dealData.title,
          valueCents: dealData.valueCents,
          currency: dealData.currency,
          status: dealData.status,
          ownerUserId: adminUser.id,
        },
      })
      console.log(`✅ Deal criado: ${dealData.title}`)
    }
  }

  console.log("\n💼 Dados do CRM criados:")
  console.log("   - 1 Pipeline Principal")
  console.log("   - 5 Stages")
  console.log("   - 7 Deals de exemplo")

  // Criar BusinessHours padrão para o Workspace Demo
  let businessHours = await prisma.businessHours.findUnique({
    where: { workspaceId: workspace.id },
  })

  if (!businessHours) {
    businessHours = await prisma.businessHours.create({
      data: {
        workspaceId: workspace.id,
        timezone: "America/Sao_Paulo",
        // Segunda a sexta: 09:00 - 18:00
        mondayOpen: "09:00",
        mondayClose: "18:00",
        tuesdayOpen: "09:00",
        tuesdayClose: "18:00",
        wednesdayOpen: "09:00",
        wednesdayClose: "18:00",
        thursdayOpen: "09:00",
        thursdayClose: "18:00",
        fridayOpen: "09:00",
        fridayClose: "18:00",
        // Sábado: 09:00 - 12:00
        saturdayOpen: "09:00",
        saturdayClose: "12:00",
        // Domingo: fechado (null)
        enabled: true,
        allowAiOutsideHours: true,
      },
    })
    console.log("✅ BusinessHours criado para o workspace")
  } else {
    console.log("ℹ️  BusinessHours já existe para o workspace")
  }

  // Criar alguns feriados de exemplo
  const currentYear = new Date().getFullYear()
  const holidays = [
    { name: "Ano Novo", date: new Date(currentYear + 1, 0, 1) },
    { name: "Carnaval", date: new Date(currentYear, 1, 13) }, // Exemplo
    { name: "Dia do Trabalhador", date: new Date(currentYear, 4, 1) },
    { name: "Independência do Brasil", date: new Date(currentYear, 8, 7) },
    { name: "Natal", date: new Date(currentYear, 11, 25) },
  ]

  for (const holiday of holidays) {
    const existingHoliday = await prisma.holiday.findFirst({
      where: {
        workspaceId: workspace.id,
        name: holiday.name,
        date: holiday.date,
      },
    })

    if (!existingHoliday) {
      await prisma.holiday.create({
        data: {
          workspaceId: workspace.id,
          name: holiday.name,
          date: holiday.date,
          isFullDay: true,
        },
      })
      console.log(`✅ Feriado criado: ${holiday.name}`)
    }
  }

  console.log("\n🕐 Dados de horário comercial criados:")
  console.log("   - BusinessHours padrão (Seg-Sex 09:00-18:00, Sáb 09:00-12:00)")
  console.log("   - 5 Feriados de exemplo")

  // Criar departamentos de exemplo
  const departmentsData = [
    {
      name: "Comercial",
      slug: "comercial",
      color: "#4F46E5", // Indigo
    },
    {
      name: "Suporte Técnico",
      slug: "suporte-tecnico",
      color: "#10B981", // Green
    },
    {
      name: "Sucesso do Cliente",
      slug: "sucesso-do-cliente",
      color: "#F59E0B", // Amber
    },
  ]

  const departments = []
  for (const deptData of departmentsData) {
    let department = await prisma.department.findFirst({
      where: {
        workspaceId: workspace.id,
        slug: deptData.slug,
      },
    })

    if (!department) {
      department = await prisma.department.create({
        data: {
          workspaceId: workspace.id,
          name: deptData.name,
          slug: deptData.slug,
          color: deptData.color,
          isActive: true,
        },
      })
      departments.push(department)
      console.log(`✅ Departamento criado: ${deptData.name}`)
    } else {
      departments.push(department)
      console.log(`ℹ️  Departamento já existe: ${deptData.name}`)
    }
  }

  // Vincular Admin ChatBrain ao departamento Comercial
  if (departments.length > 0 && adminUser) {
    await prisma.user.update({
      where: { id: adminUser.id },
      data: {
        departmentId: departments[0].id, // Comercial
      },
    })
    console.log("✅ Admin ChatBrain vinculado ao departamento Comercial")
  }

  console.log("\n🏢 Dados de departamentos criados:")
  console.log("   - 3 Departamentos (Comercial, Suporte Técnico, Sucesso do Cliente)")
  console.log("   - Admin vinculado ao departamento Comercial")
}

main()
  .catch((e) => {
    console.error("❌ Erro ao executar seed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
