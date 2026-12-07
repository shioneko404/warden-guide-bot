'use strict';

// 典獄長 — 提供所有魔女（機器人）的使用說明。
// /guide [角色]：私下查看說明（可用選單切換）
// /guide-panel：管理員在頻道放一個公開的說明面板，大家選了只有自己看得到

require('dotenv').config();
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
  ActivityType,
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

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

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
];

async function registerCommands() {
  try {
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
      body: commands.map((c) => c.toJSON()),
    });
    console.log('已註冊斜線指令：/guide /guide-panel');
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

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'guide') return await handleGuide(interaction);
      if (interaction.commandName === 'guide-panel') return await handlePanel(interaction);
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

client.once('clientReady', async () => {
  console.log(`典獄長 已登入：${client.user.tag}`);
  client.user.setPresence({
    activities: [{ name: '魔女們有沒有守規矩', type: ActivityType.Watching }],
  });
  await registerCommands();
});

client.on('error', (err) => console.error('Discord client 錯誤：', err));
process.on('unhandledRejection', (err) => console.error('未處理的 Promise 錯誤：', err));

client.login(process.env.DISCORD_TOKEN);
