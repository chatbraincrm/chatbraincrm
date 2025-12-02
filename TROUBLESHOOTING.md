# Troubleshooting - ChatBrain

## Problema: "missing required error components"

### Sintomas
- Mensagem "missing required error components, refreshing..." ao acessar a aplicação
- Erro ENOENT com `fallback-build-manifest.json`
- Servidor não inicia corretamente

### Solução Aplicada

Foram criados os componentes de erro necessários para o Next.js App Router:

1. **`src/app/error.tsx`** - Componente de erro global
2. **`src/app/global-error.tsx`** - Componente de erro crítico
3. **`src/app/not-found.tsx`** - Componente para páginas não encontradas
4. **`src/app/app/error.tsx`** - Componente de erro para área autenticada
5. **`src/app/admin/error.tsx`** - Componente de erro para painel admin

### Passos para Resolver

1. **Limpar cache do Next.js:**
   ```bash
   rm -rf .next
   ```

2. **Garantir que dependências estão instaladas:**
   ```bash
   npm install
   ```

3. **Gerar Prisma Client:**
   ```bash
   npx prisma generate
   ```

4. **Iniciar servidor:**
   ```bash
   npm run dev
   ```

### Verificações

- ✅ Todos os componentes de erro estão criados
- ✅ Layout root (`src/app/layout.tsx`) está correto
- ✅ Páginas têm `export default` correto
- ✅ Componentes client têm `"use client"` quando necessário
- ✅ Imports estão corretos

## Testando a Aplicação

1. Acesse: `http://localhost:3000/login` ou `http://localhost:3001/login`
2. Login: `admin@chatbrain.dev` / `admin123`
3. Teste as rotas:
   - `/app/dashboard` - Deve carregar normalmente
   - `/app/inbox` - Deve carregar com as 3 colunas
   - `/admin/workspaces` - Deve carregar (se for admin)

## Se o Problema Persistir

1. Verifique os logs do terminal para erros específicos
2. Verifique o console do navegador (F12) para erros no frontend
3. Certifique-se de que o banco de dados está acessível
4. Verifique se as variáveis de ambiente estão configuradas corretamente

