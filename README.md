# 🗝️ 典獄長（魔女使用說明機器人）

> 粉絲自製，與《魔法少女ノ魔女裁判》官方無關；角色圖片版權屬於原作，這裡不附頭像。其他魔女在 [witch-bots](https://github.com/shioneko404/witch-bots)。

管理牢屋敷的貓頭鷹（自稱很可愛）。每天都很忙，不過各位魔女的使用說明……還是會告訴您的。

伺服器裡機器人一多，大家就搞不清楚誰負責什麼。典獄長把每隻機器人的功能和指令整理成一本「魔女名冊」，用選單切換查看。

## 指令

| 指令 | 誰能用 | 說明 |
|---|---|---|
| `/guide [角色]` | 所有人 | 查看某位魔女的使用說明；不填就列出全部，可以用選單切換（中文介面的 Discord 會顯示成 `/說明`） |
| `/guide-panel` | 管理伺服器 | 在目前的頻道放一個說明面板，大家從選單挑魔女就能看說明（只有自己看得到，不會洗版） |
| `/chat-toggle 動作 [伺服器id]` | 機器人擁有者 | 魔女聊天的開關：開啟、關閉，或列出開放聊天的伺服器和今天用了幾句（中文介面顯示成 `/聊天開關`；要設定 Redis，見下方） |
| `/spoiler-mode 動作 [伺服器id]` | 機器人擁有者 | 劇透模式的開關：開啟後，那個伺服器的魔女（和雪莉）會知道全部人的魔法；預設只知道官方公開的五個（中文介面顯示成 `/劇透模式`；要設定 Redis，見下方） |

## 架設

照 [共通架設教學](https://github.com/shioneko404/witch-bots#共通架設教學nodejs-的機器人) 做，這隻要注意：

- **特權 Intent**：不用開；要用聊天功能才需要開 Message Content Intent。
- **邀請權限數字**：`274877926400`（看頻道、發訊息、嵌入連結、在討論串發言）
- `.env` 填 `DISCORD_TOKEN`、`CLIENT_ID`。
- 要用 `/chat-toggle` 的話，再填 `WITCH_CHAT_REDIS_URL`（跟魔女們用同一個 Redis）和 `WITCH_CHAT_OWNER_ID`（你的使用者 ID）。沒用魔女聊天就不用填。

## 改成你自己的機器人

說明內容都在 `guides.js`：

- 每隻機器人一個區塊：`name`（名字）、`emoji`、`role`（負責什麼）、`summary`（一句話介紹）、`sections`（各段說明）。
- `id` 是那隻機器人的 Discord 使用者 ID，用來顯示她的頭像。**目前填的是原作者自己架的機器人**，換成你架的機器人 ID（在 Discord 開啟開發者模式，右鍵機器人 →「複製使用者 ID」）。
- `ORDER` 是名冊的顯示順序。新增或刪除機器人後重啟，`/guide` 的選項會自動更新。
- 每段說明不能超過 1024 字（Discord 的限制）。

## 聊天（選用）

填了 Gemini API 金鑰，典獄長就能在你指定的伺服器聊天：有人 @典獄長 或回覆她的訊息時，她會參考頻道最近的對話（6 小時內、最多 15 則），用原作的個性回話。

- 人設在 `chat/persona.md`；白名單外、今天額滿、忙不過來時的固定台詞在 `chat/lines.json`。想改口吻直接改這兩個檔。
- 金鑰到 [Google AI Studio](https://aistudio.google.com/apikey) 申請，填在 `.env` 的 `GEMINI_CHAT_API_KEY`（其他選項看 `.env.example`）。預設模型 `gemini-3.5-flash-lite`，2026 年 12 月實測一則大約 0.001 美元。
- 只在 `WITCH_CHAT_GUILDS` 列出的伺服器聊天，每個伺服器每天最多 `WITCH_CHAT_DAILY_CAP` 句（預設 100）。其他伺服器 @典獄長只會回一句「這裡沒開放」，不會呼叫 AI、不會花錢。
- 要到 Developer Portal → Bot 打開 **Message Content Intent**（沒填金鑰就不需要）。
- 同時架好幾隻魔女、想讓她們共用每日上限和白名單，就填 `WITCH_CHAT_REDIS_URL`。白名單會改存在 Redis 的 `wc:guilds`，可以用 [典獄長](https://github.com/shioneko404/warden-guide-bot) 的 `/聊天開關` 管理。
- **劇透模式**：預設只知道官方公開的五個魔法（諾亞、亞里沙、雪莉、漢娜、梅露露），其他人的魔法會裝作不知道或帶過。`WITCH_CHAT_SPOILER_GUILDS` 列出的伺服器（或填 `all`）會知道全部人的魔法；有填 Redis 時改用典獄長的 `/劇透模式` 切換。人設裡以 `[劇透]` 開頭的行只在劇透模式出現、`[不劇透]` 開頭的只在一般模式出現。
- 聊天內容會送到 Google Gemini。用免費方案的話，Google 可能拿這些內容改進產品，記得在你的隱私權政策寫清楚。

## 授權

MIT
