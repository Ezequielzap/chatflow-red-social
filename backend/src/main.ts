import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  // Validación automática de DTOs con class-validator
  app.useGlobalPipes(new ValidationPipe({whitelist:true}));
  //habilitamos el CORS para angular y futuro deploy
  app.enableCors({
    origin:['http://localhost:4200']
  })
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
