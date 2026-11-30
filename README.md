# nassauTickets

Sistema de Controle de Atendimento para um Laboratório de Análises Clínicas.

## Objetivo

Controlar emissão, fila, chamada e atendimento de senhas, com painel de chamadas, relatórios e auditoria.

## Membros

| Nome | Matrícula | Papel |
|------|-----------|-------|
| Rafael Frazão da Cunha Brasil | 01931995 | Scrum Master |
| João Victor da Costa Sereno | 01927475 | Desenvolvedor |
| Gabriel Fagundes do Nascimento | 01828630 | Desenvolvedor |


> Ajuste os papéis conforme o grupo (Scrum Master: um; Documentador, Desenvolvedor e Testador: um ou mais).

## Tecnologias

- **Frontend:** React 19 + Vite (JSX, componentes, props, useState, useEffect, listas, formulários, consumo de API REST)
- **Backend:** Node.js 22 + Express (escolhido por usar JavaScript nas duas pontas, facilitando o trabalho do grupo)
- **Persistência:** arquivo JSON isolado em `backend/src/store.js`, pronto para ser trocado por MySQL 8.0

## Visão geral

```
Totem (AC) ──┐                       ┌─> Painel (5 últimas chamadas + áudio)
             ├─> API REST (AS) ──────┤
Atendente (AA)┘   Express + store    └─> Relatórios / Auditoria (perfil gestor)
```

Telas: **Totem** (emitir SP/SG/SE), **Painel**, **Atendente** (login, chamar, iniciar, finalizar, chamar novamente, não compareceu) e **Relatórios** (diário/mensal).

### Regras implementadas

- Ciclo de prioridade `[SP] → [SE|SG] → [SP] → [SE|SG]`; qualquer guichê atende qualquer tipo
- Numeração `YYMMDD-PPSQ`, com sequência por tipo e reinício diário
- Estados: `AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA` ou `NAO_COMPARECEU` (após duas chamadas)
- Painel com as 5 últimas senhas chamadas (a próxima nunca aparece), áudio em pt-BR e selo "Última chamada"
- Concorrência: chamadas serializadas por exclusão mútua, então dois atendentes não pegam a mesma senha
- Expediente 7h–17h; senhas de dias anteriores que sobraram na fila são descartadas
- Relatórios diário e mensal (emitidas, atendidas, por tipo, tempo médio, detalhado, auditoria)
- Frontend exibe aviso quando o backend cai e mantém o último estado do painel

## Instalação e execução

Requisitos: Node.js 22 LTS.

Na raiz do projeto, só dois comandos:

```bash
npm run install:all   # instala raiz, backend e frontend (uma vez)
npm run dev           # sobe backend (3001) e frontend (5173) juntos
```

<details><summary>Rodar separado (dois terminais)</summary>

```bash
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

</details>

Abra http://localhost:5173.

> Se o backend não estiver rodando, o frontend mostra "Backend não está respondendo" (ou "Erro 500").
> Para testar fora do horário (7h–17h), inicie o backend com `IGNORAR_EXPEDIENTE=true` (PowerShell: `$env:IGNORAR_EXPEDIENTE="true"; npm run dev`).

### Configuração (`backend/.env.example`)

O backend lê variáveis de ambiente do sistema. Para usar o `.env`, rode `node --env-file=.env src/server.js`.

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `PORT` | 3001 | Porta da API |
| `ATENDENTE_USER` / `ATENDENTE_PASS` | admin / admin123 | Login do atendente/gestor |
| `IGNORAR_EXPEDIENTE` | false | `true` permite emitir senhas fora das 7h–17h (testes) |

## Branches

- `main`: versão estável
- `dev`: desenvolvimento; tudo entra primeiro na `dev` e depois é integrado à `main` por merge

```bash
git init -b main
git add . && git commit -m "chore: cria estrutura inicial do projeto"
git checkout -b dev
# ...desenvolva e faça commits pequenos...
git checkout main && git merge dev --no-ff -m "merge: integra dev na main"
```

## Documentação

Em `docs/`: requisitos (`requirements/`), MER (`mer/`), UML (`models/uml/`), mockups e branding.
