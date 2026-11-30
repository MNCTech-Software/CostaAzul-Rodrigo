// ============================================================================
// CONFIGURAÇÃO CENTRAL DO EMPREENDIMENTO — COSTA AZUL - VILLA CARNEIROS
// ============================================================================
// Este arquivo centraliza 100% do conteúdo editável do site: fotos, tarifas,
// regras da casa, comodidades, links de contato e URLs de sincronização iCal.
//
// COMO ATUALIZAR NO FUTURO:
// 1. Substitua as fotos placeholder em `photos` pelas fotos reais do Studio
//    (você pode salvar em `/public/images/...` ou hospedar no Cloudinary/Vercel Blob).
// 2. Ajuste tarifas, taxa de limpeza e mínimo de noites em `pricing`.
// 3. Atualize horários e regras específicas do condomínio em `houseRules`
//    e mude `isDefaultPlaceholder` para `false`.
// 4. Insira seu número de WhatsApp real e links oficiais em `externalLinks`.
// 5. Configure as URLs `.ics` do Airbnb e Booking (preferencialmente via
//    variáveis de ambiente no `.env`, ou diretamente em `icalFeeds`).
// ============================================================================

export type PhotoCategory =
  | "Studio"
  | "Cozinha"
  | "Varanda"
  | "Banheiro"
  | "Condomínio"
  | "Praia";

export interface PropertyPhoto {
  url: string;
  alt: string;
  category: PhotoCategory;
  isCover: boolean;
  caption?: string;
}

export interface PropertyPricing {
  /** Valor base da diária (segunda a quinta) em R$ */
  baseNightlyRate: number;
  /** Taxa única de limpeza e enxoval por estadia em R$ */
  cleaningFee: number;
  /** Multiplicador para noites de fim de semana (sexta e sábado), ex: 1.2 = +20% */
  weekendMultiplier: number;
  /** Desconto percentual exclusivo para reservas diretas no site (ex: 10 = 10% OFF) */
  directBookingDiscountPercent: number;
  /** Quantidade mínima de noites por reserva */
  minNights: number;
  /** Tempo (em minutos) que a data fica travada aguardando pagamento */
  holdExpirationMinutes: number;
  /** Moeda padrão */
  currency: "BRL";
}

export interface PropertyHouseRules {
  checkIn: string;
  checkOut: string;
  maxGuests: number;
  petsAllowed: boolean;
  smokingAllowed: boolean;
  customRules: string[];
  /**
   * Mantém um aviso discreto na interface enquanto as regras ainda estiverem
   * com os textos padrão do condomínio. Altere para `false` após revisar.
   */
  isDefaultPlaceholder: boolean;
}

export type AmenityIconName =
  | "Wifi"
  | "Wind"
  | "Tv"
  | "UtensilsCrossed"
  | "Coffee"
  | "KeyRound"
  | "Waves"
  | "Palmtree"
  | "ShieldCheck"
  | "Car"
  | "Sparkles"
  | "Sun"
  | "Bath"
  | "BedDouble"
  | "Refrigerator"
  | "Umbrella";

export interface AmenityItem {
  label: string;
  description?: string;
  icon: AmenityIconName;
  highlight?: boolean;
}

export interface AmenityCategory {
  id: string;
  title: string;
  subtitle: string;
  items: AmenityItem[];
}

export interface ExternalLinks {
  /** Número no formato internacional sem espaços/símbolos: 55 + DDD + número */
  whatsappNumber: string;
  /** Mensagem pré-preenchida ao clicar no botão de WhatsApp */
  whatsappDefaultMessage: string;
  instagramUrl: string;
  airbnbListingUrl: string;
  bookingListingUrl: string;
  /** URL de incorporação do Google Maps (iframe) */
  googleMapsEmbedUrl: string;
  /** Link direto "Como Chegar" no Google Maps */
  googleMapsDirectionsUrl: string;
}

export interface IcalFeedsConfig {
  /**
   * URL `.ics` de exportação fornecida pelo Airbnb
   * (Airbnb > Anúncio > Preços e disponibilidade > Sincronização de calendário > Exportar)
   * Dica: em produção, prefira definir `AIRBNB_ICAL_URL` no `.env`.
   */
  airbnbImportUrl: string;
  /**
   * URL `.ics` de exportação fornecida pela Booking.com
   * (Extranet > Tarifas e disponibilidade > Sincronizar calendários)
   * Dica: em produção, prefira definir `BOOKING_ICAL_URL` no `.env`.
   */
  bookingImportUrl: string;
  /**
   * Token secreto opcional para proteger o endpoint `/api/ical/export.ics?token=...`
   * Dica: em produção, defina `ICAL_EXPORT_SECRET` no `.env`.
   */
  exportSecretToken: string;
}

