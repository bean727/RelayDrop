// Run only on your own machine. Never put the token in GitHub or chat.
const id = process.env.DISCORD_APPLICATION_ID;
const token = process.env.DISCORD_BOT_TOKEN;
if (!/^\d{17,22}$/.test(id ?? '') || !token) throw new Error('Set DISCORD_APPLICATION_ID and DISCORD_BOT_TOKEN in your local process environment.');
const link = (required) => ({ type: 3, name: 'link', description: 'RelayDrop transfer link or code', required, max_length: 400 });
const contexts = { type: 1, integration_types: [1], contexts: [0, 1, 2] };
const commands = [
  { ...contexts, name: 'relaydrop', description: 'Open RelayDrop to create a file share' },
  { ...contexts, name: 'relay-share', description: 'Post your RelayDrop file share in this chat', options: [link(true)] },
  { ...contexts, name: 'relay-receive', description: 'Open a shared file link privately', options: [link(false)] }
];
for (const cmd of commands) {
  const response = await fetch(`https://discord.com/api/v10/applications/${id}/commands`, { method: 'POST', headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!response.ok) throw new Error(`Registration of /${cmd.name} failed: ${response.status} ${await response.text()}`);
  console.log(`Registered /${cmd.name}`);
}
console.log(`Install: https://discord.com/oauth2/authorize?client_id=${id}&scope=applications.commands&integration_type=1`);

