import {
  FastifyInstance,
  FastifyPluginAsync,
  FastifyPluginOptions,
} from "fastify";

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
        console.log(request.body);
        reply.code(200).send();
      } catch (error) {
        request.log.error(error);
        return reply.send(500);
      }
    },
  );
};

export { paymentRoutes };