export interface PropertyConfig {
  identity: {
    name: string;
    shortName: string;
    type: string;
    complexName: string;
    city: string;
    state: string;
    zipCode: string;
    neighborhood: string;
    tagline: string;
    description: string;
    secondaryDescription: string;
    specs: {
      bedroomsLabel: string;
      bedsLabel: string;
      bathroomsLabel: string;
      areaSqm: number;
    };
    socialProof: {
      googleRating: number;
      googleReviewCount: number;
      googleRatingLabel: string;
      highlights: string[];
    };
  };
  photos: PropertyPhoto[];
  pricing: PropertyPricing;
  houseRules: PropertyHouseRules;
  amenities: AmenityCategory[];
  externalLinks: ExternalLinks;
  icalFeeds: IcalFeedsConfig;
  locationHighlights: {
    title: string;
    distance: string;
    description: string;
  }[];
}

export const PROPERTY_CONFIG: PropertyConfig = {
  // --------------------------------------------------------------------------
  // 1. IDENTIDADE DO EMPREENDIMENTO (PRÉ-CONFIGURADO)
  // --------------------------------------------------------------------------
  identity: {
    name: "Costa Azul - Villa Carneiros",
    shortName: "Villa Carneiros",
    type: "Apartamento tipo Studio • Aluguel por Temporada",
    complexName: "Complexo Residencial Costa Azul - Villa Carneiros",
    city: "Tamandaré",
    state: "PE",
    zipCode: "55578-000",
    neighborhood: "Praia dos Carneiros / Tamandaré",
    tagline: "Seu refúgio contemporâneo a poucos passos das águas mornas de Carneiros.",
    description:
      "Localizado no exclusivo complexo residencial Costa Azul - Villa Carneiros, em Tamandaré/PE, nosso Studio une o conforto de um resort pé-na-areia à privacidade e praticidade de um apartamento completo para temporada.",
    secondaryDescription:
      "Ideal para casais, pequenas famílias ou estadias em home office à beira-mar. Ambiente climatizado, cozinha equipada, enxoval de padrão hoteleiro e acesso à estrutura de lazer do condomínio próximo a uma das praias mais paradisíacas do Brasil.",
    specs: {
      bedroomsLabel: "Studio Integrado",
      bedsLabel: "1 Cama Queen + Sofá-cama",
      bathroomsLabel: "1 Banheiro Completo",
      areaSqm: 34,
    },
    socialProof: {
      googleRating: 5.0,
      googleReviewCount: 3,
      googleRatingLabel: "5,0 ★ no Google • Villa Carneiros - Tamandaré/PE",
      highlights: [
        "Nota máxima 5,0 nas avaliações iniciais no Google",
        "Reserva direta sem taxas de intermediação",
        "Calendário sincronizado em tempo real com Airbnb e Booking",
      ],
    },
  },

  // --------------------------------------------------------------------------
  // 2. GALERIA DE FOTOS (SUBSTITUA PELAS FOTOS REAIS QUANDO ESTIVEREM PRONTAS)
  // --------------------------------------------------------------------------
  // Dica: mantenha exatamente 1 foto com `isCover: true` (ela será o destaque
  // principal no Hero estilo Airbnb). As próximas 4 compõem o grid inicial.
  photos: [
    {
      url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=85",
      alt: "Studio Costa Azul - Villa Carneiros com vista litorânea e iluminação natural",
      category: "Studio",
      isCover: true,
      caption: "Studio Costa Azul • Design praiano contemporâneo (foto ilustrativa temporária)",
    },
    {
      url: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
      alt: "Piscina e área de lazer estilo resort no condomínio Villa Carneiros",
      category: "Condomínio",
      isCover: false,
      caption: "Área de Lazer & Piscinas • Estrutura estilo resort no Villa Carneiros",
    },
    {
      url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
      alt: "Praia de águas claras e coqueirais em Tamandaré / Praia dos Carneiros",
      category: "Praia",
      isCover: false,
      caption: "Litoral de Tamandaré & Praia dos Carneiros • Águas mornas o ano inteiro",
    },
    {
      url: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
      alt: "Ambiente interno aconchegante com cama confortável e climatização",
      category: "Studio",
      isCover: false,
      caption: "Ambiente Integrado • Conforto térmico, enxoval macio e luz natural",
    },
    {
      url: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1200&q=80",
      alt: "Cozinha compacta planejada e equipada para temporada",
      category: "Cozinha",
      isCover: false,
      caption: "Cozinha Equipada • Cooktop, frigobar/geladeira, cafeteira e utensílios",
    },
    {
      url: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80",
      alt: "Banheiro moderno com acabamento clean e ducha confortável",
      category: "Banheiro",
      isCover: false,
      caption: "Banheiro Privativo • Acabamento clean, ducha quente e toalhas de banho",
    },
  ],

  // --------------------------------------------------------------------------
  // 3. TARIFAS E REGRAS DE PREÇO (ATUALIZE COM SEUS VALORES FINAIS)
  // --------------------------------------------------------------------------
  pricing: {
    baseNightlyRate: 340, // R$ 340/noite (segunda a quinta) — ajuste conforme temporada
    cleaningFee: 120, // R$ 120 taxa única de limpeza e lavanderia
    weekendMultiplier: 1.18, // +18% em noites de sexta e sábado
    directBookingDiscountPercent: 10, // 10% OFF reservando direto no site
    minNights: 2, // Estadia mínima de 2 noites
    holdExpirationMinutes: 30, // Trava de concorrência de 30 minutos no checkout
    currency: "BRL",
  },

  // --------------------------------------------------------------------------
  // 4. REGRAS DA CASA E DO CONDOMÍNIO
  // --------------------------------------------------------------------------
  houseRules: {
    checkIn: "A partir das 15:00",
    checkOut: "Até às 11:00",
    maxGuests: 4,
    petsAllowed: false,
    smokingAllowed: false,
    isDefaultPlaceholder: true, // Altere para `false` após inserir o regimento final do condomínio
    customRules: [
      "Obrigatório informar nome completo e CPF de todos os hóspedes para liberação na portaria do Costa Azul - Villa Carneiros.",
      "Horário de silêncio nas áreas comuns e apartamentos: das 22:00 às 08:00.",
      "Não são permitidas festas, eventos ou entrada de visitantes não cadastrados na reserva.",
      "Ao sair do Studio, desligue o ar-condicionado e mantenha portas e janelas fechadas.",
      "Respeite as normas de uso das piscinas (não utilizar recipientes de vidro na área molhada).",
    ],
  },

  // --------------------------------------------------------------------------
  // 5. COMODIDADES CATEGORIZADAS
  // --------------------------------------------------------------------------
  amenities: [
    {
      id: "studio",
      title: "Conforto do Studio",
      subtitle: "Climatização, descanso e conectividade",
      items: [
        {
          label: "Wi-Fi de Alta Velocidade",
          description: "Ideal para streaming e trabalho remoto",
          icon: "Wifi",
          highlight: true,
        },
        {
          label: "Ar-Condicionado Split",
          description: "Ambiente silencioso e climatizado",
          icon: "Wind",
          highlight: true,
        },
        {
          label: "Cama Queen & Enxoval",
          description: "Roupa de cama e banho inclusas",
          icon: "BedDouble",
          highlight: true,
        },
        {
          label: "Smart TV",
          description: "Acesso aos seus apps de streaming",
          icon: "Tv",
        },
        {
          label: "Check-in Facilitado",
          description: "Liberação ágil na portaria com pré-cadastro",
          icon: "KeyRound",
        },
        {
          label: "Banheiro Privativo",
          description: "Ducha quente e amenidades iniciais",
          icon: "Bath",
        },
      ],
    },
    {
      id: "kitchen",
      title: "Cozinha Equipada",
      subtitle: "Praticidade para cafés da manhã e refeições rápidas",
      items: [
        {
          label: "Cozinha Compacta Completa",
          description: "Cooktop, micro-ondas e utensílios essenciais",
          icon: "UtensilsCrossed",
          highlight: true,
        },
        {
          label: "Geladeira / Frigobar",
          description: "Espaço para bebidas e mantimentos",
          icon: "Refrigerator",
        },
        {
          label: "Cantinho do Café",
          description: "Cafeteira, taças e louças selecionadas",
          icon: "Coffee",
        },
      ],
    },
    {
      id: "condo",
      title: "Estrutura Villa Carneiros",
      subtitle: "Lazer, segurança e conveniência de resort",
      items: [
        {
          label: "Complexo com Piscinas",
          description: "Áreas de descanso e solário integrados",
          icon: "Waves",
          highlight: true,
        },
        {
          label: "Portaria & Segurança 24h",
          description: "Controle de acesso no condomínio fechado",
          icon: "ShieldCheck",
          highlight: true,
        },
        {
          label: "Estacionamento no Local",
          description: "Comodidade para quem chega de carro",
          icon: "Car",
        },
        {
          label: "Clima Tropical & Paisagismo",
          description: "Cercado por coqueirais e brisa do mar",
          icon: "Palmtree",
        },
        {
          label: "Próximo à Praia dos Carneiros",
          description: "Acesso prático às piscinas naturais e beach clubs",
          icon: "Umbrella",
        },
        {
          label: "Ambiente Higienizado",
          description: "Limpeza profissional a cada check-out",
          icon: "Sparkles",
        },
      ],
    },
  ],

  // --------------------------------------------------------------------------
  // 6. LINKS EXTERNOS, REDES E GOOGLE MAPS
  // --------------------------------------------------------------------------
  externalLinks: {
    // Substitua pelo WhatsApp real do anfitrião (formato: 55819XXXXXXXX)
    whatsappNumber: "5581999999999",
    whatsappDefaultMessage:
      "Olá! Vim pelo site oficial do Costa Azul - Villa Carneiros (Tamandaré/PE) e gostaria de tirar uma dúvida sobre hospedagem.",
    instagramUrl: "https://instagram.com",
    // Substitua pelas URLs oficiais dos seus anúncios no Airbnb e Booking.com
    airbnbListingUrl: "https://www.airbnb.com.br",
    bookingListingUrl: "https://www.booking.com",
    // Mapa embutido apontando para Costa Azul - Villa Carneiros, Tamandaré - PE, 55578-000
    googleMapsEmbedUrl:
      "https://maps.google.com/maps?q=Costa+Azul+Villa+Carneiros+Tamandare+PE+55578-000&t=&z=15&ie=UTF8&iwloc=&output=embed",
    googleMapsDirectionsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=Costa+Azul+Villa+Carneiros+Tamandare+PE+55578-000",
  },

  // --------------------------------------------------------------------------
  // 7. SINCRONIZAÇÃO DE CALENDÁRIOS (CHANNEL MANAGER VIA iCAL)
  // --------------------------------------------------------------------------
  // Recomendação: Em produção (Vercel), configure AIRBNB_ICAL_URL, BOOKING_ICAL_URL
  // e ICAL_EXPORT_SECRET nas variáveis de ambiente. Os valores abaixo servem como
  // fallback caso as variáveis de ambiente não estejam preenchidas.
  icalFeeds: {
    airbnbImportUrl: "",
    bookingImportUrl: "",
    exportSecretToken: "",
  },

  // --------------------------------------------------------------------------
  // 8. DESTAQUES DE PROXIMIDADE (TAMANDARÉ / PRAIA DOS CARNEIROS)
  // --------------------------------------------------------------------------
  locationHighlights: [
    {
      title: "Praia dos Carneiros",
      distance: "Região imediata",
      description: "Águas calmas, mornas e piscinas naturais formadas na maré baixa.",
    },
    {
      title: "Capela de São Benedito",
      distance: "Cartão-postal local",
      description: "A icônica igrejinha histórica à beira-mar, famosa em todo o Brasil.",
    },
    {
      title: "Centro de Tamandaré",
      distance: "Poucos minutos",
      description: "Mercados, farmácias, restaurantes regionais e serviços essenciais.",
    },
    {
      title: "Aeroporto do Recife (REC)",
      distance: "~90 km (1h30)",
      description: "Acesso pavimentado pela PE-060 / Rota dos Coqueiros.",
    },
  ],
};

/**
 * Helper para montar link de WhatsApp com mensagem customizada.
 */
export function buildWhatsAppUrl(customMessage?: string): string {
  const phone = PROPERTY_CONFIG.externalLinks.whatsappNumber.replace(/\D/g, "");
  const message =
    customMessage || PROPERTY_CONFIG.externalLinks.whatsappDefaultMessage;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
