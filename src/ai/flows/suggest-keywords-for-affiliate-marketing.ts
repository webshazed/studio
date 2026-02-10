'use server';

/**
 * @fileOverview Suggests relevant keywords for a given niche to discover new product opportunities for affiliate marketing.
 *
 * - suggestKeywords - A function that suggests keywords for affiliate marketing.
 * - SuggestKeywordsInput - The input type for the suggestKeywords function.
 * - SuggestKeywordsOutput - The return type for the suggestKeywords function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestKeywordsInputSchema = z.object({
  niche: z.string().describe('The specific niche or topic for which keywords are needed.'),
});
export type SuggestKeywordsInput = z.infer<typeof SuggestKeywordsInputSchema>;

const SuggestKeywordsOutputSchema = z.object({
  keywords: z.array(z.string()).describe('An array of relevant keywords for the given niche.'),
});
export type SuggestKeywordsOutput = z.infer<typeof SuggestKeywordsOutputSchema>;

export async function suggestKeywords(input: SuggestKeywordsInput): Promise<SuggestKeywordsOutput> {
  return suggestKeywordsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestKeywordsPrompt',
  input: {schema: SuggestKeywordsInputSchema},
  output: {schema: SuggestKeywordsOutputSchema},
  prompt: `You are an expert in affiliate marketing and SEO.
  Your task is to suggest a list of keywords related to the given niche that would be suitable for creating Amazon affiliate blog posts.
  These keywords should be specific enough to target potential customers actively searching for products to buy.

  Niche: {{{niche}}}

  Please provide a list of keywords that are likely to drive traffic and conversions for affiliate marketing purposes.
  The keywords must contain actual products, not just generic categories.
  `, 
});

const suggestKeywordsFlow = ai.defineFlow(
  {
    name: 'suggestKeywordsFlow',
    inputSchema: SuggestKeywordsInputSchema,
    outputSchema: SuggestKeywordsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
