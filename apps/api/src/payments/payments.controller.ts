import {
  FastifyInstance,
  FastifyPluginAsync,
  FastifyPluginOptions,
} from "fastify";
import {
  enqueuePayment,
  getProcessedPaymentsInfo,
  ProcessedDateQueryCriteria,
  ProcessedPaymentInfo,
} from "./payments.service";

interface PaymentRequestBody {
  correlationId: string;
  amount: number;
}

interface PaymentSummaryQueryParams {
  from?: string;
  to?: string;
}

const paymentRoutes: FastifyPluginAsync = async (
  server: FastifyInstance,
  _options: FastifyPluginOptions,
) => {
  server.get("/payments-summary", async (request, reply) => {
    try {
      const queryParams: PaymentSummaryQueryParams =
        request.query as PaymentSummaryQueryParams;
      const queryCriteria: ProcessedDateQueryCriteria = {};
      if (queryParams) {
        if (queryParams.from)
          queryCriteria.fromDate = new Date(queryParams.from);
        if (queryParams.to) queryCriteria.toDate = new Date(queryParams.to);
      }

      const paymentsInfo: ProcessedPaymentInfo =
        await getProcessedPaymentsInfo(queryCriteria);

      return reply.code(200).send(paymentsInfo);
    } catch (error) {
      request.log.error(error);
      return reply.send(500);
    }
  });

  server.post<{ Body: PaymentRequestBody }>(
    "/payments",
    {},
    async (request, reply) => {
      try {
        const { correlationId, amount }: PaymentRequestBody = request.body;
        if (!correlationId)
          return reply
            .code(400)
            .send("Missing 'corelationId' in request body.");
        if (!amount)
          return reply.code(400).send("Missing 'amount' in request body.");
        if (!Number(amount))
          return reply
            .code(400)
            .send(
              "The property 'amount' given in request body in not a valid number.",
            );

        enqueuePayment(correlationId, amount);

        return reply.code(200).send();
      } catch (error) {
        request.log.error(error);
        return reply.send(500);
      }
    },
  );
};

export { paymentRoutes };
