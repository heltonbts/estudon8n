import fastify from 'fastify'
import routes from './route.js'
import { connectToWhatsApp } from './bot.js'

const server = fastify()

server.register(routes)


server.listen({ port: 8080 }, async (err, address) => {
  if (err) {
    console.error(err)
    process.exit(1)
  }
  await connectToWhatsApp()
  console.log(`Server listening at ${address}`)
})