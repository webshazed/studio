'use server';
/**
 * @fileOverview Generates a blog post draft based on a given keyword, focusing on the top 10 Amazon products.
 *
 * - generateBlogpostFromKeyword - A function that generates the blog post.
 * - GenerateBlogpostInput - The input type for the generateBlogpostFromKeyword function.
 * - GenerateBlogpostOutput - The return type for the generateBlogpostFromKeyword function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateBlogpostInputSchema = z.object({
  keyword: z.string().describe('The keyword to generate the blog post about.'),
  affiliateStoreId: z.string().describe('The Amazon affiliate store ID to use in the links.'),
});
export type GenerateBlogpostInput = z.infer<typeof GenerateBlogpostInputSchema>;

const GenerateBlogpostOutputSchema = z.object({
  title: z.string().describe('The title of the blog post.'),
  content: z.string().describe('The full HTML content of the blog post, including product reviews and affiliate links.'),
});
export type GenerateBlogpostOutput = z.infer<typeof GenerateBlogpostOutputSchema>;

export async function generateBlogpostFromKeyword(input: GenerateBlogpostInput): Promise<GenerateBlogpostOutput> {
  return generateBlogpostFromKeywordFlow(input);
}

const generateBlogpostPrompt = ai.definePrompt({
  name: 'generateBlogpostPrompt',
  input: {schema: GenerateBlogpostInputSchema},
  output: {schema: GenerateBlogpostOutputSchema},
  prompt: `You are an expert blog post writer specializing in Amazon affiliate marketing. Your goal is to create high-quality, SEO-optimized blog posts that adhere to Bing Webmaster guidelines.

  Based on the keyword "{{keyword}}", generate a blog post that:

  1.  Focuses on the top 10 Amazon products related to the keyword.
  2.  Includes a succinct product review (Pros and Cons) for each product.
  3.  Dynamically links to Amazon product images directly (do not download).
  4.  Integrates Amazon affiliate links into product images and "Check Price" buttons using the affiliate store ID: {{affiliateStoreId}}.
  5.  Does not mention any product prices directly in the blog post.

  The blog post should be in HTML format and SEO optimized.
  The title of the blog post must directly contain the keyword.
  The content must have titles, paragraphs, lists and images to be a complete blog post.
`,
});

const generateBlogpostFromKeywordFlow = ai.defineFlow(
  {
    name: 'generateBlogpostFromKeywordFlow',
    inputSchema: GenerateBlogpostInputSchema,
    outputSchema: GenerateBlogpostOutputSchema,
  },
  async input => {
    const {output} = await generateBlogpostPrompt(input);
    return output!;
  }
);
