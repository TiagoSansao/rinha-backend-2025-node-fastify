import Fastify from "fastify";
import "dotenv/config";
import { paymentRoutes } from "./payments/payments.controller";

const server = Fastify({
  logger: true,
});

server.register(paymentRoutes);

const PORT = Number(process.env.PORT) || 3000;
server.listen({ port: PORT }, (err, address) => {
  if (err) {
    server.log.error(err);
    process.exit(1);
  }

  server.log.info(`API is listening at ${address}.`);
});
