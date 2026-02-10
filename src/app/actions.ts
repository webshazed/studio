'use server';

import { generateBlogpostFromKeyword } from '@/ai/flows/generate-blogpost-from-keyword';

export interface BlogPost {
    keyword: string;
    title: string;
    content: string;
    error?: string;
}

export async function generateBlogPosts(keywords: string[], affiliateStoreId: string): Promise<BlogPost[]> {
    if (!process.env.GOOGLE_GENAI_API_KEY) {
        throw new Error("Missing GOOGLE_GENAI_API_KEY environment variable. Please set it up in your .env file.");
    }
    
    const BATCH_SIZE = 5;
    const batches: string[][] = [];
    for (let i = 0; i < keywords.length; i += BATCH_SIZE) {
        batches.push(keywords.slice(i, i + BATCH_SIZE));
    }

    const allResults: BlogPost[] = [];

    for (const batch of batches) {
        const promises = batch.map(async (keyword) => {
            if (!keyword.trim()) {
                return null;
            }
            try {
                const result = await generateBlogpostFromKeyword({ keyword, affiliateStoreId });
                return { keyword, ...result };
            } catch (error: any) {
                console.error(`Error generating post for keyword "${keyword}":`, error);
                const errorMessage = error.message || 'An unknown error occurred during generation.';
                return { keyword, title: '', content: '', error: `Failed to generate post. ${errorMessage}` };
            }
        });
    
        const results = await Promise.all(promises);
        allResults.push(...results.filter((result): result is BlogPost => result !== null));
    }

    return allResults;
}
