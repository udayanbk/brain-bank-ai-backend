import { NestFactory } from '@nestjs/core';
import cors from '@fastify/cors';
import { AppModule } from './app.module';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import multipart from '@fastify/multipart';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  await app.register(multipart);

await app.register(cors, {
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
});


  await app.listen(3000, '0.0.0.0');
  console.log("Server running on http://localhost:3000");
}
bootstrap();
