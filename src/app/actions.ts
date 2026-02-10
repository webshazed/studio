'use server';

import { generateBlogpostFromKeyword } from '@/ai/flows/generate-blogpost-from-keyword';
import fs from 'fs/promises';
import path from 'path';

export interface BlogPost {
    keyword: string;
    title: string;
    content: string;
    error?: string;
    filePath?: string;
}

const createFullHtml = (title: string, content: string) => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 2rem auto; padding: 0 1rem; }
    h1, h2, h3 { color: #111; }
    img { max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
    .check-price-btn { display: inline-block; background-color: #2083AB; color: white !important; padding: 12px 20px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 0.5rem 0; transition: background-color 0.3s; }
    .check-price-btn:hover { background-color: #29ABE2; }
    ul { padding-left: 20px; }
    li { margin-bottom: 0.5rem; }
  </style>
</head>
<body>
  <h1>${title}</h1>
  ${content}
</body>
</html>`;
};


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
    const articlesDir = path.join(process.cwd(), 'public', 'html_articles');

    try {
        await fs.mkdir(articlesDir, { recursive: true });
    } catch (error) {
        console.error('Error creating directory:', error);
    }

    for (const batch of batches) {
        const promises = batch.map(async (keyword) => {
            if (!keyword.trim()) {
                return null;
            }
            try {
                const result = await generateBlogpostFromKeyword({ keyword, affiliateStoreId });

                const safeTitle = result.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
                const fileName = `${safeTitle || 'blog-post'}.html`;
                const filePath = path.join(articlesDir, fileName);
                const publicPath = `/html_articles/${fileName}`;

                const fullHtml = createFullHtml(result.title, result.content);

                await fs.writeFile(filePath, fullHtml, 'utf-8');
                
                return { keyword, ...result, filePath: publicPath };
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
