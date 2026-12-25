# Run in a private local PowerShell window. Credentials never go into command arguments.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$cli = Join-Path (Split-Path (Get-Command vercel).Source) 'node_modules/vercel/dist/vc.js'
if (!(Test-Path -LiteralPath $cli)) { throw 'Vercel CLI is required.' }
$project = node $cli api /v9/projects/autoparts.com 2>$null | ConvertFrom-Json
if (!$project.id -or $project.name -ne 'autoparts.com') { throw 'Check Vercel access.' }
if ($project.env.key -contains 'ADMIN_TOTP_SECRET' -or $project.env.key -contains 'ADMIN_PASSWORD_HASH') {
  throw 'Already configured or incomplete setup. Review production secret names first.'
}
$env:VERCEL_PROJECT_ID = $project.id
$env:VERCEL_ORG_ID = $project.accountId
$env:AUTOPARTS_CLI = $cli
$env:AUTOPARTS_DEPLOYMENT = $project.targets.production.id
try {
  $password = Read-Host 'Choose an admin password (at least 16 characters)' -AsSecureString
  $repeat = Read-Host 'Confirm password' -AsSecureString
  $plain = [Net.NetworkCredential]::new('', $password).Password
  if ($plain.Length -lt 16 -or $plain.Length -gt 1024 -or
      $plain -cne [Net.NetworkCredential]::new('', $repeat).Password) { throw 'Password check failed.' }
  $env:AUTOPARTS_NEW_PASSWORD = $plain
  $plain = $null
  node scripts/enroll-admin.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Enrollment was not completed.' }
} finally {
  $env:AUTOPARTS_NEW_PASSWORD = $null
  $env:AUTOPARTS_CLI = $null
  $env:AUTOPARTS_DEPLOYMENT = $null
  $env:VERCEL_PROJECT_ID = $null
  $env:VERCEL_ORG_ID = $null
  $plain = $null
  $password.Dispose()
  $repeat.Dispose()
}
