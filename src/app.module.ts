import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OpenAIService } from './ai/openai.service';
import { ChatController } from './chat/chat.controller';
import { PineconeService } from './vector/pinecone.service';
import { DocsController } from './documents/docs.controller';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGO_URI'),
      }),
    }),
    AuthModule
  ],
  controllers: [ChatController, DocsController,],
  providers: [OpenAIService, PineconeService],
})
export class AppModule {}
