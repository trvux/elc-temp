import { connection } from 'next/server';
import { sitemapResponse } from '@/shared/lib/sitemap';

export async function GET() {
  await connection();
  return sitemapResponse('categories');
}
