$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:DISCORD_APPLICATION_ID = Read-Host 'Discord application ID (General Information)'
$publicKey = Read-Host 'Discord public key (General Information)'
if ($env:DISCORD_APPLICATION_ID -notmatch '^\d{17,22}$' -or $publicKey -notmatch '^[0-9a-fA-F]{64}$') { throw 'Invalid application ID or public key.' }
Write-Host 'Sign in to Cloudflare in your browser if prompted.'
npx --yes wrangler deploy --var "DISCORD_PUBLIC_KEY:$publicKey" --var "DISCORD_APPLICATION_ID:$env:DISCORD_APPLICATION_ID"
if ($LASTEXITCODE -ne 0) { throw 'Cloudflare deployment failed.' }
Write-Host 'Copy the Worker HTTPS URL shown above to Discord > General Information > Interactions Endpoint URL and save.'
Read-Host 'Press Enter after Discord accepts the endpoint'
$secure = Read-Host 'Discord bot token (from Bot tab; hidden)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:DISCORD_BOT_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  node register.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Discord command registration failed.' }
} finally {
  Remove-Item Env:DISCORD_BOT_TOKEN -ErrorAction SilentlyContinue
  Remove-Item Env:DISCORD_APPLICATION_ID -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}

