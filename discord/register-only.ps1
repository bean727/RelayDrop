$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:DISCORD_APPLICATION_ID='1584081946173243494'
$secret=Read-Host 'Paste the RelayDrop BOT token (hidden)' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $env:DISCORD_BOT_TOKEN=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  node register.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Command registration failed.' }
} finally {
  Remove-Item Env:DISCORD_BOT_TOKEN -ErrorAction SilentlyContinue
  Remove-Item Env:DISCORD_APPLICATION_ID -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}

