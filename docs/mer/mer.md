# MER (rascunho)

```mermaid
erDiagram
  ATENDENTE ||--o{ AUDITORIA : realiza
  SENHA ||--o{ AUDITORIA : registra
  SENHA { string numero PK
          string tipo
          string estado
          datetime emitida_em
          datetime inicio_atendimento
          datetime fim_atendimento
          int guiche }
  ATENDENTE { int id PK
              string usuario
              string perfil }
  AUDITORIA { int id PK
              datetime quando
              string evento
              int guiche }
```
