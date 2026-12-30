'use strict';

// 典獄長 — 提供所有魔女（機器人）的使用說明。
// /guide [角色]：私下查看說明（可用選單切換）
// /guide-panel：管理員在頻道放一個公開的說明面板，大家選了只有自己看得到
// /chat-toggle（聊天開關）：機器人擁有者專用，決定哪些伺服器開放魔女聊天
// /spoiler-mode（劇透模式）：機器人擁有者專用，決定哪些伺服器或頻道的魔女（和雪莉）知道全部人的魔法
// /chat-limit（聊天上限）：機器人擁有者專用，設定個別伺服器每天可以跟魔女聊幾句、雪莉自己的句數（分開算），
//   以及魔女的分段補充（每天的句數分成幾段，一段用完過幾小時補下一段，最後一段用完就等隔天；雪莉不分段）

require('dotenv').config();
// 魔女聊天的共用設定（Gemini 金鑰、擁有者 ID、Redis 位址等）放在另一個檔案，.env 的 WITCH_CHAT_ENV 指向它
if (process.env.WITCH_CHAT_ENV) require('dotenv').config({ path: process.env.WITCH_CHAT_ENV });
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
  ChannelType,
  ActivityType,
  InteractionContextType,
} = require('discord.js');
const { GUIDES, ORDER } = require('./guides');

const EPHEMERAL = MessageFlags.Ephemeral;
const BROWSE_ID = 'warden:browse'; // 私人瀏覽：選了就更新同一則訊息
const PANEL_ID = 'warden:panel'; // 公開面板：選了就私下回覆，不動面板
const OVERVIEW = 'overview';

const INTRO =
  '那個……這是牢屋敷裡各位魔女的工作分配表。\n' +
  '誰負責什麼、該怎麼使用……請從下面的名冊挑一位查看。我還有別的工作，麻煩您自己看完。';
const FOOTERS = [
  '規則就是規則……請照著說明使用。',
  '看完了嗎……那我回去工作了。',
  '有問題的話……那個……請先把說明看完。',
  '請不要增加我的工作量……拜託了。',
  '……今天也是加班呢。',
  '順帶一提……請不要摸我。',
];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const { createWitchChat, parseRefill, quotaStatus, refillText, quotaText } = require('./lib/witchChat');
const { login } = require('./lib/login');

// 魔女聊天：有填 Gemini 金鑰才要求 GuildMessages＋MessageContent（被 @ 或回覆時讀對話）
const chatOn = Boolean(process.env.GEMINI_CHAT_API_KEY);
const client = new Client({ intents: [GatewayIntentBits.Guilds, ...(chatOn ? [GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] : [])] });
const chat = createWitchChat(client, { dir: __dirname });

// --- 頭像快取（說明卡片的縮圖用該魔女自己的頭像）------------------------------

const avatarCache = new Map();
async function avatarOf(userId) {
  if (!userId) return null;
  if (avatarCache.has(userId)) return avatarCache.get(userId);
  const user = await client.users.fetch(userId).catch(() => null);
  const url = user ? user.displayAvatarURL({ size: 256 }) : null;
  avatarCache.set(userId, url);
  return url;
}

// --- 卡片 -----------------------------------------------------------------------

function idOf(key) {
  return GUIDES[key].id || client.user.id;
}

async function guideEmbed(key) {
  const g = GUIDES[key];
  const embed = new EmbedBuilder()
    .setColor(g.color)
    .setTitle(`${g.emoji} ${g.name}｜${g.role}`)
    .setDescription(`<@${idOf(key)}>　${g.summary}`)
    .addFields(g.sections.map((s) => ({ name: s.name, value: s.value })))
    .setFooter({ text: `典獄長：${pick(FOOTERS)}` });
  const avatar = await avatarOf(idOf(key));
  if (avatar) embed.setThumbnail(avatar);
  return embed;
}

