'use strict';

// FiveM server-log bridge.
//
// The bot runs on ephemeral hosts with no inbound port, so the game server
// never POSTs to the bot. Instead the bot provisions a Discord incoming
// webhook in the chosen log channel, and the FiveM resource posts embeds
// straight to that webhook. This module creates or reuses the webhook and can
// read the channel back for the /logs command.

let discordClient = null;
let logChannelId = null;

function setClient(client) {
  discordClient = client;
}

function setLogChannel(channelId) {
  logChannelId = String(channelId || '') || null;
}

function getLogChannelId() {
  return logChannelId || process.env.FIVEM_LOGS_CHANNEL_ID || null;
}

async function resolveChannel(input) {
  if (!discordClient) throw new Error('bot is not ready yet');
  const target = input ?? getLogChannelId();
  const channel =
    typeof target === 'string'
      ? await discordClient.channels.fetch(target).catch(() => null)
      : target;
  if (!channel || !channel.isTextBased?.() || channel.isDMBased?.()) {
    throw new Error('not a text channel');
  }
  return channel;
}

/**
 * Create or reuse an incoming webhook in the channel.
 * Returns the webhook URL to paste into the FiveM resource config.
 */
async function setupWebhook(input, name = 'FiveM Logs') {
  const channel = await resolveChannel(input);

  let hook = null;
  try {
    const hooks = await channel.fetchWebhooks();
    hook = [...hooks.values()].find((h) => h && h.url) || null;
  } catch {
    hook = null;
  }

  let created = false;
  if (!hook) {
    hook = await channel.createWebhook({
      name,
      avatar: discordClient.user?.displayAvatarURL?.({ size: 128 }),
      reason: 'FiveM server logs',
    });
    created = true;
  }

  logChannelId = channel.id;
  return {
    channelId: channel.id,
    channelName: channel.name,
    webhookId: hook.id,
    webhookName: hook.name,
    url: hook.url,
    created,
  };
}

/**
 * Recent log embeds in the channel, newest first. Optional category filters on
 * the embed footer the forwarder writes ("FiveM Logs - <category>").
 */
async function recent(input, { limit = 20, category = null } = {}) {
  const channel = await resolveChannel(input);
  const capped = Math.min(100, Math.max(1, Number(limit) || 20));
  const messages = await channel.messages.fetch({ limit: capped });

  const out = [];
  for (const m of messages.values()) {
    const embed = m.embeds?.[0];
    if (!embed) continue;
    const footer = embed.footer?.text || '';
    if (category && !footer.toLowerCase().includes(String(category).toLowerCase())) {
      continue;
    }
    const when = m.createdTimestamp
      ? new Date(m.createdTimestamp).toISOString().replace('T', ' ').slice(0, 19)
      : '';
    const body = (embed.description || '').replace(/\s*\n\s*/g, ' | ').slice(0, 180);
    out.push(`\`${when}\` **${embed.title || 'log'}** — ${body}`);
  }
  return out;
}

module.exports = {
  setClient,
  setLogChannel,
  getLogChannelId,
  setupWebhook,
  recent,
};
