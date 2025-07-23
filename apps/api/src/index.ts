import Fastify from 'fastify';

const fastify = Fastify({
  logger: true,
});

const PORT = 3000;
fastify.listen({ port: PORT }, (err, address) => {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }

  fastify.log.info(`API is listening at ${address}.`);
});