async function overviewEmbed() {
  const lines = ORDER.map((key) => {
    const g = GUIDES[key];
    return `${g.emoji} **${g.name}**（<@${idOf(key)}>）— ${g.role}`;
  });
  const embed = new EmbedBuilder()
    .setColor(0x2c2c2c)
    .setTitle('📜 典獄長的魔女名冊')
    .setDescription(`${INTRO}\n\n${lines.join('\n')}`)
    .setFooter({ text: '標示「管理員設定」的指令，一般成員看不到也用不了。' });
  const avatar = await avatarOf(client.user.id);
  if (avatar) embed.setThumbnail(avatar);
  return embed;
}

function selectRow(customId, current) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder('選一位魔女查看使用說明……')
    .addOptions(
      ...(customId === BROWSE_ID
        ? [{ label: '名冊總覽', value: OVERVIEW, emoji: '📜', default: current === OVERVIEW }]
        : []),
      ...ORDER.map((key) => {
        const g = GUIDES[key];
        return {
          label: g.name,
          description: g.role,
          value: key,
          emoji: g.emoji,
          default: key === current,
        };
      })
    );
  return new ActionRowBuilder().addComponents(menu);
}

async function browseView(key) {
  const embed = key === OVERVIEW ? await overviewEmbed() : await guideEmbed(key);
  return { embeds: [embed], components: [selectRow(BROWSE_ID, key)] };
}

// --- 斜線指令 -------------------------------------------------------------------

const commands = [
  new SlashCommandBuilder()
    .setName('guide')
    .setNameLocalizations({ 'zh-TW': '說明', 'zh-CN': '说明' })
    .setDescription('典獄長告訴你每一位魔女（機器人）的使用方法')
    .addStringOption((o) =>
      o
        .setName('角色')
        .setDescription('要看哪一位的說明（不填就列出全部）')
        .addChoices(
          ...ORDER.map((key) => ({
            name: `${GUIDES[key].name}｜${GUIDES[key].role}`,
            value: key,
          }))
        )
    ),
  new SlashCommandBuilder()
    .setName('guide-panel')
    .setNameLocalizations({ 'zh-TW': '說明面板', 'zh-CN': '说明面板' })
    .setDescription('在這個頻道放一個魔女說明面板（僅限管理員）')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder()
    .setName('chat-toggle')
    .setNameLocalizations({ 'zh-TW': '聊天開關', 'zh-CN': '聊天开关' })
    .setDescription('決定哪些伺服器開放魔女聊天（僅限機器人擁有者）')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o
        .setName('動作')
        .setDescription('開啟、關閉，或查看目前開放的伺服器')
        .setRequired(true)
        .addChoices(
          { name: '開啟', value: 'on' },
          { name: '關閉', value: 'off' },
          { name: '清單', value: 'list' }
        )
    )
    .addStringOption((o) =>
      o.setName('伺服器id').setDescription('要設定哪個伺服器（不填就是這個伺服器）')
    ),
  new SlashCommandBuilder()
    .setName('spoiler-mode')
    .setNameLocalizations({ 'zh-TW': '劇透模式', 'zh-CN': '剧透模式' })
    .setDescription('開啟後，魔女們和雪莉會知道全部人的魔法（整個伺服器或單一頻道，僅限機器人擁有者）')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o
        .setName('動作')
        .setDescription('開啟、關閉，或查看目前開啟劇透模式的伺服器和頻道')
        .setRequired(true)
        .addChoices(
          { name: '開啟', value: 'on' },
          { name: '關閉', value: 'off' },
          { name: '清單', value: 'list' }
        )
    )
    .addChannelOption((o) =>
      o.setName('頻道').setDescription('只開關這個頻道（選分類＝底下的頻道都算；討論串跟著上層頻道）。不選就是整個伺服器')
    )
    .addStringOption((o) =>
      o.setName('伺服器id').setDescription('要設定哪個伺服器（不填就是這個伺服器；選了頻道就不用填）')
    ),
  new SlashCommandBuilder()
    .setName('chat-limit')
    .setNameLocalizations({ 'zh-TW': '聊天上限', 'zh-CN': '聊天上限' })
    .setDescription('設定每個伺服器每天可以跟魔女聊幾句、要不要分段補充（僅限機器人擁有者）')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o
        .setName('動作')
        .setDescription('設定魔女或雪莉的句數、魔女的分段重置、恢復預設，或查看各伺服器的上限')
        .setRequired(true)
        .addChoices(
          { name: '設定', value: 'set' },
          { name: '恢復預設', value: 'reset' },
          { name: '雪莉上限', value: 'sherry-set' },
          { name: '雪莉不限', value: 'sherry-reset' },
          { name: '分段重置', value: 'period' },
          { name: '清單', value: 'list' }
        )
    )
    .addIntegerOption((o) =>
      o.setName('句數').setDescription('每天最多幾句（魔女是所有魔女加起來，雪莉另外算）').setMinValue(1).setMaxValue(100000)
    )
    .addIntegerOption((o) =>
      o.setName('次數').setDescription('「分段重置」用：魔女一天補幾次（0＝不分段，每天一次給完）').setMinValue(0).setMaxValue(23)
    )
    .addIntegerOption((o) =>
      o.setName('小時').setDescription('「分段重置」用：一段用完之後過幾小時補下一段').setMinValue(1).setMaxValue(24)
    )
    .addStringOption((o) =>
      o.setName('伺服器id').setDescription('要設定哪個伺服器（不填就是這個伺服器）')
    ),
];

