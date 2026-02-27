import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pinecone } from '@pinecone-database/pinecone';

@Injectable()
export class PineconeService {
  private index: any;

  constructor(private config: ConfigService) {
    const apiKey = this.config.get<string>('PINECONE_API_KEY');
    const indexName = this.config.get<string>('PINECONE_INDEX_NAME');

    if (!apiKey) throw new Error('Missing PINECONE_API_KEY');
    if (!indexName) throw new Error('Missing PINECONE_INDEX_NAME');

    const pc = new Pinecone({ apiKey });

    this.index = pc.index(indexName);
  }

  async upsertVector(
    id: string,
    embedding: number[],
    metadata: any,
    userId: string,
  ) {
    console.log('UPSERT DEBUG:id-->', id);
    console.log('UPSERT DEBUG:embedding.length-->', embedding.length);
    console.log("namespace('default')", Object.keys(this.index.namespace('default')));
    await this.index.namespace(userId).upsert({
      records: [
        {
          id,
          values: embedding,
          metadata,
        },
      ],
    });

    console.log('UPSERT SUCCESS');
  }

  async search(embedding: number[], userId: string) {
    const res = await this.index
      .namespace(userId)
      .query({
        vector: embedding,
        topK: 5,
        includeMetadata: true,
      });

    return res.matches;
  }
}
