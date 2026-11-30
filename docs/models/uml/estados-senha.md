# Máquina de estados da senha

```mermaid
stateDiagram-v2
  [*] --> AGUARDANDO: emitida no totem
  AGUARDANDO --> CHAMADA: atendente chama
  CHAMADA --> CHAMADA_NOVAMENTE: chamar novamente
  CHAMADA --> EM_ATENDIMENTO: iniciar
  CHAMADA_NOVAMENTE --> EM_ATENDIMENTO: iniciar
  CHAMADA_NOVAMENTE --> NAO_COMPARECEU: cliente não comparece
  EM_ATENDIMENTO --> ATENDIDA: finalizar
  AGUARDANDO --> DESCARTADA: fim do expediente
```