async function registerCommands() {
  try {
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
      body: commands.map((c) => c.toJSON()),
    });
    console.log('已註冊斜線指令：/guide /guide-panel /chat-toggle /spoiler-mode /chat-limit');
  } catch (err) {
    console.error('註冊指令失敗：', err.message);
  }
}

async function handleGuide(interaction) {
  const key = interaction.options.getString('角色') || OVERVIEW;
  await interaction.deferReply({ flags: EPHEMERAL });
  await interaction.editReply(await browseView(key));
}

async function handlePanel(interaction) {
  const channel = interaction.channel;
  const me = interaction.guild?.members.me;
  const perms = channel && me ? channel.permissionsFor(me) : null;
  if (!perms?.has(['ViewChannel', 'SendMessages', 'EmbedLinks'])) {
    return interaction.reply({
      content: '那個……我在這個頻道沒有「檢視頻道、發送訊息、嵌入連結」的權限，貼不了面板……麻煩您調整一下。',
      flags: EPHEMERAL,
    });
  }
  await interaction.deferReply({ flags: EPHEMERAL });
  await channel.send({ embeds: [await overviewEmbed()], components: [selectRow(PANEL_ID, null)] });
  await interaction.editReply('面板貼好了……之後想知道魔女怎麼用的人，請他們自己來看。這樣我也比較輕鬆。');
}

async function handleSelect(interaction) {
  const key = interaction.values[0];
  if (key !== OVERVIEW && !GUIDES[key]) {
    return interaction.reply({ content: '名冊上……沒有這一位呢。', flags: EPHEMERAL });
  }
  if (interaction.customId === BROWSE_ID) {
    await interaction.deferUpdate();
    return interaction.editReply(await browseView(key));
  }
  // 公開面板：私下回覆一份可切換的說明，面板本身保持原樣
  await interaction.deferReply({ flags: EPHEMERAL });
  return interaction.editReply(await browseView(key));
}

// --- 聊天開關（魔女聊天的白名單存在 Redis 的 wc:guilds）-------------------------

const CHAT_GUILDS_KEY = 'wc:guilds';
let chatRedis = null;
async function chatStore() {
  const url = process.env.WITCH_CHAT_REDIS_URL;
  if (!url) return null;
  if (!chatRedis) {
    const { createClient } = require('redis');
    const c = createClient({ url });
    c.on('error', (e) => console.error('[chat] Redis 錯誤：', e.message));
    chatRedis = c.connect().then(() => c);
    chatRedis.catch(() => { chatRedis = null; });
  }
  return chatRedis;
}

