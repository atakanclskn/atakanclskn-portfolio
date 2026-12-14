// Vercel Function: remote MCP server to manage the portfolio's projects from any machine.
//
// Environment variables (set in the Vercel project):
//   MCP_TOKEN                 – long random secret; clients send it as "Authorization: Bearer <token>"
//   FIREBASE_SERVICE_ACCOUNT  – the service account key file's JSON (full access to the Firebase project)
//   BLOB_STORE_ID             – already set by the connected Blob store (used for cover images)
//
// Besides MCP, POSTing raw image bytes (Content-Type: image/...) here returns a hosted URL:
//   curl -H "Authorization: Bearer $TOKEN" -H "Content-Type: image/png" --data-binary @cover.png <url>/api/mcp
import { createHash, timingSafeEqual } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { put } from '@vercel/blob';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { z } from 'zod';

const MAX_BYTES = 4 * 1024 * 1024;
const IMAGE_EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif' };

const sha = (value: string) => createHash('sha256').update(value).digest();
const authorized = (request: Request) => {
  const token = process.env.MCP_TOKEN ?? '';
  // Refuse everything until a long enough token is configured
  return token.length >= 32 && timingSafeEqual(sha(request.headers.get('authorization') ?? ''), sha(`Bearer ${token}`));
};

const projects = () => {
  if (!getApps().length) {
    const key = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!key) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set on Vercel');
    initializeApp({ credential: cert(JSON.parse(key)) });
    getFirestore().settings({ preferRest: true });
  }
  return getFirestore().collection('projects');
};

const listProjects = async () =>
  (await projects().get()).docs.map((d) => ({
    id: d.id,
    title: d.get('title')?.TR as string | undefined,
    category: d.get('category') as string | undefined,
    link: (d.get('link') as string) || undefined,
    image: Boolean(d.get('mainImage')),
  }));

const slug = (name: string) =>
  name.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'image';

const store = async (data: Buffer, type: string, name: string) =>
  (await put(`portfolio/projects/${slug(name)}.${IMAGE_EXT[type]}`, data, { access: 'public', contentType: type, addRandomSuffix: true })).url;

const screenshot = async (url: string): Promise<Buffer> => {
  if (!url.startsWith('https://')) throw new Error('screenshotUrl must start with https://');
  const [{ default: chromium }, { default: puppeteer }] = await Promise.all([import('@sparticuz/chromium'), import('puppeteer-core')]);
  const browser = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 1000 });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
    await new Promise((done) => setTimeout(done, 2500)); // let entrance animations finish
    return Buffer.from(await page.screenshot({ type: 'jpeg', quality: 85 }));
  } finally {
    await browser.close();
  }
};

const resolveImage = async (imageUrl: string | undefined, screenshotUrl: string | undefined, name: string) =>
  imageUrl ?? (screenshotUrl ? store(await screenshot(screenshotUrl), 'image/jpeg', name) : undefined);

const text = z.object({ TR: z.string().min(1), EN: z.string().min(1) });
const month = z.string().regex(/^(\d{4}-(0[1-9]|1[0-2]))?$/, 'YYYY-MM');
const fields = {
  category: z.string().optional(),
  link: z.string().optional(),
  githubUrl: z.string().optional(),
  startDate: month.optional(),
  endDate: month.optional(),
  isCurrent: z.boolean().optional(),
  skills: z.array(z.string()).optional(),
  layout: z.enum(['featured', 'wide', 'standard']).optional(),
  showInTimeline: z.boolean().optional(),
  imageUrl: z.string().url().optional().describe('Already hosted image'),
  screenshotUrl: z.string().url().optional().describe('Take a 1600x1000 screenshot of this https page as the cover'),
};
const reply = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value) }] });

const createServer = () => {
  const server = new McpServer({ name: 'portfolio', version: '1.0.0' });

  server.registerTool('list_projects', { description: 'List the projects on atakanclskn.me', inputSchema: {} }, async () => reply(await listProjects()));

  server.registerTool('add_project', {
    description: 'Add a project to atakanclskn.me. Writes to the LIVE site. dryRun returns the document without writing.',
    inputSchema: { title: text, description: text, ...fields, dryRun: z.boolean().optional() },
  }, async ({ imageUrl, screenshotUrl, dryRun, ...data }) => {
    const same = (await listProjects()).find((p) => p.title?.trim().toLowerCase() === data.title.TR.trim().toLowerCase() || (data.link && p.link === data.link));
    if (same) throw new Error(`Already on the site as ${same.id} ("${same.title}"); use update_project.`);
    const id = `p${Date.now()}`;
    const doc = {
      category: 'Web', link: '', githubUrl: '', startDate: new Date().toISOString().slice(0, 7),
      endDate: '', isCurrent: false, skills: [] as string[], layout: 'standard' as const, showInTimeline: true, ...data,
    };
    if (dryRun) return reply({ dryRun: true, id, doc });
    const mainImage = (await resolveImage(imageUrl, screenshotUrl, data.title.EN)) ?? '';
    await projects().doc(id).create({ ...doc, mainImage });
    return reply({ added: id, mainImage });
  });

  server.registerTool('update_project', {
    description: 'Change only the given fields of one project (LIVE site). Get the id from list_projects.',
    inputSchema: { id: z.string().regex(/^[\w-]+$/), title: text.optional(), description: text.optional(), ...fields },
  }, async ({ id, imageUrl, screenshotUrl, ...data }) => {
    const ref = projects().doc(id);
    const current = await ref.get();
    if (!current.exists) throw new Error(`No project with id ${id}`);
    const image = await resolveImage(imageUrl, screenshotUrl, data.title?.EN ?? current.get('title')?.EN ?? id);
    const changes: Record<string, unknown> = { ...data, ...(image ? { mainImage: image } : {}) };
    if (!Object.keys(changes).length) throw new Error('Nothing to update.');
    await ref.update(changes);
    return reply({ updated: id, fields: Object.keys(changes) });
  });

  return server;
};

const plain = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export async function POST(request: Request) {
  if (!authorized(request)) return plain(401, { error: 'Unauthorized' });

  const type = request.headers.get('content-type')?.split(';')[0].trim() ?? '';
  if (type.startsWith('image/')) {
    if (!IMAGE_EXT[type]) return plain(415, { error: 'Unsupported image type' });
    const data = Buffer.from(await request.arrayBuffer());
    if (!data.length || data.length > MAX_BYTES) return plain(413, { error: 'Image must be between 1 byte and 4 MB' });
    return plain(200, { url: await store(data, type, new URL(request.url, 'http://localhost').searchParams.get('name') ?? 'cover') });
  }

  // Stateless: a fresh server per request, plain JSON answers
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await createServer().connect(transport);
  return transport.handleRequest(request);
}

export const GET = () => plain(405, { error: 'Method not allowed' });
export const DELETE = GET;
