# Requisitos - nassauTickets

## Funcionais
- RF01 Emitir senha SP, SG ou SE pelo totem, sem identificação do cliente
- RF02 Numerar senhas no padrão `YYMMDD-PPSQ`, com reinício diário da sequência
- RF03 Chamar próxima senha respeitando `[SP] → [SE|SG] → [SP] → [SE|SG]`
- RF04 Iniciar, finalizar e chamar novamente (até 2 chamadas); depois, marcar `NAO_COMPARECEU`
- RF05 Painel com as 5 últimas senhas chamadas, sem exibir a próxima; áudio com prioridade, senha e guichê; "Última chamada" na repetição
- RF06 Login do atendente (perfil gestor: relatórios)
- RF07 Relatórios diário e mensal: emitidas/atendidas (geral e por tipo), tempo médio, detalhado e auditoria

## Regras de negócio
- RN01 Expediente das 7h às 17h; atendimento iniciado deve ser finalizado pelo atendente
- RN02 Ao fim do expediente, senhas na fila são descartadas
- RN03 Qualquer guichê atende qualquer tipo de senha
- RN04 Senha não atendida após duas chamadas é considerada abandonada
- RN05 Cerca de 5% das senhas emitidas podem ser não atendidas (a validar com a especificação original)

## Não funcionais
- Segurança: rotas de atendimento e relatórios exigem token; credenciais via variáveis de ambiente
- Concorrência: chamadas serializadas no backend (exclusão mútua)
- Disponibilidade: frontend mostra aviso e mantém o último estado do painel se a API cair
- Auditoria: toda chamada, início e fim ficam registrados
- LGPD: o cliente é anônimo; nenhum dado pessoal é coletado no totem
- Acessibilidade: botões grandes, contraste alto, áudio de chamada, `role="alert"` nos avisos
- Desempenho: painel consulta a API a cada 2 s; tempo médio de atendimento nos relatórios

## Pendências
- Migrar a persistência de JSON para MySQL 8.0
- Mockups, MER final e UML completos
