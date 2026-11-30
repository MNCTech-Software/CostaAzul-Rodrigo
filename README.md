# Costa Azul - Villa Carneiros | Motor de Reservas Diretas & Channel Manager iCal

Aplicação web Full-Stack em **Next.js (App Router)** para apresentação, reserva direta com pagamento online (Pix e Cartão) e sincronização bidirecional de calendários (iCal 3 vias: **Site ↔ Airbnb ↔ Booking.com**) do apartamento tipo Studio **Costa Azul - Villa Carneiros**, em Tamandaré/PE (CEP 55578-000).

---

## Arquitetura & Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons e `react-day-picker`.
- **Banco de Dados & ORM:** PostgreSQL (Neon / Supabase) com **Prisma ORM** (`prisma/schema.prisma`).
- **Channel Manager iCal:**
  - Importação (`node-ical`): `POST / GET /api/ical/sync` (rodando automaticamente a cada 15 minutos via **Vercel Cron** em `vercel.json` + botão manual em `/admin`).
  - Exportação (`ical-generator`, RFC 5545): `GET /api/ical/export` e `GET /api/ical/export.ics`.
- **Pagamentos (Adapter Pattern):** `src/lib/payments/` com suporte nativo a **Mercado Pago** (Pix QR Code transparente + Checkout Pro Cartão + verificação HMAC de Webhook), **Stripe** e modo **Sandbox (`mock`)** para testes imediatos.
- **Trava de Concorrência (Anti-Overbooking):** Transação `Serializable` no PostgreSQL em `POST /api/checkout` que cria a reserva em `PENDING_PAYMENT` com bloqueio exclusivo por **30 minutos** (`expiresAt`) até confirmação do Webhook.

---

## Estrutura de Pastas

```text
├── prisma/
│   └── schema.prisma                      # Models Reservation & SyncLog + Enums
├── src/
│   ├── config/
│   │   └── property.ts                    # 100% dos dados editáveis (fotos, tarifas, regras, links, iCal)
│   ├── lib/
│   │   ├── prisma.ts                      # Singleton Prisma Client
│   │   ├── pricing.ts                     # Cálculo diárias (semana vs fim de semana), limpeza e desconto
│   │   ├── validators.ts                  # Schemas Zod + validação matemática de CPF
│   │   ├── admin-auth.ts                  # Sessão HMAC HTTP-only para /admin
│   │   ├── ical/
│   │   │   ├── availability.ts            # Consulta de datas bloqueadas e expiração de travas
│   │   │   ├── export.ts                  # Gerador RFC 5545 (.ics)
│   │   │   └── sync.ts                    # Parser idempotente Airbnb/Booking + remoção de cancelamentos
│   │   └── payments/
│   │       ├── types.ts                   # Interface PaymentGatewayAdapter
│   │       ├── mercadopago.ts             # Adapter Mercado Pago (Pix + Checkout Pro + HMAC Webhook)
│   │       ├── stripe.ts                  # Adapter Stripe (Checkout Sessions + Webhook)
│   │       ├── mock.ts                    # Adapter Sandbox para testes sem chave real
│   │       └── index.ts                   # Factory do gateway ativo
│   ├── app/
│   │   ├── page.tsx                       # Landing Page Resort + Motor de Reservas
│   │   ├── admin/page.tsx                 # Painel Administrativo protegido por ADMIN_PASSWORD
│   │   ├── reserva/[code]/page.tsx        # Página de acompanhamento/comprovante da reserva
│   │   └── api/
│   │       ├── availability/route.ts      # GET datas bloqueadas em tempo real
│   │       ├── checkout/route.ts          # POST trava de 30 min + geração de Pix/Cartão
│   │       ├── webhooks/payment/route.ts  # POST confirmação de pagamento + revalidação iCal
│   │       ├── ical/export/route.ts       # GET feed .ics (também acessível em /api/ical/export.ics)
│   │       ├── ical/sync/route.ts         # GET (Vercel Cron) / POST (Admin) sincronização iCal
│   │       ├── reservations/[code]/route.ts
│   │       └── admin/...                  # Auth, listagem e bloqueios manuais
│   └── components/
│       ├── Header.tsx
│       ├── HeroGallery.tsx                # Grid estilo Airbnb + Lightbox fullscreen
│       ├── AmenitiesAndRules.tsx          # Comodidades categorizadas & Regras dinâmicas
│       ├── LocationSection.tsx            # Google Maps embutido + botão Como Chegar
│       ├── AlternativeChannels.tsx        # Card 10% OFF Direto + Airbnb, Booking e WhatsApp
│       ├── BookingWidget.tsx              # Sticky Desktop / Mobile Drawer + react-day-picker
│       ├── AdminDashboard.tsx             # Painel /admin completo
│       └── Footer.tsx
├── vercel.json                            # Cron Job a cada 15 min (/api/ical/sync)
└── .env.example                           # Documentação de todas as variáveis
```

---