// 個別伺服器的每日上限存在 Redis 的 wc:caps（伺服器 ID → 句數），沒設定的用 WITCH_CHAT_DAILY_CAP
const CHAT_CAPS_KEY = 'wc:caps';
// 雪莉自己的每日上限（wc:sherry-caps，伺服器 ID → 句數；計數在 wc:sn:<日期>:<伺服器>，跟魔女分開，不分段）。
// 沒設定的伺服器雪莉不受限制。雪莉那邊每則訊息會讀（快取 30 秒）
const SHERRY_CAPS_KEY = 'wc:sherry-caps';
const defaultCap = () => Number(process.env.WITCH_CHAT_DAILY_CAP || 100);
async function capOf(redis, guildId) {
  const v = Number(await redis.hGet(CHAT_CAPS_KEY, guildId));
  return Number.isFinite(v) && v > 0 ? v : defaultCap();
}
// 魔女的分段補充存在 wc:refill（伺服器 ID →「小時:次數」），沒設定的用 WITCH_CHAT_RESET_HOURS／WITCH_CHAT_RESETS。
// 每天的句數平均分成（次數＋1）段，一段用完後過幾小時補下一段，最後一段用完就等隔天。今天的進度在 wc:q:<日期>:<伺服器>
const CHAT_REFILL_KEY = 'wc:refill';
const defaultRefill = () => parseRefill(`${process.env.WITCH_CHAT_RESET_HOURS || 3}:${process.env.WITCH_CHAT_RESETS || 0}`);
async function refillOf(redis, guildId) {
  const v = await redis.hGet(CHAT_REFILL_KEY, guildId);
  return v ? parseRefill(v) : defaultRefill();
}
function taipeiDate() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(new Date());
}
async function witchQuota(redis, guildId, daily, refill) {
  return quotaStatus(await redis.hGetAll(`wc:q:${taipeiDate()}:${guildId}`), daily, refill);
}
async function sherryUsed(redis, guildId) {
  return Number(await redis.get(`wc:sn:${taipeiDate()}:${guildId}`)) || 0;
}

async function handleChatToggle(interaction) {
  const ownerId = process.env.WITCH_CHAT_OWNER_ID;
  if (!ownerId || interaction.user.id !== ownerId) {
    return interaction.reply({
      content: '那個……這個開關只有管理魔女們的人能碰。請不要增加我的工作量。',
      flags: EPHEMERAL,
    });
  }
  const redis = await chatStore();
  if (!redis) {
    return interaction.reply({ content: '……聊天功能的設定（WITCH_CHAT_REDIS_URL）沒有填，我沒辦法記錄。', flags: EPHEMERAL });
  }
  const action = interaction.options.getString('動作');
  const nameOf = (id) => client.guilds.cache.get(id)?.name || '（我不在這個伺服器，看不到名字）';

  if (action === 'list') {
    const ids = await redis.sMembers(CHAT_GUILDS_KEY);
    if (!ids.length) {
      return interaction.reply({ content: '目前……沒有任何伺服器開放聊天。', flags: EPHEMERAL });
    }
    const lines = [];
    for (const id of ids) {
      const st = await witchQuota(redis, id, await capOf(redis, id), await refillOf(redis, id));
      lines.push(`・${nameOf(id)}（${id}）${quotaText(st)}`);
    }
    return interaction.reply({
      content: `開放聊天的伺服器，一共 ${ids.length} 個：\n${lines.join('\n')}`,
      flags: EPHEMERAL,
    });
  }

  const guildId = (interaction.options.getString('伺服器id') || interaction.guildId || '').trim();
  if (!/^\d{17,20}$/.test(guildId)) {
    return interaction.reply({ content: '那個……伺服器 ID 應該是一串 17～20 位的數字。', flags: EPHEMERAL });
  }
  if (action === 'on') {
    const added = await redis.sAdd(CHAT_GUILDS_KEY, guildId);
    return interaction.reply({
      content: added
        ? `……登記好了。「${nameOf(guildId)}」開放魔女聊天了（${refillText(await capOf(redis, guildId), await refillOf(redis, guildId))}，要改用 /聊天上限）。`
        : `「${nameOf(guildId)}」本來就已經開放了。`,
      flags: EPHEMERAL,
    });
  }
  const removed = await redis.sRem(CHAT_GUILDS_KEY, guildId);
  return interaction.reply({
    content: removed
      ? `……好的，「${nameOf(guildId)}」的魔女聊天關掉了。這樣我也輕鬆一點。`
      : `「${nameOf(guildId)}」本來就沒有開放。`,
    flags: EPHEMERAL,
  });
}

// --- 劇透模式（開啟的伺服器存在 Redis 的 wc:spoiler、頻道存在 wc:spoiler-ch，魔女聊天和雪莉都會讀）---------
// 頻道：頻道本身、討論串的上層頻道、頻道所在的分類有開，就算劇透模式

