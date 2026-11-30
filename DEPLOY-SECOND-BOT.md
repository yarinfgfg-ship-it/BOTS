# Deploy a second bot (same code, separate Discord identity)

Use this when you want a separate bot account for another server or client.
The codebase already supports many guilds in one bot; a second bot is only needed
for a separate name, avatar, or token.

## 1. Create the second Discord application

1. Open Discord Developer Portal → Applications → New Application.
2. Name it (for example `North District RP Bot 2`).
3. Bot tab → Add Bot → copy the token into a safe place. Never put it in Git.
4. Copy the Application (client) ID.

## 2. Deploy a second Render service from the same repo

1. Render → New → Web Service.
2. Connect the same repository: `yarinfgfg-ship-it/BOTS`.
3. Branch: `main`.
4. Runtime: Docker (uses the repo `Dockerfile`).
5. Environment variables (same keys as `.env.example`):
   - `DISCORD_TOKEN` = second bot token
   - `CLIENT_SECRET` = optional, only for OAuth verification
   - `AUTO_DEPLOY_COMMANDS` = `true`
   - `DATA_DIR` = `/app/data`
   - `ENABLE_MEMBERS_INTENT` = `true` if you use welcome messages
6. Deploy. Verify:
   - `/health` → `ok`
   - `/version` → current marker

## 3. Invite the second bot

Use the OAuth2 URL with the second client ID:

https://discord.com/oauth2/authorize?client_id=SECOND_CLIENT_ID&permissions=268823632&scope=bot%20applications.commands

## 4. Set up the new server

In the target Discord server run:

- `/ticket-setup`
- `/status-setup`
- `/verify-setup` if needed
- `/ticket-roles` for staff command access

The second service keeps its own `server-status.json`, `guildConfig`, and ticket
state in its own Render volume, so it does not affect the first bot.

## 5. Keep it awake 24/7

The workflows in `.github/workflows/` are hard-coded to the first Render URL.
For the second service, duplicate one workflow file and replace
`https://bots-xinz.onrender.com` with the second service URL.
