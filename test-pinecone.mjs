import { Pinecone } from "@pinecone-database/pinecone";
import dotenv from "dotenv";
dotenv.config();

const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const index = pc.index(process.env.PINECONE_INDEX);

async function run() {
  console.log("Index:", process.env.PINECONE_INDEX);

  await index.upsert({
    vectors: [
      {
        id: "test1",
        values: Array(1536).fill(0.5),
        metadata: { text: "hello world" },
      },
    ],
  });

  console.log("UPSERT SUCCESS");
}

run().catch(err => console.error(err));
