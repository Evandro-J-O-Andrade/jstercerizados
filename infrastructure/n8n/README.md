# n8n Community Edition — J&S Empregos LTDA

Self-hosted Community Edition only; no n8n Cloud, trial, or paid n8n service.
The editor must bind to `127.0.0.1:5678` and remain inaccessible from the LAN
and internet.

## Requirements and status

- Future Docker Compose option: official image `3.4.4` in a named volume.
- Node/npm option for this Windows host: Node `24.18.0`, npm package `2.50.7`.
- The official npm installation documentation states that n8n 3.x and later
  aren't published to npm; the npm route therefore uses the 2.x release line.
- The Compose and npm runtimes use separate databases. Do not start both as
  concurrent instances; moving between them requires a deliberate data and
  encryption-key migration.

## Current runtime status

As of 2026-12-06, Docker is not installed and Compose has not been started.
The earlier Copilot `npm exec` attempts were stopped before completion. A
subsequent read-only audit found `C:\n8n\node_modules\n8n` and an active Node
process whose command matches an install in `C:\n8n`. The package
`package.json` and `node_modules\.bin\n8n.cmd` are not present yet, so the
installed version cannot be verified or started. Do not run another install
or terminate that active process.

There is no listener on port 5678. The only npm debug log found in the default
cache was empty. No `%USERPROFILE%\.n8n` data folder or API key was found. The
Google News RSS workflow is prepared but inactive and has not been imported or
executed. The previous detached start request timed out before returning a
process ID and did not leave an n8n listener.

After the active `C:\n8n` installation finishes, verify its package version
and CLI shim before starting it. The Copilot attempts did not modify J&S
application code, Supabase, or the prepared Compose configuration.

Version and security review performed 2026-12-06: the official Docker release
`3.4.4` includes the expression sandbox fix. The npm release `2.50.7` includes
the reviewed high-severity fixes for expression sandbox escape (fixed from
`2.49.2`), deprecated code-node execution (fixed from `2.43.3`), and custom
instance-role owner takeover (fixed from `2.48.3`). Recheck advisories before
upgrading.

References: [npm install](https://docs.n8n.io/deploy/host-n8n/install-options/install-with-npm/),
[Docker Compose install](https://docs.n8n.io/deploy/host-n8n/install-options/install-using-docker-compose/),
[release 3.4.4](https://github.com/n8n-io/n8n/releases/tag/n8n%403.4.4),
[release 2.50.7](https://github.com/n8n-io/n8n/releases/tag/n8n%402.50.7),
[security advisories](https://github.com/n8n-io/n8n/security/advisories),
[Sustainable Use License](https://github.com/n8n-io/n8n/blob/master/LICENSE.md),
[Docker Desktop terms](https://docs.docker.com/desktop/setup/install/windows-install/).

## Existing Node.js installation in `C:\n8n`

Do not install or run `npm exec` while an installation in `C:\n8n` is active.
After the current install completes and the CLI shim exists, verify its
version and start that existing copy from PowerShell:

```powershell
$env:N8N_LISTEN_ADDRESS = '127.0.0.1'
$env:N8N_HOST = 'localhost'
$env:N8N_PORT = '5678'
$env:N8N_PROTOCOL = 'http'
$env:N8N_USER_FOLDER = $env:USERPROFILE
$env:GENERIC_TIMEZONE = 'America/Sao_Paulo'
$env:TZ = 'America/Sao_Paulo'
$env:N8N_BLOCK_ENV_ACCESS_IN_NODE = 'true'
$env:N8N_BLOCK_FILE_ACCESS_TO_N8N_FILES = 'true'
$env:N8N_DIAGNOSTICS_ENABLED = 'false'
$env:N8N_VERSION_NOTIFICATIONS_ENABLED = 'false'
$env:EXECUTIONS_DATA_PRUNE = 'true'
$env:EXECUTIONS_DATA_MAX_AGE = '168'
$env:EXECUTIONS_DATA_PRUNE_MAX_COUNT = '1000'
& 'C:\n8n\node_modules\.bin\n8n.cmd' --version
& 'C:\n8n\node_modules\.bin\n8n.cmd' start
```

n8n creates its SQLite data and encryption key in the user's n8n data folder
on first successful start. Preserve that folder and key. Create the initial
owner account in the local UI, then create an API key in **Settings → n8n API**.
Never put that API key in frontend code or expose it to the public site; any
future use must be through an authorized backend. The local API is
`http://127.0.0.1:5678/api/v1`.

## First start

This section is for a future Docker Compose migration only.

From this directory, copy `.env.example` to `.env`. Generate a random
32-byte key and write it into `.env` without printing it:

```powershell
Copy-Item .env.example .env
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
$rng.Dispose()
$content = Get-Content .env
$content = $content | ForEach-Object {
  if ($_ -match '^N8N_ENCRYPTION_KEY=') { "N8N_ENCRYPTION_KEY=$key" } else { $_ }
}
$encoding = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllLines((Join-Path (Get-Location) '.env'), [string[]]$content, $encoding)
```

Keep `.env` private and backed up securely. The encryption key must remain
unchanged: losing or replacing it prevents n8n from decrypting saved
credentials. `.env` is ignored by Git.

Start and inspect the service:

```powershell
docker compose up -d
docker compose ps
Invoke-WebRequest http://127.0.0.1:5678/healthz
```

Open `http://localhost:5678` and create the initial owner account in the UI.
Do not expose port 5678 or enable a public tunnel.

## Import the Google News RSS workflow

In the n8n UI, choose **Workflows → Import from File** and select
`workflows/google-news-rss.json`. Review the search terms and poll time, then
activate it. The feed uses no Google API key or OAuth credential. Each poll
emits matching RSS items into n8n execution history; it does not write business
data to Supabase or external services.

## Operations

```powershell
docker compose logs --tail 100 n8n
docker compose stop
docker compose start
docker compose down
```

`docker compose down` preserves the named `n8n_data` volume. Do not use
`docker compose down -v` unless you intend to delete local workflows and
credentials.

## Security and licensing

- The image is pinned to a stable version; review official n8n security
  advisories before upgrades.
- The Compose port binding is loopback-only. n8n user management still
  requires its initial owner account.
- Credentials are encrypted with the private, persistent `N8N_ENCRYPTION_KEY`.
- Execution history is pruned after 7 days and capped at 1,000 records.
- Community Edition's Sustainable Use License permits internal business use;
  it does not authorize offering the n8n editor/workflow-building as a service
  to customers. Confirm licensing before any customer-facing access.
- Docker Desktop has separate commercial-use terms. Check its current
  eligibility requirements before installing it; this project does not assume
  the organization qualifies for no-cost commercial use.
- Google OAuth credentials are not copied into this configuration. RSS needs
  none; set up separate n8n OAuth credentials only for later integrations
  where required and authorized.
