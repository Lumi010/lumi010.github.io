# Beacon

A single-owner Discord bot for daily checks from Pakistan. Node 24, discord.js, SQLite. From the repository root run `npm ci`, then `npm run preview` for a live terminal briefing. Preview needs no Discord account and sends nothing. Run `node beacon/check.js` for feed health only.

## Connect a private instance

1. In the [Discord developer portal](https://discord.com/developers/applications) create an application and bot. Use Guild Install with bot and applications.commands scopes on a server you manage. Leave privileged intents disabled. Enable direct messages for that server.
2. Copy your own Discord user ID using Developer Mode. Set OWNER_ID and DISCORD_TOKEN in your local environment. Store any environment file outside the published site. For example, put two lines of the form NAME=value in a private file one directory above the checkout and run `node --env-file=../beacon.env beacon/main.js`.
3. Keep one instance running with a persistent working directory. Registering the global command may take time. Run `/beacon view:quote ticker:OGDC`, then `/beacon view:add ticker:OGDC`. Use watch to list tickers, remove to unsubscribe and hec, epic, steam or trends for one feed. Only the configured user can see answers. Delete the local beacon.sqlite file while stopped to clear history and subscriptions.
4. On startup and every six hours the owner receives changed items in DMs. The first four entries per feed are considered. Unchanged entries can reappear after seven days. Failed deliveries remain eligible on the next run.

## Sources and boundaries

- [Discord interactions](https://docs.discord.com/developers/interactions/overview) provide slash commands without reading chat history.
- [PSX](https://dps.psx.com.pk/company/OGDC) public snapshots and [HEC](https://www.hec.gov.pk/english/scholarshipsgrants/lao/pages/default.aspx) programme links depend on page structure. Verify deadlines and delayed prices on the linked pages. Retrieval time is in UTC.
- [Google Trends](https://trends.google.com/trending?geo=PK) shows Pakistan search topics. [GamerPower](https://www.gamerpower.com/api-read) supplies Epic game giveaways. [Steam](https://store.steampowered.com/search/?specials=1) featured specials use Pakistan as the requested region and a 50% threshold. Store data and region eligibility may change.
- Static previews contain sample text. Hosting the site alone does not connect a Discord account.

### Deadline reminders

Use `/deadline add label:University application when:2027-01-20 16:00` with a future date and 24-hour Pakistan time. The bot displays the due time in the viewer’s Discord time zone. Use `/deadline list` for the next eight entries or `/deadline remove id:1` to cancel. While running, the bot checks once per minute, sends alerts within 24 hours, within one hour and at the deadline. After downtime it sends only the latest applicable stage. Failed sends retry. Reminders live in the same local database as your watchlist. Completed records expire after a day.
