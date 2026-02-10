'use client';

import { useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { generateBlogPosts, type BlogPost } from './actions';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Logo } from '@/components/icons/logo';
import {
  FileText,
  UploadCloud,
  Download,
  Bot,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const formSchema = z.object({
  csvFile:
    typeof window === 'undefined'
      ? z.any()
      : z
          .instanceof(FileList)
          .refine((files) => files?.length === 1, 'CSV file is required.'),
  affiliateId: z.string().min(1, 'Affiliate ID is required.'),
});

type FormValues = z.infer<typeof formSchema>;

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [generatedPosts, setGeneratedPosts] = useState<BlogPost[]>([]);
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      affiliateId: '',
      csvFile: undefined,
    },
  });

  const fileRef = form.register('csvFile');

  const parseCsv = (file: File): Promise<string[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const keywords = text.split(/\r?\n/).map((k) => k.trim()).filter(Boolean);
        resolve(keywords);
      };
      reader.onerror = (error) => reject(error);
      reader.readAsText(file);
    });
  };

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    setIsLoading(true);
    setGeneratedPosts([]);

    try {
      const keywords = await parseCsv(data.csvFile[0]);
      if (keywords.length === 0) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'No keywords found in the uploaded file.',
        });
        setIsLoading(false);
        return;
      }

      const posts = await generateBlogPosts(keywords, data.affiliateId);
      setGeneratedPosts(posts);
      
      const successfulPosts = posts.filter(p => !p.error).length;
      const failedPosts = posts.length - successfulPosts;

      toast({
        title: 'Generation Complete',
        description: `${successfulPosts} posts generated successfully. ${failedPosts > 0 ? `${failedPosts} failed.` : ''}`,
      });

    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'An Unexpected Error Occurred',
        description: 'Failed to process your request. Please check the console and try again.',
      });
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = (title: string, content: string) => {
    const safeTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const fileName = `${safeTitle || 'blog-post'}.html`;

    const fullHtml = `<!DOCTYPE html>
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

    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="p-4 border-b">
        <div className="container mx-auto flex items-center gap-3">
          <Logo className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-headline font-bold">
            Affiliate Post Pilot
          </h1>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        <div className="grid md:grid-cols-2 gap-8 items-start">
          <Card className="bg-card/80 backdrop-blur-sm border-2">
            <CardHeader>
              <CardTitle className="font-headline text-2xl flex items-center gap-2">
                <Sparkles className="text-primary" />
                Create New Blog Posts
              </CardTitle>
              <CardDescription>
                Upload a CSV of keywords and enter your affiliate ID to generate
                SEO-optimized blog posts.
              </CardDescription>
            </CardHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="csvFile"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Keyword List (.csv)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <UploadCloud className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                              type="file"
                              accept=".csv"
                              className="pl-10 file:text-primary"
                              {...fileRef}
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          Upload a CSV file with one keyword per line.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="affiliateId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amazon Affiliate Store ID</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                              placeholder="your-store-id-20"
                              {...field}
                              className="pl-10"
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          This ID will be used to create affiliate links.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Bot className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        Generate Posts
                      </>
                    )}
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>

          <Card className="bg-card/80 backdrop-blur-sm border-2">
            <CardHeader>
              <CardTitle className="font-headline text-2xl">
                Generated Content
              </CardTitle>
              <CardDescription>
                Your generated blog posts will appear here.
              </CardDescription>
            </CardHeader>
            <CardContent
              className="min-h-[300px] flex flex-col"
            >
              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : generatedPosts.length > 0 ? (
                <Accordion type="single" collapsible className="w-full">
                  {generatedPosts.map((post, index) =>
                    post.error ? (
                      <Alert variant="destructive" key={index} className="mb-4">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Generation Failed for "{post.keyword}"</AlertTitle>
                        <AlertDescription>{post.error}</AlertDescription>
                      </Alert>
                    ) : (
                      <AccordionItem value={`item-${index}`} key={index}>
                        <AccordionTrigger className="font-headline text-left">
                          {post.title}
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-4">
                            <div
                              className="prose dark:prose-invert"
                              dangerouslySetInnerHTML={{ __html: post.content }}
                            />
                            <Button
                              variant="outline"
                              onClick={() =>
                                handleDownload(post.title, post.content)
                              }
                            >
                              <Download className="mr-2 h-4 w-4" />
                              Download HTML
                            </Button>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    )
                  )}
                </Accordion>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground p-8 rounded-lg border-2 border-dashed">
                  <Bot size={48} className="mb-4" />
                  <p className="font-semibold">Ready to create content?</p>
                  <p className="text-sm">
                    Fill out the form to generate your affiliate blog posts.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
