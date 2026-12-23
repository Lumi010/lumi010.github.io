import { reminders, reminderCommand } from "./reminders.js";
import {
  Client,
  Events,
  GatewayIntentBits,
  SlashCommandBuilder,
  MessageFlags,
  escapeMarkdown,
} from "discord.js";
import { collect, stock, feeds } from "./sources.js";
import { openStore } from "./store.js";

function format(group) {
  const heading = "**" + group.source.toUpperCase() + "**";
  if (group.error) return heading + " · unavailable, retry later";
  return (
    heading +
    "\n" +
    (group.items
      .map((item) => escapeMarkdown(item.title) + " <" + item.url + ">")
      .join("\n") || "No matches")
  );
}

const footer = "Checked " + new Date().toISOString().slice(0, 10);
if (process.argv.includes("--preview")) {
  console.log(footer);
  for (const group of await collect(["OGDC"])) console.log(format(group));
} else {
  const { DISCORD_TOKEN, OWNER_ID } = process.env;
  if (!DISCORD_TOKEN || !/^\d{15,22}$/.test(OWNER_ID))
    throw Error("Set DISCORD_TOKEN and OWNER_ID");
  const deadlines = reminders("beacon.sqlite");
  const store = openStore("beacon.sqlite");
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
    allowedMentions: { parse: [] },
  });
  const command = new SlashCommandBuilder()
    .setName("beacon")
    .setDescription("Private briefing")
    .addStringOption((option) =>
      option
        .setName("view")
        .setDescription("Choose a feed")
        .setRequired(true)
        .addChoices(
          ...[...Object.keys(feeds), "watch", "add", "remove", "quote"].map(
            (value) => ({ name: value, value }),
          ),
        ),
    )
    .addStringOption((option) =>
      option
        .setName("ticker")
        .setDescription("PSX symbol for add, remove or quote"),
    );
  client.once(Events.ClientReady, async () => {
    await client.application.commands.create(command);
    await client.application.commands.create(reminderCommand);
    const pollDeadlines = () =>
      deadlines
        .tick(async (text) => {
          const owner = await client.users.fetch(OWNER_ID);
          await owner.send(text);
        })
        .catch((error) => console.warn("Reminder pending", error.name));
    void pollDeadlines();
    setInterval(pollDeadlines, 60000);
    console.log("Beacon connected");
    let busy = false;
    async function digest() {
      if (busy) return;
      busy = true;
      try {
        const owner = await client.users.fetch(OWNER_ID);
        for (const group of await collect(store.list())) {
          if (group.error) {
            console.warn(group.source, group.error);
            continue;
          }
          group.items = group.items.slice(0, 4).filter(store.fresh);
          if (!group.items.length) continue;
          await owner.send(
            format(group) + "\nRetrieved " + new Date().toISOString(),
          );
          store.sent(group.items);
        }
      } catch (error) {
        console.warn("Delivery failed", error.name);
      } finally {
        busy = false;
      }
    }
    await digest();
    setInterval(digest, 6 * 3600000);
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (
      !interaction.isChatInputCommand() ||
      !["beacon", "deadline"].includes(interaction.commandName)
    )
      return;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (interaction.user.id !== OWNER_ID)
      return interaction.editReply("Private bot.");
    if (interaction.commandName === "deadline")
      return interaction.editReply(deadlines.handle(interaction.options));
    const view = interaction.options.getString("view");
    const symbol =
      interaction.options.getString("ticker")?.trim().toUpperCase() || "";
    try {
      if (view === "watch")
        return await interaction.editReply(
          store.list().join(", ") || "No symbols yet.",
        );
      if (view === "remove")
        return await interaction.editReply(
          store.edit(symbol, true).join(", ") || "Watchlist empty.",
        );
      if (view === "add") {
        await stock(symbol);
        return await interaction.editReply(store.edit(symbol).join(", "));
      }
      const items =
        view === "quote" ? [await stock(symbol)] : await feeds[view]();
      const content = format({ source: view, items: items.slice(0, 5) });
      await interaction.editReply(
        content.slice(0, 1900) + "\nRetrieved " + new Date().toISOString(),
      );
    } catch {
      await interaction.editReply(
        "Check the symbol, watchlist size or feed availability.",
      );
    }
  });
  await client.login(DISCORD_TOKEN);
}
