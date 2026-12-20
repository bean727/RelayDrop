// RelayDrop Discord interactions. No file storage, bot token, or gateway connection.
export const SITE = 'https://bean727.github.io/RelayDrop/';
const codePattern = /^relaydrop-[a-f0-9]{32}\.[a-f0-9]{48}$/;
const hex = (s, length) => typeof s === 'string' && s.length === length * 2 && /^[0-9a-f]+$/i.test(s) ? Uint8Array.from(s.match(/../g), x => parseInt(x, 16)) : null;
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export function transferLink(raw) {
  let code = String(raw ?? '').trim();
  try { const url = new URL(code); if (url.origin !== 'https://bean727.github.io' || url.pathname !== '/RelayDrop/' || url.search) return null; code = url.hash.replace(/^#receive=/, ''); } catch { code = code.replace(/^#?receive=/, ''); }
  return codePattern.test(code) ? `${SITE}#receive=${code}` : null;
}
function message(content, button, ephemeral = false) {
  return { type: 4, data: { content, flags: ephemeral ? 64 : 0, allowed_mentions: { parse: [] }, ...(button ? { components: [{ type: 1, components: [{ type: 2, style: 5, label: button.label, url: button.url }] }] } : {}) } };
}
export function respond(interaction) {
  if (interaction.type === 1) return { type: 1 };
  if (interaction.type !== 2) return message('Unsupported interaction.', null, true);
  const command = interaction.data?.name;
  const value = interaction.data?.options?.find(x => x.name === 'link')?.value;
  if (command === 'relaydrop') return message('Open RelayDrop to choose files and create a temporary transfer link. Keep your sending tab open. Use `/relay-share` to post a link in this chat.', { label: 'Open RelayDrop', url: SITE }, true);
  if (command === 'relay-receive' && !value) return message('Open RelayDrop, choose Receive, and paste your transfer link.', { label: 'Open RelayDrop', url: SITE }, true);
  if (command === 'relay-share' || command === 'relay-receive') {
    const url = transferLink(value);
    if (!url) return message('That is not a valid RelayDrop link or transfer code. Copy the link from a running RelayDrop share.', null, true);
    return message(command === 'relay-share' ? '📦 A RelayDrop file share is ready. Anyone who can see this message can access the share while the sender stays online. Preview files before downloading.' : 'Open this live share to preview and download files.', { label: 'Open file share', url }, command === 'relay-receive');
  }
  return message('Unknown RelayDrop command.', null, true);
}
export default { async fetch(request, env) {
  if (request.method === 'GET') return new Response('RelayDrop Discord endpoint', { headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const key = hex(env.DISCORD_PUBLIC_KEY, 32), signature = hex(request.headers.get('X-Signature-Ed25519'), 64), timestamp = request.headers.get('X-Signature-Timestamp');
  if (!key || !signature || !timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return new Response('Invalid signature', { status: 401 });
  const raw = await request.text();
  try {
    const publicKey = await crypto.subtle.importKey('raw', key, 'Ed25519', false, ['verify']);
    if (!await crypto.subtle.verify('Ed25519', publicKey, signature, new TextEncoder().encode(timestamp + raw))) return new Response('Invalid signature', { status: 401 });
  } catch { return new Response('Invalid signature', { status: 401 }); }
  try { const interaction = JSON.parse(raw); if (env.DISCORD_APPLICATION_ID && interaction.application_id !== env.DISCORD_APPLICATION_ID) return new Response('Invalid application', { status: 401 }); return json(respond(interaction)); } catch { return json({ error: 'Invalid interaction' }, 400); }
} };