## Como Atualizar Fotos, Tarifas, Regras e Links

Abra apenas o arquivo **`src/config/property.ts`**:
1. **`photos`**: substitua as URLs do Unsplash pelas fotos reais do Studio (mantenha `isCover: true` na foto de capa).
2. **`pricing`**: ajuste `baseNightlyRate`, `cleaningFee`, `weekendMultiplier`, `directBookingDiscountPercent` e `minNights`.
3. **`houseRules`**: atualize os horários e regras do condomínio e mude `isDefaultPlaceholder` para `false`.
4. **`externalLinks`**: insira seu número de WhatsApp real (`55819...`) e os links oficiais do Airbnb e Booking.com.

---

## Como Rodar Localmente

```bash
# 1. Instalar dependências (gera automaticamente o Prisma Client)
npm install

# 2. Copiar variáveis de ambiente e preencher DATABASE_URL e ADMIN_PASSWORD
cp .env.example .env.local

# 3. Criar as tabelas no PostgreSQL
npx prisma db push

# 4. Iniciar servidor de desenvolvimento
npm run dev
```

Acesse:
- Site público: `http://localhost:3000`
- Painel admin: `http://localhost:3000/admin`
- Feed iCal de exportação: `http://localhost:3000/api/ical/export.ics`

---

## Deploy Gratuito na Vercel + Neon (Passo a Passo)

### 1. Criar Banco PostgreSQL Gratuito na Neon
1. Acesse [neon.tech](https://neon.tech) e crie uma conta gratuita.
2. Crie um projeto (ex: `villa-carneiros`) na região mais próxima (ex: `us-east-1` ou `sa-east-1`).
3. No painel **Connection Details**, copie duas strings:
   - **Pooled connection** → será sua `DATABASE_URL`
   - **Direct connection** (desmarque *Connection pooling*) → será sua `DIRECT_URL`

### 2. Publicar na Vercel (Hobby / Free Tier)
1. Suba este repositório para o GitHub.
2. Acesse [vercel.com](https://vercel.com), clique em **Add New > Project** e importe o repositório.
3. Em **Environment Variables**, adicione todas as variáveis do `.env.example`:
   - `NEXT_PUBLIC_APP_URL` = `https://seu-projeto.vercel.app`
   - `DATABASE_URL` e `DIRECT_URL` (da Neon)
   - `PAYMENT_PROVIDER` = `mercadopago` (ou `mock` para testar antes de ativar o Mercado Pago)
   - `MERCADOPAGO_ACCESS_TOKEN` e `MERCADOPAGO_WEBHOOK_SECRET`
   - `AIRBNB_ICAL_URL` e `BOOKING_ICAL_URL`
   - `ADMIN_PASSWORD` e `CRON_SECRET`
4. Em **Build & Development Settings**, você pode opcionalmente ajustar o Build Command para sincronizar o schema no deploy:
   ```bash
   npx prisma generate && npx prisma db push && next build
   ```
5. Clique em **Deploy**. O arquivo `vercel.json` ativará automaticamente o Cron Job `/api/ical/sync` a cada 15 minutos (no plano gratuito Hobby da Vercel, caso deseje intervalos menores que 1x/dia, você também pode disparar `GET https://seu-site.com/api/ical/sync` gratuitamente via [cron-job.org](https://cron-job.org) com header `Authorization: Bearer SEU_CRON_SECRET`).

### 3. Configurar Webhook no Mercado Pago
1. Acesse [Mercado Pago Developers](https://www.mercadopago.com.br/developers/panel/app) > sua aplicação > **Webhooks**.
2. Em **URL de produção**, informe:
   ```text
   https://seu-dominio.com/api/webhooks/payment?provider=mercadopago
   ```
3. Marque o evento **`Pagamentos` (`payment`)**.
4. Copie a **Assinatura Secreta** gerada e salve em `MERCADOPAGO_WEBHOOK_SECRET` na Vercel.

### 4. Ativar Sincronização 3 Vias (Site ↔ Airbnb ↔ Booking)
1. **Exportar deste site para Airbnb e Booking:**
   - Copie a URL exibida no painel `/admin`:
     `https://seu-dominio.com/api/ical/export.ics`
     *(ou com `?token=SEU_ICAL_EXPORT_SECRET` se você definiu um token).*
   - No **Airbnb**: *Anúncio > Disponibilidade > Sincronização de calendário > Importar calendário* → cole a URL acima.
   - Na **Booking.com**: *Extranet > Tarifas e disponibilidade > Sincronizar calendários > Adicionar conexão* → cole a URL acima.
2. **Importar do Airbnb e Booking para este site:**
   - Copie o link `.ics` de **Exportar calendário** no Airbnb e salve em `AIRBNB_ICAL_URL`.
   - Copie o link `.ics` de **Exportar calendário** na Booking.com e salve em `BOOKING_ICAL_URL`.
   - Acesse `/admin` e clique em **"Sincronizar Calendários Agora"** para validar a primeira importação!
