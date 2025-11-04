import { createProxyMiddleware, responseInterceptor } from 'http-proxy-middleware';
import type { Express, Request, Response } from 'express';
import type { IncomingMessage, ClientRequest } from 'http';

export const setupProxy = (app: Express) => {
  // TikTok proxy configuration
  app.use('/tiktok', createProxyMiddleware({
    target: 'https://m.tiktok.com',
    changeOrigin: true,
    followRedirects: true,
    secure: false,
    selfHandleResponse: true,
    pathRewrite: {
      '^/tiktok/foryou': '/foryou',
      '^/tiktok/following': '/following',
      '^/tiktok/explore': '/explore',
      '^/tiktok/api': '/api',
      '^/tiktok/tiktok': '/tiktok',
      '^/tiktok': ''
    },
    router: {
      '/tiktok/api/**': 'https://www.tiktok.com',
      '/tiktok/tiktok/**': 'https://www.tiktok.com'
    },
    on: {
      proxyReq: (proxyReq: ClientRequest) => {
        proxyReq.setHeader('User-Agent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1');
        proxyReq.setHeader('Accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8');
        proxyReq.setHeader('Accept-Language', 'en-US,en;q=0.5');
        proxyReq.setHeader('Referer', 'https://m.tiktok.com/');
        proxyReq.setHeader('Origin', 'https://m.tiktok.com');
        proxyReq.setHeader('Sec-Fetch-Dest', 'document');
        proxyReq.setHeader('Sec-Fetch-Mode', 'navigate');
        proxyReq.setHeader('Sec-Fetch-Site', 'none');
        proxyReq.setHeader('Upgrade-Insecure-Requests', '1');
      },
      proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
        // Handle CORS preflight
        if (req.method === 'OPTIONS') {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
          res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type,msToken,X-Bogus,X-Gnarly');
          res.setHeader('Access-Control-Allow-Credentials', 'true');
          res.setHeader('Access-Control-Max-Age', '86400');
          res.statusCode = 204;
          res.end();
          return responseBuffer;
        }

        // Remove restrictive headers
        delete proxyRes.headers['x-frame-options'];
        delete proxyRes.headers['content-security-policy'];
        delete proxyRes.headers['content-security-policy-report-only'];

        // Set security headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Content-Security-Policy', "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; frame-ancestors *;");
      
      if (proxyRes.headers['content-type']?.includes('text/html')) {
        let data = responseBuffer.toString('utf8');
        
        // Remove CSP meta tags
        data = data.replace(/<meta[^>]*content-security-policy[^>]*>/gi, '');
        
        // Add viewport meta tag and initialization script
        data = data.replace('</head>', `
          <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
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