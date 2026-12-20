# RelayDrop for Discord

User-installed slash commands for direct messages, group messages, and servers. Files and previews still transfer through RelayDrop in your browser, not Discord or the Worker. No passive message-reading, Discord file upload, or user-token automation.

## One-time installation (Windows)

1. Open https://discord.com/developers/applications, sign in, and create an application named RelayDrop.
2. In **Installation**, turn on **User Install**. In Default Install Settings, select `applications.commands` under User Install. Guild Install is optional and not needed for these commands.
3. In General Information, copy the Application ID and Public Key. Open the Bot tab and generate/copy the bot token privately. Never share that token or commit it.
4. From this directory run `powershell -ExecutionPolicy Bypass -File .\setup.ps1` (only bypasses script policy for that PowerShell process). Requires Node.js 20+ and a Cloudflare account. Sign in to Cloudflare when prompted; choose the free Workers plan if offered. If you already have a Worker named relaydrop-discord, rename `name` in wrangler.toml first unless you intend to update it.
5. Paste the deployed Worker HTTPS URL into Discord's General Information > **Interactions Endpoint URL** and save. When accepted, continue the script. Paste the bot token only into its hidden prompt.
6. Open the installation link printed by the script, add the app to your account, and try `/relaydrop` in a DM or group chat. Global commands can take a little time to appear.

## Use

- `/relaydrop` opens the file-sharing website privately. Choose files and start sharing.
- `/relay-share link:<transfer link>` posts a clickable share in the current chat. Everyone who can see that message can access the selected files while the sender is online. Only share with intended recipients.
- `/relay-receive link:<transfer link>` opens a share privately. The link option is optional and without it the command opens the homepage.

The receiver can preview files and download them in a browser. Keep the sender tab open. The app uses no storage and the Worker needs only the Discord public verification key and application ID; the bot token is used once for registration and not stored by the Worker. Commands are explicitly user-installed and enabled for private channels. These are link-based commands, not an embedded Discord Activity.

Tests: `node test.mjs`.

