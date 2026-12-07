'use strict';

// 典獄長的「魔女名冊」：每一隻機器人的使用說明。
// 要改說明文字直接改這個檔案，改完重啟 warden-bot 就生效（不用重新註冊指令，
// 除非新增/刪除了機器人，那樣 /guide 的選項會在重啟時自動重新註冊）。
//
// 每個 field 的 value 不能超過 1024 字（Discord 限制）。

const GUIDES = {
  noa: {
    id: '1523265642826829904',
    name: '城崎諾亞',
    emoji: '🖼️',
    role: '連結預覽',
    color: 0x7aa2f7,
    summary: '貼出來的網址預覽不完整？諾亞會自動幫你補上圖片和內文。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value:
          '在聊天頻道貼上支援網站的連結，諾亞會自動補上完整預覽。\n' +
          '支援：PTT、巴哈姆特（場外、小屋）、Bilibili、Steam 工作坊、噗浪、Twitter / X、Facebook、Instagram、Threads、Bluesky、Misskey、TikTok、Pixiv、PChome 24h 等。',
      },
      {
        name: '👥 所有人都能用',
        value:
          '`/fix 網址`：修復一個連結並顯示預覽\n' +
          '右鍵諾亞發的預覽 →「應用程式」→「刪除機器人訊息」：把預覽刪掉',
      },
      {
        name: '🔑 管理員設定',
        value:
          '`/banpreview`：關閉或恢復某個網站的預覽\n' +
          '`/twitter-style`：設定 Twitter 預覽樣式\n' +
          '`/resetpreview`：恢復所有網站的預覽\n' +
          '`/check`：檢查諾亞在這個伺服器的權限\n' +
          '`/info`：查看諾亞的運作狀態',
      },
    ],
  },

  arisa: {
    id: '1523264538512719973',
    name: '紫藤亞里沙',
    emoji: '🔥',
    role: '聊天等級',
    color: 0xff6a00,
    summary: '越聊火越旺。在伺服器聊天就會累積「火力」升級。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value:
          '每則訊息隨機加 15～25 火力，同一個人 60 秒內只算一次（洗頻沒用）。\n' +
          '升級時亞里沙會發通知。火焰階段：🪵 火種（Lv0）→ 🕯️ 小火苗（Lv5）→ 🔥 營火（Lv10）→ ❤️‍🔥 烈焰（Lv20）→ 🌋 業火（Lv35）→ 🟣 魔女之火（Lv50）',
      },
      {
        name: '👥 所有人都能用',
        value:
          '`/rank [成員]`：看自己（或別人）的火力和等級\n' +
          '`/leaderboard [頁數]`：火力排行榜',
      },
      {
        name: '🔑 管理員設定',
        value:
          '`/arisa-setup [通知方式] [通知頻道]`：升級通知要發在哪（不填就是查看目前設定）\n' +
          '`/arisa-noxp add / remove / list`：設定哪些頻道聊天不加火力\n' +
          '`/arisa-xp set / reset`：手動調整或歸零成員的火力',
      },
    ],
  },

  coco: {
    id: '1523288707749249127',
    name: '澤渡可可',
    emoji: '🟢',
    role: '人數看板',
    color: 0xff69b4,
    summary: '把伺服器的人數掛在頻道列表最上面，大家一眼就看得到。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value:
          '看板是一個不能進去的語音頻道，名稱就是人數，每 10 分鐘更新一次。\n' +
          '在線人數破紀錄時，可可會到指定頻道慶祝（一天最多一次）。',
      },
      {
        name: '🔑 管理員設定',
        value:
          '`/coco-board create 類型 [頻道]`：開一個看板。類型有「可可直播觀眾（線上人數）」、「語音中人數」、「總觀眾（成員總數）」\n' +
          '`/coco-board remove 類型`：收掉看板\n' +
          '`/coco-board list`：查看目前的看板和最高紀錄\n' +
          '`/coco-board record-channel [頻道]`：破紀錄時在哪慶祝（不填就不慶祝，一天最多一次）',
      },
    ],
  },

  hanna: {
    id: '1523272131176304720',
    name: '遠野漢娜',
    emoji: '🫖',
    role: '臨時語音包廂',
    color: 0xc9a0dc,
    summary: '加入入口語音頻道，漢娜就幫你開一間專屬包廂。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value:
          '加入「入口」語音頻道 → 漢娜開一間你的包廂並把你移進去。\n' +
          '包廂沒人時自動消失；主人離開時，包廂會交給裡面的其他人。',
      },
      {
        name: '👥 包廂主人能用（要待在自己的包廂裡）',
        value:
          '`/room rename 名稱`：幫包廂改名（Discord 限制 10 分鐘最多改 2 次）\n' +
          '`/room limit 人數`：設定人數上限（0 = 不限）\n' +
          '`/room lock`：上鎖，只有現在在裡面的人能進出\n' +
          '`/room unlock`：解鎖\n' +
          '`/room kick 成員`：把某人請出包廂（之後也進不來）',
      },
      {
        name: '🔑 管理員設定',
        value:
          '`/hanna-setup set 入口頻道 [分類]`：設定入口語音頻道\n' +
          '`/hanna-setup off`：關閉臨時包廂\n' +
          '`/hanna-setup status`：查看目前設定',
      },
    ],
  },

  anan: {
    id: '1523274592452476930',
    name: '夏目安安',
    emoji: '📓',
    role: '素描本＆對話框圖',
    color: 0x9b59b6,
    summary: '安安不說話，她把想說的寫在素描本上舉起來。',
    sections: [
      {
        name: '👥 所有人都能用',
        value:
          '`/sketchbook 內容 [表情] [圖片]`：請安安把字（最多 150 字）或圖片畫在素描本上。用 [ ] 或【 】括起來的字會變紫色\n' +
          '`/dialogue 角色 內容 [表情] [背景] [自訂背景]`：產生遊戲對話框圖片（台詞最多 200 字），括號裡的字會塗上角色顏色\n' +
          '右鍵任一則訊息 →「應用程式」→「寫在安安的素描本上」：把那則訊息畫成素描本',
      },
    ],
  },

  meruru: {
    id: '1522273600235765890',
    name: '冰上梅露露',
    emoji: '🩹',
    role: '機器人守護',
    color: 0x87ceeb,
    summary: '負責照顧其他魔女。誰倒下了，梅露露就把她治好。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value: '隨時監看所有機器人，有人當機會自動重新啟動。',
      },
      {
        name: '👥 所有人都能用',
        value: '`/meruru status`：看看大家現在的狀態',
      },
    ],
  },

  hiro: {
    id: '1521585662435000472',
    name: '二階堂希羅',
    emoji: '📸',
    role: '伺服器結構備份',
    color: 0x34495e,
    summary: '定期把伺服器的頻道和身分組拍下來，被亂刪時可以補回來。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value:
          '每 6 小時拍一張伺服器結構快照（頻道、分類、身分組），最多保留 20 張。\n' +
          '同一個人 10 秒內刪掉 3 個以上的頻道或身分組，希羅會在警報頻道發出告警（要先用 `/hiro-setup set` 設定）。',
      },
      {
        name: '🔑 管理員設定（需要管理伺服器權限）',
        value:
          '`/hiro-setup set 頻道 [通知身分組]`：設定告警要發到哪個頻道、要標註誰\n' +
          '`/hiro-setup off`／`status`：停止告警／查看目前設定\n' +
          '`/hiro snapshot`：立刻拍一張快照\n' +
          '`/hiro list`：列出保存的快照\n' +
          '`/hiro restore [file]`：用快照補回缺少的頻道和身分組（不會刪除現有的；不填就用最新一張）',
      },
    ],
  },

  emma: {
    id: '1523072573435412641',
    name: '櫻羽艾瑪',
    emoji: '🌸',
    role: '伺服器的櫻花樹',
    color: 0xf8a5c2,
    summary: '和大家一起養一棵櫻花樹。不比誰最活躍，只看有沒有人被落下。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value:
          '每個人每天在伺服器說第一句話，櫻花就多開一點（每人每天只算一次）。\n' +
          '至少 2 個人來過的日子，樹就長大一天：🌰 種子 → 🌱 發芽 → 🌿 幼苗 → 🪴 小樹 → 🌳 櫻花樹 → 🌸 大櫻花樹 → 🌸 百年櫻 → ✨ 千年櫻\n' +
          '連續冷清 3 天，樹會有點寂寞、慢慢倒退（不會掉階段）。每個伺服器的樹形都不一樣。',
      },
      {
        name: '👥 所有人都能用',
        value: '`/sakura`：看看這個伺服器的櫻花樹、今天來了幾個人、還差幾天長大',
      },
      {
        name: '🔑 管理員設定（需要管理伺服器權限）',
        value:
          '`/sakura-setup channel 頻道`：每天早上 8 點在這個頻道發「櫻花日記」\n' +
          '`/sakura-setup react True／False`：每個人每天的第一句話，艾瑪要不要按一朵🌸\n' +
          '`/sakura-setup off`／`status`：停發日記／查看設定',
      },
    ],
  },

  sherry: {
    id: '1523269667458781214',
    name: '橘雪莉',
    emoji: '🔎',
    role: '情報蒐集',
    color: 0xf39c12,
    summary: '自稱名偵探。@她 就能委託調查：上網查資料、整理網頁重點，還會附上來源。',
    sections: [
      {
        name: '👥 所有人都能用',
        value:
          '在任何頻道 **@雪莉 + 你的問題**：她會上網搜尋、讀網頁，整理答案給你（貼網址就能請她摘要）\n' +
          '她會參考這個頻道最近的幾則訊息來理解上下文\n' +
          '`/新對話`：讓雪莉忘掉前面的對話，重新開始',
      },
      {
        name: '🔑 管理員設定（需要管理員權限）',
        value:
          '`/新增頻道`：在目前的頻道開放「不用 @ 也會回話」\n' +
          '`/移除頻道`：取消目前頻道的開放\n' +
          '`/頻道清單`：查看這個伺服器開放了哪些頻道',
      },
      {
        name: '💡 小提醒',
        value: '雪莉用 Google 搜尋查資料，通常十幾秒就會回來；問題比較複雜，或 Google 那邊人多的時候會久一點，請耐心等她。',
      },
    ],
  },

  margo: {
    id: '1522542697427107931',
    name: '寶生瑪格',
    emoji: '🎵',
    role: '音樂',
    color: 0x1db954,
    summary: '在語音頻道播音樂。支援 YouTube、Spotify、SoundCloud 連結和關鍵字搜尋。',
    sections: [
      {
        name: '👥 所有人都能用（要先進語音頻道）',
        value:
          '`/play 歌名或網址`：點歌（關鍵字會直接播第一個搜尋結果，怕放錯歌就貼連結）\n' +
          '`/search 關鍵字`：搜尋並從結果裡挑\n' +
          '`/skip`：投票跳過這首\n' +
          '`/queue`：看播放清單　`/nowplaying`：現在播什麼\n' +
          '`/shuffle`：打亂清單　`/remove 編號`：移除自己點的歌\n' +
          '`/seek 時間`：跳到指定時間　`/history`：最近播過的歌',
      },
      {
        name: '🎧 DJ 指令（需要 DJ 身分組或管理伺服器權限）',
        value:
          '`/pause`：暫停／繼續　`/stop`：停止並清空清單\n' +
          '`/volume 0-150`：音量　`/repeat`：循環模式\n' +
          '`/skipto 編號`：直接跳到第幾首　`/playnext`：插播到下一首\n' +
          '`/movetrack`：調整順序　`/forceskip`：強制跳過\n' +
          '`/forceremove 成員`：移除某人點的所有歌',
      },
      {
        name: '🔑 管理員設定',
        value:
          '`/setdj 身分組`：指定 DJ 身分組（選 @everyone 就是所有人都能用 DJ 指令）\n' +
          '`/settc`、`/setvc`：限制只能在某個文字／語音頻道使用\n' +
          '`/setskip`：投票跳過的門檻　`/settings`：查看所有設定',
      },
      {
        name: '💡 小提醒',
        value: '語音頻道只剩瑪格一個人時，她 1 分鐘後會自動離開。',
      },
    ],
  },

  miria: {
    id: '1523081548289806436',
    name: '佐伯米莉亞',
    emoji: '🍄',
    role: '身分組自助領取',
    color: 0xa0522d,
    summary: '領取身分組這種事情，就交給大叔……咳，交給米莉亞。',
    sections: [
      {
        name: '👥 所有人都能用',
        value: '到身分組頻道，按面板上的按鈕就能領取身分組，再按一次就取消。',
      },
      {
        name: '🔑 管理員設定（需要管理身分組權限）',
        value:
          '`/role-add 標籤 emoji 身分組 [樣式]`：在面板加一個身分組按鈕\n' +
          '`/role-remove 標籤`：移除一個按鈕\n' +
          '`/role-list`：查看目前的身分組選項\n' +
          '`/postroles`：在目前的頻道發布身分組面板',
      },
    ],
  },

  rea: {
    id: '1523245158525567017',
    name: '蓮見蕾雅',
    emoji: '🎭',
    role: '入群歡迎',
    color: 0xf6a5c0,
    summary: '新成員登上舞台時，由蕾雅為他引路。',
    sections: [
      {
        name: '⚙️ 自動運作',
        value: '有新成員加入時，蕾雅會在歡迎頻道發一則歡迎詞，引導他去看公告、領身分組（要先用 `/welcome-setup` 設定）。',
      },
      {
        name: '🔑 管理員設定（需要管理伺服器權限）',
        value:
          '`/welcome-setup 歡迎頻道 公告頻道 身分組頻道`：設定歡迎訊息要發在哪、要引導去哪（可以只填一部分）\n' +
          '`/welcome-setup 停用歡迎:True`：不再發歡迎訊息（選 False 重新開啟）\n' +
          '`/welcome-status`：查看目前的歡迎設定',
      },
    ],
  },

  nanoka: {
    id: '1523263208796979320',
    name: '黑部奈葉香',
    emoji: '🌤️',
    role: '天氣預報＆成員紀錄',
    color: 0x5dade2,
    summary: '看得見過去，也預報得了未來。',
    sections: [
      {
        name: '⚙️ 自動運作（台灣時間）',
        value:
          '每天 06:00 發布今日天氣，21:00 發布明日天氣（發在 `/nanoka-setup` 設定的天氣頻道）。\n' +
          '每天 05:45 檢查颱風警報，有警報就發布。',
      },
      {
        name: '🔑 管理員設定（需要管理伺服器權限）',
        value:
          '`/nanoka-setup weather 頻道 [颱風警報標註全體]`：設定天氣預報要發在哪（颱風警報要不要 @everyone，預設不要）\n' +
          '`/nanoka-setup off`／`status`：停止發布／查看目前設定\n' +
          '`/nanoka-lookup 成員id`：查詢成員的加入時間與異動紀錄（已離開的人也查得到）\n' +
          '`/nanoka-weather-test [日期]`：立刻在天氣頻道發一次預報',
      },
    ],
  },

  guard: {
    id: '1579146297695277168',
    name: '看守',
    emoji: '⛓️',
    role: '惡意連結巡邏',
    color: 0x5c5c5c,
    summary: '（看守不說話。只會默默巡邏，把貼惡意連結的人帶出去）',
    sections: [
      {
        name: '⚙️ 自動運作',
        value:
          '確認是惡意的連結（釣魚、詐騙、仿冒網域）：刪除訊息並直接踢出，頻道會出現「（已處決一名共犯）」。\n' +
          '可疑的連結：刪除訊息並記一次警告，由典獄長在頻道宣布；滿 3 次就踢出。\n' +
          '管理員和有踢人權限的人不會被巡邏。',
      },
      {
        name: '🔑 管理員設定',
        value:
          '`/warnings view / clear / remove 成員`：查看、清除或扣除警告（需要踢出成員權限）\n' +
          '`/guard-setup log 頻道`：警告和處決紀錄要送到哪（需要管理伺服器權限）\n' +
          '`/guard-setup log-off`／`status`：停送紀錄／查看設定、權限、典獄長在不在',
      },
      {
        name: '💡 小提醒',
        value: '看守的身分組要放在一般成員上面，不然帶不走人。典獄長不在的伺服器，警告會改成看守的旁白。',
      },
    ],
  },

  warden: {
    id: null, // 執行時自動帶入典獄長自己的 ID
    name: '典獄長',
    emoji: '🗝️',
    role: '魔女使用說明',
    color: 0x2c2c2c,
    summary: '管理牢屋敷的貓頭鷹（自稱很可愛）。每天都很忙，不過各位魔女的使用說明……還是會告訴您的。',
    sections: [
      {
        name: '👥 所有人都能用',
        value:
          '`/guide [角色]`：查看某位魔女的使用說明；不填就列出全部魔女，可以用選單切換\n' +
          '（中文介面的 Discord 會顯示成 `/說明`）',
      },
      {
        name: '🔑 管理員設定（需要管理伺服器權限）',
        value: '`/guide-panel`：在目前的頻道放一個說明面板，大家從選單挑魔女就能看說明（只有自己看得到，不會洗版）',
      },
    ],
  },
};

// 名冊顯示順序
const ORDER = [
  'rea', 'miria', 'arisa', 'coco', 'hanna', 'margo', 'anan',
  'noa', 'sherry', 'nanoka', 'emma', 'hiro', 'meruru', 'guard', 'warden',
];

module.exports = { GUIDES, ORDER };
