# Compartilhamento de vaga por WhatsApp — desenho

## Objetivo

Permitir que a página pública de uma vaga envie a oportunidade ao WhatsApp oficial da empresa contratante, usando somente contato validado no banco e incluindo a URL canônica da vaga.

## Decisão

- O CTA “Enviar vaga pelo WhatsApp” é separado de “Candidatar-se”.
- O destino vem de `jobs.metadata.company_whatsapp`, preenchido a partir do contato empresarial validado.
- O número é normalizado para E.164 brasileiro e rejeitado quando inválido.
- A mensagem contém cargo, empresa, local e URL pública; não contém UUID, tenant ou payload interno.
- Ausência de contato válido desabilita o CTA; não há fallback silencioso para o número da J&S.
- Esta fatia não altera Auth, RLS, migrations nem o fluxo de persistência de candidaturas.

## Alternativas rejeitadas

- Número hardcoded: diverge do banco e envia à empresa errada.
- Fallback automático para J&S: mascara cadastro empresarial incompleto.
- Tratar compartilhamento como candidatura: produziria uma confirmação falsa sem registro em `applications`.
