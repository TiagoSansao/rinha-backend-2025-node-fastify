import Fastify from "fastify";
import "dotenv/config";
import { paymentRoutes } from "./payments/payments.controller";
import { connectToDatabase, getEnv } from "@repo/shared";

const server = Fastify({
  logger: true,
});

connectToDatabase();

server.register(paymentRoutes);

const PORT = Number(getEnv("PORT")) || 3000;
server.listen({ host: "0.0.0.0", port: PORT }, (err, address) => {
  if (err) {
    server.log.error(err);
    process.exit(1);
  }

  server.log.info(`API is listening at ${address}.`);
});
