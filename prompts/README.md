# Air 模型演示提示词 / Air demo prompts

[中文消息示例](zh-CN/messages.json) · [English message examples](en/messages.json)

## 实时对战与编程 / Real-time games and coding

两种语言的回放使用同一批记录。游戏使用英文规则，芯片任务使用中文题面。译文供阅读。60 秒演示选取对战片段和芯片热源定位过程，片尾统计涵盖全部 48 局对战。

Both editions replay the same requests. The games used English instructions and the programming task used Chinese. Translations are for reference. The overview shows selected game clips and the chip simulation. The closing table covers all 48 recorded matches.

| 案例 / Task | 原文 / Original | 提示词与输入 / Prompt and input | 示例观测时间 / Observation time |
|---|---|---|---|
| 坦克四方战 / Tank arena | EN | [中文](zh-CN/four.txt) · [English](en/four.txt) | 800 ms |
| 轨道防线 / Orbital defense | EN | [中文](zh-CN/orbit.txt) · [English](en/orbit.txt) | 260 ms |
| 极速避障 / Lane dodge | EN | [中文](zh-CN/road.txt) · [English](en/road.txt) | 450 ms |
| 芯片哪里在发热？ / Chip hotspots | 中文 | [中文](zh-CN/thermal.txt) · [English](en/thermal.txt) | — |

每个游戏示例包括固定的系统规则和第一个片段中 Air Preview 收到的一次局面观测。实际对战时，模型会收到新的观测。芯片任务使用一条提示词。视频展示 Air Preview 生成的代码，以及根据程序输出模拟的热扩散过程。

Each game example includes the system rules and an observation sent to Air Preview in the first clip. The game sends new observations as it progresses. The chip task uses one prompt. The replay shows Air Preview generating code, followed by a heat simulation based on the program output.

## SVG 绘制与交互网页生成 / SVG illustration and interactive web pages

