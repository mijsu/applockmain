import express from 'express';
import fetch from 'node-fetch';
import { createProxyMiddleware, responseInterceptor } from 'http-proxy-middleware';

export const setupTikTokProxy = (app: express.Express) => {
  app.use('/tiktok', createProxyMiddleware({
    target: 'https://www.tiktok.com',
    changeOrigin: true,
    pathRewrite: {
      '^/tiktok/foryou': '/foryou',
      '^/tiktok/following': '/following',
      '^/tiktok/explore': '/explore',
      '^/tiktok': ''
    },
    headers: {
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Referer': 'https://www.tiktok.com/',
      'Origin': 'https://www.tiktok.com',
      'Upgrade-Insecure-Requests': '1'
    },
    selfHandleResponse: true,
    on: {
      proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
        // Remove restrictive headers
        delete proxyRes.headers['x-frame-options'];
        delete proxyRes.headers['content-security-policy'];
        delete proxyRes.headers['content-security-policy-report-only'];

        // Set security headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Content-Security-Policy', "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; frame-ancestors *;");
        
        if (proxyRes.headers['content-type']?.includes('text/html')) {
          let data = responseBuffer.toString('utf8');
          
          // Remove CSP meta tags
          data = data.replace(/<meta[^>]*content-security-policy[^>]*>/gi, '');
          
          // Add required meta tags and scripts
          data = data.replace('</head>', `
            <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
            <base href="https://www.tiktok.com">
            <script>
              window.addEventListener('DOMContentLoaded', () => {
                document.body.style.backgroundColor = '#000';
                window.parent.postMessage('tiktokReady', '*');
              });
            </script>
            </head>
          `);
          
          return data;
        }
        return responseBuffer;
      })
    }
  }));
};