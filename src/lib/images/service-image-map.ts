// Mapeamento explícito slug → { cover?, gallery[] } com caminhos que EXISTEM em public/images/servicos/**
// Apenas imagens reais (não placeholders/SVG genéricos). Itens ambíguos não foram incluídos.
// Fonte: inventário Fase 1 + inspeção de arquivos existentes.
// objectPosition: define o ponto focal da imagem (ex: 'center 35%' para rostos no terço superior)

export interface ServiceImageMapEntry {
  cover?: string;
  coverObjectPosition?: string;
  banner?: string;
  bannerObjectPosition?: string;
  /** CMS hero URLs known to be unavailable in the local public asset tree. */
  invalidHeroPaths?: string[];
  gallery: string[];
  galleryObjectPositions?: Record<string, string>;
}

export const SERVICE_IMAGE_MAP: Record<string, ServiceImageMapEntry> = {
  limpeza: {
    cover: '/images/servicos/limpeza/limpeza.jpg',
    coverObjectPosition: 'center 40%',
    banner: '/images/servicos/limpeza/JS_Limpeza_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: [
      '/images/servicos/limpeza/limpeza.jpg',
      '/images/servicos/limpeza-pesada/limpeza-pesada.webp',
      '/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp',
      '/images/servicos/limpeza-de-vidros/limpeza-de-vidros.webp',
      '/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.webp',
      '/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp',
      '/images/servicos/limpeza-pos-obra/limpeza-pos-obra.webp',
      '/images/servicos/limpeza-de-manutencao.webp',
    ],
    galleryObjectPositions: {
      '/images/servicos/limpeza/limpeza.jpg': 'center 40%',
      '/images/servicos/limpeza-pesada/limpeza-pesada.webp': 'center center',
      '/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp':
        'center top',
      '/images/servicos/limpeza-de-vidros/limpeza-de-vidros.webp':
        'center center',
      '/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.webp':
        'center center',
      '/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp':
        'center center',
      '/images/servicos/limpeza-pos-obra/limpeza-pos-obra.webp':
        'center center',
      '/images/servicos/limpeza-de-manutencao.webp': 'center center',
    },
  },
  'limpeza-profissional': {
    cover: '/images/servicos/limpeza/limpeza.jpg',
    coverObjectPosition: 'center 40%',
    banner: '/images/servicos/limpeza/JS_Limpeza_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: [
      '/images/servicos/limpeza/limpeza.jpg',
      '/images/servicos/limpeza-pesada/limpeza-pesada.webp',
      '/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp',
      '/images/servicos/limpeza-de-vidros/limpeza-de-vidros.webp',
      '/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.webp',
      '/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp',
      '/images/servicos/limpeza-pos-obra/limpeza-pos-obra.webp',
      '/images/servicos/limpeza-de-manutencao.webp',
    ],
    galleryObjectPositions: {
      '/images/servicos/limpeza/limpeza.jpg': 'center 40%',
      '/images/servicos/limpeza-pesada/limpeza-pesada.webp': 'center center',
      '/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp':
        'center top',
      '/images/servicos/limpeza-de-vidros/limpeza-de-vidros.webp':
        'center center',
      '/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.webp':
        'center center',
      '/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp':
        'center center',
      '/images/servicos/limpeza-pos-obra/limpeza-pos-obra.webp':
        'center center',
      '/images/servicos/limpeza-de-manutencao.webp': 'center center',
    },
  },
  jardinagem: {
    cover: '/images/servicos/jardinagem/jardinagem-real.webp',
    coverObjectPosition: 'center 35%',
    banner: '/images/servicos/jardinagem/JS_Jardinagem_BANNER.webp',
    bannerObjectPosition: 'center 30%',
    gallery: ['/images/servicos/jardinagem/jardinagem-real.webp'],
    galleryObjectPositions: {
      '/images/servicos/jardinagem/jardinagem-real.webp': 'center 35%',
    },
  },
  facilities: {
    cover: '/images/servicos/facilities/facilities-real.webp',
    coverObjectPosition: 'center 35%',
    banner: '/images/servicos/servicos-gerais/JS_Servicos_Gerais_BANNER.webp',
    bannerObjectPosition: 'center 30%',
    gallery: ['/images/servicos/facilities/facilities-real.webp'],
    galleryObjectPositions: {
      '/images/servicos/facilities/facilities-real.webp': 'center 35%',
    },
  },
  'mao-de-obra-temporaria': {
    cover: '/images/servicos/mao-de-obra-temporaria/mao-de-obra-temporaria.jpg',
    coverObjectPosition: 'center 40%',
    banner:
      '/images/servicos/auxiliar-producao/JS_Auxiliar_Producao_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: [
      '/images/servicos/mao-de-obra-temporaria/mao-de-obra-temporaria.jpg',
    ],
    galleryObjectPositions: {
      '/images/servicos/mao-de-obra-temporaria/mao-de-obra-temporaria.jpg':
        'center 40%',
    },
  },
  'mao-de-obra-efetiva': {
    cover: '/images/servicos/mao-de-obra-efetiva/mao-de-obra-efetiva.jpg',
    coverObjectPosition: 'center 40%',
    banner: '/images/servicos/ajudante-geral/JS_Ajudante_Geral_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: ['/images/servicos/mao-de-obra-efetiva/mao-de-obra-efetiva.jpg'],
    galleryObjectPositions: {
      '/images/servicos/mao-de-obra-efetiva/mao-de-obra-efetiva.jpg':
        'center 40%',
    },
  },
  terceirizacao: {
    cover: '/images/servicos/terceirizacao/terceirizacao-real.webp',
    coverObjectPosition: 'center 35%',
    banner: '/images/servicos/servicos-gerais/JS_Servicos_Gerais_BANNER.webp',
    bannerObjectPosition: 'center 30%',
    gallery: ['/images/servicos/terceirizacao/terceirizacao-real.webp'],
    galleryObjectPositions: {
      '/images/servicos/terceirizacao/terceirizacao-real.webp': 'center 35%',
    },
  },
  'controle-de-acesso': {
    cover: '/images/servicos/controle-acesso/galeria/controle-de-acesso.jpg',
    coverObjectPosition: 'center 35%',
    banner:
      '/images/servicos/controle-acesso/JS_Controlador_Acesso_BANNER.webp',
    bannerObjectPosition: 'center 30%',
    gallery: [
      '/images/servicos/controle-acesso/galeria/controle-de-acesso.jpg',
      '/images/servicos/controle-acesso/galeria/controle-de-acesso1.jpg',
      '/images/servicos/controle-acesso/galeria/controle-acesso.jfif',
    ],
    galleryObjectPositions: {
      '/images/servicos/controle-acesso/galeria/controle-de-acesso.jpg':
        'center 35%',
      '/images/servicos/controle-acesso/galeria/controle-de-acesso1.jpg':
        'center center',
      '/images/servicos/controle-acesso/galeria/controle-acesso.jfif':
        'center center',
    },
  },
  zeladoria: {
    cover: '/images/servicos/zeladoria/zeladoria-real.png',
    coverObjectPosition: 'center 35%',
    banner: '/images/servicos/zeladoria/JS_Zeladoria_BANNER.webp',
    bannerObjectPosition: 'center 30%',
    gallery: ['/images/servicos/zeladoria/zeladoria-real.png'],
    galleryObjectPositions: {
      '/images/servicos/zeladoria/zeladoria-real.png': 'center 35%',
    },
  },
  portaria: {
    cover: '/images/servicos/portaria/recepcao-e-portaria.jpg',
    coverObjectPosition: 'center 35%',
    banner: '/images/servicos/portaria/JS_Portaria_BANNER.webp',
    bannerObjectPosition: 'center 30%',
    gallery: [
      '/images/servicos/portaria/recepcao-e-portaria.jpg',
      '/images/servicos/portaria/galeria/recepcao-e-portaria.jpg',
      '/images/servicos/portaria/galeria/recepcao.jpg',
    ],
    galleryObjectPositions: {
      '/images/servicos/portaria/recepcao-e-portaria.jpg': 'center 35%',
      '/images/servicos/portaria/galeria/recepcao-e-portaria.jpg': 'center 35%',
      '/images/servicos/portaria/galeria/recepcao.jpg': 'center 35%',
    },
  },
  'processo-de-rh': {
    cover: '/images/servicos/processo-de-rh/processo-de-rh.jpg',
    coverObjectPosition: 'center 35%',
    banner:
      '/images/servicos/auxiliar-administrativo/JS_Auxiliar_Administrativo_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: ['/images/servicos/processo-de-rh/processo-de-rh.jpg'],
    galleryObjectPositions: {
      '/images/servicos/processo-de-rh/processo-de-rh.jpg': 'center 35%',
    },
  },
  'banco-de-talentos': {
    cover: '/images/servicos/banco-de-talentos/banco-de-talentos -real.jpg',
    coverObjectPosition: 'center 35%',
    banner:
      '/images/servicos/auxiliar-administrativo/JS_Auxiliar_Administrativo_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: ['/images/servicos/banco-de-talentos/banco-de-talentos -real.jpg'],
    galleryObjectPositions: {
      '/images/servicos/banco-de-talentos/banco-de-talentos -real.jpg':
        'center 35%',
    },
  },
  hunting: {
    cover: '/images/servicos/hunting/executive-search.jpg',
    coverObjectPosition: 'center 35%',
    banner:
      '/images/servicos/auxiliar-administrativo/JS_Auxiliar_Administrativo_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: [
      '/images/servicos/hunting/executive-search.jpg',
      '/images/servicos/hunting/executive-search-2.jpg',
    ],
    galleryObjectPositions: {
      '/images/servicos/hunting/executive-search.jpg': 'center 35%',
      '/images/servicos/hunting/executive-search-2.jpg': 'center center',
    },
  },
  'avaliacao-perfil': {
    cover: '/images/servicos/avaliacao-perfil/avaliacao-perfil - real.jpg',
    coverObjectPosition: 'center 35%',
    banner:
      '/images/servicos/auxiliar-administrativo/JS_Auxiliar_Administrativo_BANNER.webp',
    bannerObjectPosition: 'center 35%',
    gallery: ['/images/servicos/avaliacao-perfil/avaliacao-perfil - real.jpg'],
    galleryObjectPositions: {
      '/images/servicos/avaliacao-perfil/avaliacao-perfil - real.jpg':
        'center 35%',
    },
  },
  'faxina-diarista': {
    cover: '/images/servicos/faxina-diarista/faxina.webp',
    coverObjectPosition: 'center 40%',
    banner: '/images/servicos/faxina-diarista/faxina.webp',
    bannerObjectPosition: 'center center',
    invalidHeroPaths: ['/images/servicos/faxina.svg'],
    gallery: ['/images/servicos/faxina-diarista/faxina.webp'],
    galleryObjectPositions: {
      '/images/servicos/faxina-diarista/faxina.webp': 'center 40%',
    },
  },
  'limpeza-de-fachada': {
    cover: '/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp',
    coverObjectPosition: 'center center',
    banner: '/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp',
    bannerObjectPosition: 'center center',
    invalidHeroPaths: ['/images/servicos/limpeza-fachada.svg'],
    gallery: ['/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp'],
  },
  'limpeza-de-vidros': {
    cover: '/images/servicos/limpeza-de-vidros/limpeza-de-vidros.webp',
    coverObjectPosition: 'center center',
    banner: '/images/servicos/limpeza-de-vidros/limpeza-de-vidros.jpg',
    bannerObjectPosition: 'center center',
    invalidHeroPaths: ['/images/servicos/limpeza-vidros.svg'],
    gallery: ['/images/servicos/limpeza-de-vidros/limpeza-de-vidros.jpg'],
  },
  'limpeza-pos-obra': {
    cover: '/images/servicos/limpeza-pos-obra/limpeza-pos-obra.webp',
    coverObjectPosition: 'center center',
    banner: '/images/servicos/limpeza-pos-obra/limpeza-pos-obra-banner.jpg',
    bannerObjectPosition: 'center center',
    invalidHeroPaths: ['/images/servicos/limpeza-pos-obra.svg'],
    gallery: ['/images/servicos/limpeza-pos-obra/limpeza-pos-obra.webp'],
  },
  'limpeza-pre-mudanca': {
    cover: '/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.webp',
    coverObjectPosition: 'center center',
    banner: '/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.jpg',
    bannerObjectPosition: 'center center',
    invalidHeroPaths: ['/images/servicos/limpeza-pre-mudanca.svg'],
    gallery: ['/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.jpg'],
  },
  'limpeza-pos-mudanca': {
    cover: '/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp',
    coverObjectPosition: 'center center',
    banner: '/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp',
    bannerObjectPosition: 'center center',
    invalidHeroPaths: ['/images/servicos/limpeza-pos-mudanca.svg'],
    gallery: ['/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp'],
  },
};