[生成演示](../index.html#inference)依次显示精简提示词、Air Preview 输出的代码和可交互的成品。前四项使用视觉参考图和中文指令。输入里指定了行程和对账步骤，演示的是模型将设计稿与业务规则实现为 SVG 或网页的能力。参考图中的旧金额由提示词里的修订值覆盖。

| 案例 / Demo | 完整输入 / Full inputs | Self-Spec 相对 AR 的加速比 / Speedup vs. AR |
| --- | --- | ---: |
| [活动海报](../index.html#harbor) | [提示词](creation/harbor.txt) · [参考图](creation/harbor.png) | 3.40× |
| [点单网页](../index.html#cafe) | [提示词](creation/cafe.txt) · [参考图](creation/cafe.png) | 3.40× |
| [出游手册](../index.html#guide) | [提示词、名单与变更](creation/guide.txt) · [参考图](creation/guide.png) | 3.38× |
| [票务日报](../index.html#ledger) | [提示词、流水、日报与结算单](creation/ledger.txt) · [参考图](creation/ledger.png) | 3.85× |
| [交互桌面](../index.html#desk) | [原始英文](en/inference/genui.txt) · [中文译文](zh-CN/inference/genui.txt) | 3.30× |
| [鹈鹕骑车 · 海滨版](../index.html#pelican) | [详细提示词](creation/pelican-seaside.txt) | 3.78× |
| [鹈鹕骑车 · 一句话版](../index.html#pelican-short) | [原始短提示词](creation/pelican.txt) | 4.01× |

**定长对照。** 对每条提示词，两种解码使用相同的 Air Preview VL 权重、同一组 4 张 H20 和完全相同的请求。采用 BF16、TP=4、单请求、贪心解码，关闭思考。AR 逐 token 解码，Self-Spec 启用 Correction Head。每条提示词预热后，两种模式各测 3 次，每次请求前清空前缀缓存。每次正式请求均生成 3,072 个 token，代码内容随解码方式而异。

加速比为 AR 请求耗时中位数除以 Self-Spec 请求耗时中位数。计时从客户端发送请求开始，到流式响应结束为止，包含首个 token 的等待时间。这些倍数只反映对应提示词的定长生成性能，不能直接推算完整作品的交付时间。

**完整作品回放。** 前四项按[原始响应记录](creation/manifest.json)和流式时间戳播放。交互桌面复用仓库中的 [HTML](../static/js/desktops.js)，根据[原始录像](../static/demos/genui.mp4)左侧的字符计数插值还原进度。回放与定长测试分别采集。下载文件保留原始输出，输入动画、海报展开和点击演示均不参与测速。

**鹈鹕骑车。** 两版都只输入文字，分别由 Air Preview 生成一份内嵌 SVG 的 HTML。海滨版从多条详细提示词的结果中选取，提示词指定构图、坐标和踏板轨迹。一句话版保留原始短提示词。回放按照流式记录展示从 `<!DOCTYPE html>` 到 `</html>` 的代码，略去一句话版回复中的 Markdown 围栏和附加说明。下载的 HTML 保留代码原文。技术章节的定长对照展示海滨版，两版各自的测量记录和文件校验值见 [pelican.json](creation/pelican.json)。

**Fixed-length comparison.** We used the same Air Preview VL weights, inputs and four H20 GPUs for both modes, with BF16, TP=4, greedy decoding and one request at a time. Thinking was disabled. Self-Spec used the correction head. After warm-up, we cleared the prefix cache before each request and recorded three runs per mode and example. Every measured request produced 3,072 tokens. Generated code differed between modes.

Speedup is the median AR request time divided by the median Self-Spec request time, including time to first token. The full-code replays come from separate recordings. Rendering and scripted interactions are excluded. Downloads preserve the generated code.

**Pelican ride.** Both animations use text alone. We selected Seaside from several detailed prompts specifying composition, coordinates and pedal motion. One line uses the original short prompt. The player uses recorded timestamps and extracts the HTML verbatim, omitting the Markdown fences and explanatory text in the short response. The technical comparison uses Seaside. See [measurements and checksums for both prompts](creation/pelican.json).

## 日常生活与业务工作流案例 / Everyday and business workflows

打开 [日常生活与业务工作流案例](../index.html#workflows)，在各项下方展开「查看提示词与输入文件」，即可复制当前语言的提示词并下载输入材料。评估咖啡店促销、调整出游行程、核对售票收入和让日报自动去重这四个案例使用模拟数据。对比网页桌面、视觉与代码生成、图表阅读与工具调用展示模型实录。

Open [Everyday workflows](../index.html#workflows) and expand “Prompts and input files” to copy a task in the selected language and download its inputs. The café review, trip changes, ticket audit and SQL repair use simulated data with reference outputs. The creation demos, desktop comparison and original replays show recorded model runs.

## 推理对比 / Inference demos

以下英文输入取自页面的“原始输入”及月球车工具指令，中文为对照译文。两道视觉题需与对应原图一起使用。月球车演示还需要模拟器按工具调用返回结果。

These English inputs come from the page’s original input panels and rover tool instructions. The Chinese files are translations. Pair the two visual tasks with their linked images. The rover task also requires a simulator to answer tool calls.

| Task | 中文 | English | Additional input |
| --- | --- | --- | --- |
| 文本推理 / Train arrival | [中文](zh-CN/inference/text.txt) | [English](en/inference/text.txt) | — |
| 图表理解 / Lunar downlink | [中文](zh-CN/inference/vision.txt) | [English](en/inference/vision.txt) | [Chart](../static/demos/input.png) |
| 图文理解 / Festival itinerary | [中文](zh-CN/inference/longvl.txt) | [English](en/inference/longvl.txt) | [Poster](../static/demos/festival.png) |
| 工具调用 / Rover sampling | [中文](zh-CN/inference/agent.txt) | [English](en/inference/agent.txt) | [工具指令](zh-CN/inference/agent-tools.txt) / [Tool instructions](en/inference/agent-tools.txt) |
| 代码生成 / Interactive desktop | [中文](zh-CN/inference/genui.txt) | [English](en/inference/genui.txt) | — |