const SPOILER_GUILDS_KEY = 'wc:spoiler';
const SPOILER_CHANNELS_KEY = 'wc:spoiler-ch';

async function handleSpoilerMode(interaction) {
  const ownerId = process.env.WITCH_CHAT_OWNER_ID;
  if (!ownerId || interaction.user.id !== ownerId) {
    return interaction.reply({
      content: '那個……劇透模式只有管理魔女們的人能切換。我不想為這種事加班。',
      flags: EPHEMERAL,
    });
  }
  const redis = await chatStore();
  if (!redis) {
    return interaction.reply({ content: '……聊天功能的設定（WITCH_CHAT_REDIS_URL）沒有填，我沒辦法記錄。', flags: EPHEMERAL });
  }
  const action = interaction.options.getString('動作');
  const nameOf = (id) => client.guilds.cache.get(id)?.name || '（我不在這個伺服器，看不到名字）';

  if (action === 'list') {
    const ids = await redis.sMembers(SPOILER_GUILDS_KEY);
    const chIds = await redis.sMembers(SPOILER_CHANNELS_KEY);
    const chName = (id) => {
      const ch = client.channels.cache.get(id);
      if (!ch) return `（我看不到這個頻道）${id}`;
      return `${ch.type === ChannelType.GuildCategory ? `分類「${ch.name}」` : `<#${id}>`}（${ch.guild?.name || '？'}）`;
    };
    const parts = [];
    if (ids.length) parts.push(`開啟劇透模式的伺服器，一共 ${ids.length} 個：\n${ids.map((id) => `・${nameOf(id)}（${id}）`).join('\n')}`);
    if (chIds.length) parts.push(`只開了頻道的，一共 ${chIds.length} 個：\n${chIds.map((id) => `・${chName(id)}`).join('\n')}`);
    return interaction.reply({
      content: parts.length
        ? `${parts.join('\n\n')}\n其他地方都是一般模式（只知道公開的五個魔法）。`
        : '目前……沒有任何伺服器或頻道開啟劇透模式。大家都只知道公開的五個魔法。',
      flags: EPHEMERAL,
    });
  }

  const channel = interaction.options.getChannel('頻道');
  if (channel) {
    const where = channel.type === ChannelType.GuildCategory ? `分類「${channel.name}」底下的頻道` : `<#${channel.id}>`;
    if (action === 'on') {
      const added = await redis.sAdd(SPOILER_CHANNELS_KEY, channel.id);
      const whole = await redis.sIsMember(SPOILER_GUILDS_KEY, interaction.guildId);
      return interaction.reply({
        content: (added
          ? `……登記好了。${where}開啟劇透模式，魔女們和雪莉在那裡會知道全部人的魔法（被問到才說），月代雪也只會在劇透模式的地方說話。大約 30 秒內生效。`
          : `${where}本來就是劇透模式。`) + (whole ? '\n（不過這個伺服器本來就整個開著劇透模式。）' : ''),
        flags: EPHEMERAL,
      });
    }
    const removed = await redis.sRem(SPOILER_CHANNELS_KEY, channel.id);
    return interaction.reply({
      content: removed
        ? `……好的，${where}關掉劇透模式了。`
        : `${where}本來就沒有單獨開劇透模式。` + ((await redis.sIsMember(SPOILER_GUILDS_KEY, interaction.guildId)) ? '\n（是整個伺服器開著，要關的話不要選頻道。）' : ''),
      flags: EPHEMERAL,
    });
  }

  const guildId = (interaction.options.getString('伺服器id') || interaction.guildId || '').trim();
  if (!/^\d{17,20}$/.test(guildId)) {
    return interaction.reply({ content: '那個……伺服器 ID 應該是一串 17～20 位的數字。', flags: EPHEMERAL });
  }
  if (action === 'on') {
    const added = await redis.sAdd(SPOILER_GUILDS_KEY, guildId);
    return interaction.reply({
      content: added
        ? `……登記好了。「${nameOf(guildId)}」開啟劇透模式，魔女們和雪莉會知道全部人的魔法（被問到才說）。大約 30 秒內生效。`
        : `「${nameOf(guildId)}」本來就是劇透模式。`,
      flags: EPHEMERAL,
    });
  }
  const removed = await redis.sRem(SPOILER_GUILDS_KEY, guildId);
  return interaction.reply({
    content: removed
      ? `……好的，「${nameOf(guildId)}」關掉劇透模式了。之後大家只知道公開的五個魔法。`
      : `「${nameOf(guildId)}」本來就沒有開劇透模式。`,
    flags: EPHEMERAL,
  });
}

