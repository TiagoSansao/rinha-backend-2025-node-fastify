import {
  FastifyInstance,
  FastifyPluginAsync,
  FastifyPluginOptions,
} from "fastify";
import { enqueuePayment } from "./payments.service";

interface PaymentRequestBody {
  correlationId: string;
  amount: number;
}

const paymentRoutes: FastifyPluginAsync = async (
  server: FastifyInstance,
  options: FastifyPluginOptions,
) => {
  server.get("/payment-summary", async (request, reply) => {
    try {
      reply.code(200).send();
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
