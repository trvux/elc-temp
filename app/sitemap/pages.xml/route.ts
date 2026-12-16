import { connection } from 'next/server';
import { PAGES_FIXED_ROUTES, sitemapResponse } from '@/shared/lib/sitemap';

export async function GET() {
  await connection();
  return sitemapResponse('pages', PAGES_FIXED_ROUTES);
}
