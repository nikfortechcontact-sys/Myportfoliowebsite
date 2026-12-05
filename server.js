const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const PUBLIC_DIR = __dirname;

// Load environment variables from .env
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  const envText = fs.readFileSync(envFile, 'utf8');
  for (const line of envText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER || 'nikfortechcontact@gmail.com',
    pass: (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '')
  }
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function resolveFilePath(reqUrl) {
  let cleanUrl = reqUrl.split('?')[0].split('#')[0];
  
  // NEVER serve hidden files or sensitive environment files
  if (cleanUrl.includes('.env') || cleanUrl.includes('/.') || cleanUrl.startsWith('/.')) {
    return null;
  }

  // Route aliases for clean Next.js paths
  if (cleanUrl === '/' || cleanUrl === '/en' || cleanUrl === '/en/') {
    return path.join(PUBLIC_DIR, 'en.html');
  }

  // Remove leading slash for path.join
  const normalizedPath = cleanUrl.replace(/^\/+/, '');
  let fullPath = path.join(PUBLIC_DIR, normalizedPath);

  // 1. Direct file match
  if (fs.existsSync(fullPath) && !fs.statSync(fullPath).isDirectory()) {
    return fullPath;
  }

  // 2. Try with .html extension (e.g. /en/contact -> /en/contact.html)
  if (fs.existsSync(fullPath + '.html')) {
    return fullPath + '.html';
  }

  // 3. Try directory index.html
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    const indexPath = path.join(fullPath, 'index.html');
    if (fs.existsSync(indexPath)) return indexPath;
  }

  // 4. Try with 'en/' prefix if not present (e.g. /contact -> /en/contact.html)
  const enHtmlPath = path.join(PUBLIC_DIR, 'en', normalizedPath + '.html');
  if (fs.existsSync(enHtmlPath)) {
    return enHtmlPath;
  }

  return null;
}

