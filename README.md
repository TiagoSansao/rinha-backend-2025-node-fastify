# Rinha de Backend 2025 Node

## Stack

Monorepo com 2 módulos (API e Worker) em instâncias separadas.
**API**: Node.js Fastify
**Worker**: Node.js
**Queue**: BullMQ
**Persistência**: MongoDB

### Estratégia

Valor em Redis mantém qual é o local mais vantajoso para direcionar as requests do momento.

- Em caso de erros 500, o valor é automaticamente transicionado para o servidor disponível.
- Caso os 2 estejam disponíveis, o DEFAULT é escolhido.

### Persistência dos dados

Fiquei entre a decisão de persistir os registros dos pagamentos em um DB, ou usar da instância do Redis, que já estava sendo utilizada para a fila, para armazenar em RAM.

Fiz o seguinte [post no LinkedIn](https://www.linkedin.com/posts/tiago-sansao_armazenar-dados-de-transa%C3%A7%C3%B5es-financeiras-activity-7355212861872209920-kIf-?utm_source=share&utm_medium=member_desktop&rcm=ACoAADJqrfABmTD9F-UTg5SzLPKPHfMI9AT2wBY) sobre esta decisão. Nos testes parciais, aparentemente estava valendo muito mais a pena guardar em RAM no Redis. Contudo, caso o teste final fosse mais bruto, a partir de um threshold X de pagamentos processados, a RAM não ia tankar e ocorreriam problemas.

Portanto, decidi fazer a primeira submissão com persistência usando MongoDB.

- Índice em data de processamento
- Índice em processedBy (qual payment-processor processou)

## Pontos de melhoria:

- Centralizar .env no monorepo, as environment variables do MongoDB tão duplicadas
- Criar índices pra consulta no Mongo
- Remover fila Redis e cada API ter seu próprio worker no mesmo contâiner, isso teria mais performance.
- Tunar Dockerfiles, tão bem "brutos" e fazendo operações desnecessárias
