# Kit de artes do Blog — JS Empregos

Este ZIP contém 6 capas na identidade cobre/bronze/marrom da referência enviada, thumbnails leves e uma alternativa de arte por tema na pasta `galeria/`.

## Instalação

Copie a pasta `public/images/blog/` para a pasta `public/images/blog/` do projeto local `C:\NewWaveProjetos\jrtercerisados`. Não sobrescreva arquivos existentes sem comparar.

As URLs sugeridas estão em `manifesto-blog.json`. O Kilo precisa vincular capa e galeria ao artigo no CMS, quando houver artigo real e autorizado para publicação.

## Atenção à identidade

As capas são ilustrações geradas contendo representação visual do monograma e nome; para uso institucional rigoroso, renderize a **logo original** enviada pelo cliente como componente independente sobre o banner ou substitua a arte aprovada. Não trate logotipos sintetizados como master de identidade.

## Banco

A consulta de leitura ao Supabase J&S em 2026-11-15 encontrou 0 linhas em `blog_posts` e 0 cursos em `courses`. Estes seis temas são propostas editoriais/visuais; não adicionar automaticamente ao sitemap ou ao banco, nem publicar como se estivessem aprovados.

## Galerias

O arquivo `alternativa-01.webp` é uma segunda proposta de **capa** para o mesmo tema; não é fotografia editorial interna sem título. Ao montar artigo, inserir imagens de galeria adequadas no fluxo editorial, com legenda, alt, licença e ordering no CMS.

## Formatos

WebP válido para navegadores modernos. O MediaRenderer deve validar MIME verdadeiro, usar `picture` quando houver AVIF e fallback JPEG/PNG, tratar carregamento e falha e conservar dimensões/aspect ratio.
