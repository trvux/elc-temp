import { connection } from 'next/server';
import { sitemapResponse } from '@/shared/lib/sitemap';

export async function GET() {
  await connection();
  return sitemapResponse('pages', ['', '/san-pham', '/dich-vu', '/du-an', '/tin-tuc', '/thong-tin']);
}
