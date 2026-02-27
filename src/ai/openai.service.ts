import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class OpenAIService {
  private client: OpenAI;

  constructor(private config: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.config.get<string>('OPENAI_API_KEY'),
    });
  }

  // basic chat
  async chat(prompt: string) {
    const response = await this.client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
    });

    return response.choices[0].message.content;
  }

  async streamChat(prompt: string) {
  const stream = await this.client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    stream: true,
  });

  return stream;
}


  // embedding for vector db
  async createEmbedding(text: string) {
    const res = await this.client.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });

    return res.data[0].embedding;
  }

  async streamMessages(messages: any[]) {
  const stream = await this.client.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    stream: true,
  });

  return stream;
}

}
