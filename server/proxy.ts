import { createProxyMiddleware } from 'http-proxy-middleware';
import type { Express } from 'express';

export const setupProxy = (app: Express) => {
  app.use('/youtube', 
    createProxyMiddleware({
      target: 'https://www.youtube.com',
      changeOrigin: true,
      pathRewrite: { '^/youtube': '' },
      followRedirects: true,
      secure: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/98.0.4758.102 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br'
      }
    })
  );
};