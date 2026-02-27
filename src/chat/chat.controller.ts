import { Controller, Post, Body, Res } from '@nestjs/common';
import { OpenAIService } from '../ai/openai.service';
import { PineconeService } from '../vector/pinecone.service';
import { UseGuards, Req } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';

@UseGuards(JwtGuard)
@Controller('chat')
export class ChatController {
  constructor(
    private ai: OpenAIService,
    private pinecone: PineconeService,
  ) { }

  // @Post()
  // async ragChat(@Body('q') q: string) {
  //   console.log("QUESTION:", q);

  //   const embedding = await this.ai.createEmbedding(q);

  //   const matches = await this.pinecone.search(embedding);

  //   console.log("MATCHES:", matches?.length);

  //   const context = matches
  //     ?.map((m: any) => m.metadata?.text)
  //     .join('\n');

  //   console.log("CONTEXT:", context);

  //   const prompt = `
  //           You are a helpful AI assistant.
  //           Answer ONLY from the provided context.
  //           If answer not in context, say "I don't know".

  //           Context:
  //           ${context}

  //           Question:
  //           ${q}
  //           `;

  //   const response = await this.ai.chat(prompt);

  //   return {
  //     answer: response,
  //     contextUsed: context,
  //   };
  // }

  @Post('stream')
  @UseGuards(JwtGuard)
  async streamChat(
    @Body('q') q: string,
    @Body('history') history: any[],
    @Req() req: any,
    @Res({ passthrough: false }) res: any,
  ) {
    const userId = req.user.userId;
    console.log("streaming")

    const reply = res.raw;

    //  REQUIRED FOR STREAMING WITH JWT
    reply.setHeader("Access-Control-Allow-Origin", "http://localhost:5173");
    reply.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    reply.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

    // streaming headers
    reply.setHeader("Content-Type", "text/plain; charset=utf-8");
    reply.setHeader("Transfer-Encoding", "chunked");
    reply.setHeader("Cache-Control", "no-cache");
    reply.setHeader("Connection", "keep-alive");

    // Get RAG context
    const embedding = await this.ai.createEmbedding(q);
    // const matches = await this.pinecone.search(embedding);
    const matches = await this.pinecone.search(embedding, userId);

    const context = matches
      ?.map((m: any) => m.metadata?.text)
      .join('\n');

    // Building conversation memory
    const messages: any[] = [];

    messages.push({
      role: "system",
      content: `
You are a smart AI assistant.
You remember previous conversation.
If context from documents is available, use it.
Otherwise answer normally.
`,
    });

    // add previous conversation
    if (history?.length) {
      for (const m of history) {
        messages.push({
          role: m.role === "ai" ? "assistant" : "user",
          content: m.content,
        });
      }
    }

    // add RAG context if exists
    if (context && context.trim().length > 20) {
      messages.push({
        role: "system",
        content: `Document context:\n${context}`,
      });
    }

    messages.push({
      role: "user",
      content: q,
    });

    // Call OpenAI streaming via service
    const stream = await this.ai.streamMessages(messages);
    for await (const chunk of stream) {
      const token = chunk.choices?.[0]?.delta?.content;
      if (token) {
        reply.write(token);
      }
    }
    console.log("terminating....")
    reply.end();
  }

}