// --- 聊天上限（個別伺服器每天可以聊幾句、分段補充，存在 Redis 的 wc:caps／wc:refill，魔女們每則訊息都會讀）---

async function handleChatLimit(interaction) {
  const ownerId = process.env.WITCH_CHAT_OWNER_ID;
  if (!ownerId || interaction.user.id !== ownerId) {
    return interaction.reply({
      content: '那個……聊天的句數只有管理魔女們的人能決定。我不想為這種事加班。',
      flags: EPHEMERAL,
    });
  }
  const redis = await chatStore();
  if (!redis) {
    return interaction.reply({ content: '……聊天功能的設定（WITCH_CHAT_REDIS_URL）沒有填，我沒辦法記錄。', flags: EPHEMERAL });
  }
  const action = interaction.options.getString('動作');
  const nameOf = (id) => client.guilds.cache.get(id)?.name || '（我不在這個伺服器，看不到名字）';
  const reply = (content) => interaction.reply({ content, flags: EPHEMERAL });
  const sherryText = (cap, used) => `今天用了 ${Math.min(used, cap)}／${cap} 句${used >= cap ? '，今天的份用完了' : ''}`;

  if (action === 'list') {
    const ids = await redis.sMembers(CHAT_GUILDS_KEY);
    const custom = await redis.hGetAll(CHAT_CAPS_KEY);
    const sherry = await redis.hGetAll(SHERRY_CAPS_KEY);
    const refills = await redis.hGetAll(CHAT_REFILL_KEY);
    const defText = refillText(defaultCap(), defaultRefill());
    const all = [...new Set([...ids, ...Object.keys(custom), ...Object.keys(sherry), ...Object.keys(refills)])];
    if (!all.length) return reply(`目前……沒有任何伺服器開放聊天。預設${defText}。`);
    const lines = [];
    for (const id of all) {
      const cap = await capOf(redis, id);
      const refill = await refillOf(redis, id);
      const tag = custom[id] || refills[id] ? '另外設定' : '預設';
      const off = ids.includes(id) ? '' : '，聊天沒開';
      const sCap = Number(sherry[id]) || 0;
      const sLine = sCap ? `；雪莉另外每天 ${sCap} 句，${sherryText(sCap, await sherryUsed(redis, id))}` : '';
      lines.push(`・${nameOf(id)}（${id}）魔女${refillText(cap, refill)}（${tag}${off}），` +
        `${quotaText(await witchQuota(redis, id, cap, refill))}${sLine}`);
    }
    return reply(`各伺服器的聊天上限（預設${defText}）：\n${lines.join('\n')}`);
  }

  const guildId = (interaction.options.getString('伺服器id') || interaction.guildId || '').trim();
  if (!/^\d{17,20}$/.test(guildId)) {
    return reply('那個……伺服器 ID 應該是一串 17～20 位的數字。');
  }
  const name = nameOf(guildId);

  if (action === 'period') {
    const resets = interaction.options.getInteger('次數');
    const hours = interaction.options.getInteger('小時');
    if (resets === null) return reply('……一天要補幾次？請在「次數」填一個數字（0＝不分段，每天一次給完）。');
    if (resets > 0 && !hours) return reply('……一段用完之後要等幾小時才補下一段？請在「小時」填一個數字。');
    const cap = await capOf(redis, guildId);
    const def = defaultRefill();
    const refill = parseRefill(`${hours || def.hours}:${resets}`);
    if (refill.resets === def.resets && (!refill.resets || refill.hours === def.hours)) await redis.hDel(CHAT_REFILL_KEY, guildId);
    else await redis.hSet(CHAT_REFILL_KEY, guildId, `${refill.hours}:${refill.resets}`);
    const st = await witchQuota(redis, guildId, cap, refill);
    return reply(
      `……記下來了。「${name}」的魔女` +
        (refill.resets
          ? `${refillText(cap, refill)}：一天最多補 ${refill.resets} 次，最後一段用完就等明天（台灣時間半夜 12 點換日）。`
          : `改回不分段，${refillText(cap, refill)}，一次給完，用完就等明天。`) +
        `馬上生效。\n${quotaText(st)}。` +
        (refill.resets ? '\n要改每天的總句數用「設定」，每段會自動重新分。雪莉不分段，每天一次給完。' : '')
    );
  }
  const refill = await refillOf(redis, guildId);
  if (action === 'sherry-reset') {
    const removed = await redis.hDel(SHERRY_CAPS_KEY, guildId);
    return reply(removed
      ? `……好的，「${name}」的雪莉不再限制句數了。大約 30 秒內生效。`
      : `「${name}」的雪莉本來就沒有限制。`);
  }
  if (action === 'sherry-set') {
    const limit = interaction.options.getInteger('句數');
    if (!limit) return reply('……雪莉每天要給幾句？請在「句數」填一個數字。');
    await redis.hSet(SHERRY_CAPS_KEY, guildId, String(limit));
    return reply(
      `……記下來了。「${name}」的雪莉每天 ${limit} 句，一次給完（不分段），跟魔女們分開算，大約 30 秒內生效。` +
        `${sherryText(limit, await sherryUsed(redis, guildId))}。`
    );
  }
  if (action === 'reset') {
    const removed = await redis.hDel(CHAT_CAPS_KEY, guildId);
    return reply(removed
      ? `……好的，「${name}」改回預設，${refillText(defaultCap(), refill)}。${quotaText(await witchQuota(redis, guildId, defaultCap(), refill))}。`
      : `「${name}」本來就是預設的${refillText(defaultCap(), refill)}。`);
  }
  const limit = interaction.options.getInteger('句數');
  if (!limit) return reply('……要設定幾句？請在「句數」填一個數字。');
  await redis.hSet(CHAT_CAPS_KEY, guildId, String(limit));
  const open = await redis.sIsMember(CHAT_GUILDS_KEY, guildId);
  return reply(
    `……記下來了。「${name}」${refillText(limit, refill)}（所有魔女加起來），馬上生效。` +
      `${quotaText(await witchQuota(redis, guildId, limit, refill))}。` +
      (open ? '' : '\n不過這個伺服器的聊天還沒開，要用 /聊天開關 打開。')
  );
}

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'chat-limit') return await handleChatLimit(interaction);
      if (interaction.commandName === 'guide') return await handleGuide(interaction);
      if (interaction.commandName === 'guide-panel') return await handlePanel(interaction);
      if (interaction.commandName === 'chat-toggle') return await handleChatToggle(interaction);
      if (interaction.commandName === 'spoiler-mode') return await handleSpoilerMode(interaction);
    } else if (interaction.isStringSelectMenu()) {
      if (interaction.customId === BROWSE_ID || interaction.customId === PANEL_ID) {
        return await handleSelect(interaction);
      }
    }
  } catch (err) {
    console.error('處理互動失敗：', err);
    const msg = { content: '……出了點狀況。那個……請再試一次。', flags: EPHEMERAL };
    if (interaction.deferred || interaction.replied) await interaction.followUp(msg).catch(() => {});
    else if (interaction.isRepliable()) await interaction.reply(msg).catch(() => {});
  }
});

// --- 魔女聊天（只在開放的伺服器、被 @ 或被回覆時）------------------------------
client.on('messageCreate', (message) => {
  chat.handle(message);
});

client.once('clientReady', async () => {
  console.log(`典獄長 已登入：${client.user.tag}`);
  client.user.setPresence({
    activities: [{ name: '魔女們有沒有守規矩', type: ActivityType.Watching }],
  });
  await registerCommands();
});

client.on('error', (err) => console.error('Discord client 錯誤：', err));
process.on('unhandledRejection', (err) => console.error('未處理的 Promise 錯誤：', err));

login(client, process.env.DISCORD_TOKEN);
