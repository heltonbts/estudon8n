import type { FastifyInstance } from "fastify";

function routes(fastify: FastifyInstance) {
  fastify.get("/ping", async (request, reply) => {
    return "pong\n";
  });



}

export default routes;
