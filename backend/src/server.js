const app = require("./app");
const prisma = require("./config/prisma");
const env = require("./config/env");

let server;

async function start() {
  await prisma.$connect();
  server = app.listen(env.port, () => {
    console.log(`SHIFA PLMS API listening on http://localhost:${env.port}/api`);
  });
}

async function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start().catch(async (error) => {
  console.error("Failed to start server:", error);
  await prisma.$disconnect();
  process.exit(1);
});
