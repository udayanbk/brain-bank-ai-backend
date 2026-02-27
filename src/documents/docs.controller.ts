import {
	Controller,
	Req,
	Post,
	Body,
	UseGuards,
} from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { chunkText } from '../common/chunker';
import { randomUUID } from 'crypto';
import { OpenAIService } from '../ai/openai.service';
import { PineconeService } from '../vector/pinecone.service';

@UseGuards(JwtGuard)
@Controller('docs')
export class DocsController {
	constructor(
		private ai: OpenAIService,
		private pinecone: PineconeService,
	) { }

	// 🔹 Manual text store
	@Post('store')
	async store(@Req() req: any, @Body('text') text: string) {
		const userId = req.user.userId;

		console.log("TEXT:", text);

		const embedding = await this.ai.createEmbedding(text);

		await this.pinecone.upsertVector(
			Date.now().toString(),
			embedding,
			{ text },
			userId,
		);

		return { msg: 'Stored in vector DB (user scoped)' };
	}

	// 🔹 PDF upload
	@Post('upload-pdf')
	async uploadPDF(@Req() req: any) {
		const userId = req.user.userId;

		const file = await req.file();
		if (!file) {
			return { msg: 'No file uploaded' };
		}

		const buffer = await file.toBuffer();

		// dynamic import for pdfjs
		const pdfjsLib: any = await import('pdfjs-dist/legacy/build/pdf.mjs');

		const uint8Array = new Uint8Array(buffer);
		const loadingTask = pdfjsLib.getDocument({ data: uint8Array });
		const pdfDocument = await loadingTask.promise;

		let fullText = '';

		for (let i = 1; i <= pdfDocument.numPages; i++) {
			const page = await pdfDocument.getPage(i);
			const textContent = await page.getTextContent();

			const pageText = textContent.items
				.map((item: any) => item.str)
				.join(' ');

			fullText += pageText + '\n';
		}

		const chunks = chunkText(fullText);

		console.log("Total chunks:", chunks.length);

		for (const chunk of chunks) {
			const embedding = await this.ai.createEmbedding(chunk);

			await this.pinecone.upsertVector(
				randomUUID(),
				embedding,
				{ text: chunk },
				userId,   // 🔥 per user namespace
			);
		}

		return {
			msg: 'PDF processed & stored',
			chunksStored: chunks.length,
			user: userId,
		};
	}
}