const server = http.createServer((req, res) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  // Handle POST /api/send-message for contact form submissions
  if (req.method === 'POST' && (req.url === '/api/send-message' || req.url === '/api/send-message/')) {
    let rawBody = '';
    req.on('data', chunk => {
      rawBody += chunk;
      if (rawBody.length > 1e6) req.destroy();
    });

    req.on('end', async () => {
      try {
        let data = {};
        const contentType = req.headers['content-type'] || '';
        if (contentType.includes('application/json')) {
          data = JSON.parse(rawBody || '{}');
        } else if (contentType.includes('application/x-www-form-urlencoded')) {
          const params = new URLSearchParams(rawBody);
          data = Object.fromEntries(params.entries());
        } else {
          try {
            data = JSON.parse(rawBody || '{}');
          } catch {
            const params = new URLSearchParams(rawBody);
            data = Object.fromEntries(params.entries());
          }
        }

        const name = (data.name || '').trim();
        const email = (data.email || '').trim();
        const message = (data.message || '').trim();

        if (!name || !email || !message) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Name, email, and message are required.' }));
          return;
        }

        const recipient = process.env.GMAIL_USER || 'nikfortechcontact@gmail.com';
        const host = req.headers.host || `localhost:${PORT}`;
        const proto = req.headers['x-forwarded-proto'] || (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
        const contactPageUrl = `${proto}://${host}/contact`;
        const mailOptions = {
          from: `"Portfolio Contact Form" <${recipient}>`,
          to: recipient,
          replyTo: `"${name}" <${email}>`,
          subject: `New Conversation from ${name} via Portfolio`,
          text: `You received a new message from your portfolio contact form:\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}\n`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #222; background-color: #0b0b0b; color: #e5e5e5; border-radius: 8px;">
              <h2 style="color: #fff; margin-top: 0; border-bottom: 1px solid #333; padding-bottom: 12px; font-weight: 600;">New Conversation Started</h2>
              <p style="margin: 12px 0; font-size: 15px;"><strong style="color: #888;">Name:</strong> <span style="color: #fff;">${escapeHtml(name)}</span></p>
              <p style="margin: 12px 0; font-size: 15px;"><strong style="color: #888;">Email:</strong> <a href="mailto:${escapeHtml(email)}" style="color: #4daafc; text-decoration: none;">${escapeHtml(email)}</a></p>
              <div style="margin-top: 20px; padding: 16px; background-color: #161616; border-left: 3px solid #fff; border-radius: 4px;">
                <p style="margin: 0; white-space: pre-wrap; font-size: 15px; line-height: 1.6; color: #f0f0f0;">${escapeHtml(message)}</p>
              </div>
              <p style="font-size: 12px; color: #777; margin-top: 24px; border-top: 1px solid #222; padding-top: 12px;">
                Sent directly via <a href="${escapeHtml(contactPageUrl)}" style="color: #888;">nikhil-portfolio</a> contact form. Reply to this email to reach ${escapeHtml(name)} directly.
              </p>
            </div>
          `
        };

        await transporter.sendMail(mailOptions);
        console.log(`[Contact Form] Email successfully delivered from ${name} <${email}> to ${recipient}`);

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true, kind: 'sent' }));
      } catch (err) {
        console.error('[Contact Form Error]', err.message);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, error: 'Failed to send message: ' + err.message }));
      }
    });
    return;
  }

  // Only handle GET and HEAD requests for static assets
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'text/plain');
    res.end('Method Not Allowed');
    return;
  }

  // Stub Vercel Analytics / Speed Insights to keep console 100% clean
  if (req.url.includes('49a3e7ae491c329c/script.js') || req.url.includes('59528b09fb90c206/script.js')) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.end('/* Vercel Observability Stub */');
    return;
  }

  // Return 404 for obsolete service workers so browsers immediately unregister them
  if (req.url.includes('service-worker.js') || req.url.includes('sw.js') || req.url.includes('workbox-')) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain');
    res.end('Service worker disabled');
    return;
  }

  // Redirect /en and /en/* to clean root URLs without /en
  try {
    const parsedUrl = new URL(req.url, 'http://localhost');
    if (parsedUrl.pathname === '/en' || parsedUrl.pathname === '/en/') {
      res.writeHead(301, { Location: '/' + parsedUrl.search });
      res.end();
      return;
    }
    if (parsedUrl.pathname.startsWith('/en/')) {
      const cleanPath = parsedUrl.pathname.slice(3).replace(/\.html$/i, '') || '/';
      res.writeHead(301, { Location: cleanPath + parsedUrl.search });
      res.end();
      return;
    }
  } catch (_) {}

  const filePath = resolveFilePath(req.url);

  if (!filePath) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<h1>404 - Not Found</h1><p><a href="/">Return to Home</a></p>');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  const stat = fs.statSync(filePath);
  const total = stat.size;

  // Support range headers for audio/media files
  const range = req.headers.range;
  if (range && (ext === '.mp3' || ext === '.wav' || ext === '.glb')) {
    const parts = range.replace(/bytes=/, '').split('-');
    const partialstart = parts[0];
    const partialend = parts[1];

    const start = parseInt(partialstart, 10);
    const end = partialend ? parseInt(partialend, 10) : total - 1;
    const chunksize = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    const isCodeOrMarkup = ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json' || ext === '.glb' || ext === '.bin' || ext === '.svg';

    const headers = {
      'Content-Length': total,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes'
    };

    if (isCodeOrMarkup) {
      // Force browsers to NEVER cache HTML, JS, CSS, or JSON files so every refresh is immediately up to date
      headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0';
      headers['Pragma'] = 'no-cache';
      headers['Expires'] = '0';
      headers['Surrogate-Control'] = 'no-store';
    } else {
      headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    }

    res.writeHead(200, headers);

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(filePath).pipe(res);
  }
});

function openBrowser(url) {
  const startCmd = process.platform === 'win32' ? 'start' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  exec(`${startCmd} ${url}`, () => {});
}

server.listen(PORT, () => {
  const url = `http://localhost:${PORT}`;
  console.log('='.repeat(55));
  console.log('  Portfolio Website Server Running');
  console.log(`  Access the site at: \x1b[36m${url}\x1b[0m`);
  console.log('='.repeat(55));
  console.log('Press Ctrl+C to stop the server.\n');

  // Open default browser only when running locally in interactive mode
  const isCloudOrCi = Boolean(
    process.env.NO_AUTO_OPEN ||
    process.env.CI ||
    process.env.RENDER ||
    process.env.RAILWAY_ENVIRONMENT ||
    process.env.PORT ||
    process.env.NODE_ENV === 'production'
  );
  if (!isCloudOrCi) {
    openBrowser(url);
  }
});
