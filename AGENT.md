# 移动城堡 · 开发交接

这是一个使用 Three.js 的单人开放世界探索游戏。玩家从草坡进入停驻的城堡，生火、驾驶送信，再通过四色门在四张地图间往返。主线共四章。哈尔归来后会留在客厅，玩家可自由探索、收集印记和触发彩蛋。玩法见[使用说明](docs/使用说明.txt)和[四章剧情与玩法](docs/三章剧情与玩法.md)。

## 第一次接手

- **游玩**　双击根目录的 [HowlsCastle.html](HowlsCastle.html)，用支持 WebGL 2 的浏览器打开。运行时不需要 Node、服务器或网络。
- **开发**　编辑 [project/src](project/src) 中的源文件。根目录 HTML 由构建生成，手改内容会在下次构建时被覆盖。沿用同一个文件路径有助于浏览器继续读取原存档。
- **环境**　整理时使用 Node.js 24 和 npm 11。依赖版本锁定在 [project/package-lock.json](project/package-lock.json)。已有依赖的工作区可以直接构建。新检出环境在 `project` 中执行 `npm ci`，如需浏览器测试，再执行 `npx playwright install chromium`。首次安装可能需要联网。

以下命令从仓库根目录运行。在 `project` 内执行时可省略 `--prefix project`。

```powershell
npm --prefix project run build
npm --prefix project test
npm --prefix project run test:browser
```

构建脚本 [scripts/build.cjs](project/scripts/build.cjs) 从 [welcome.js](project/src/welcome.js) 打包，将脚本、开始页样式、横竖版 WebP 和许可嵌入 [frame.html](project/src/frame.html)，输出根目录唯一的发布文件。模板占位符各保留一次。点击 Start Game 后才初始化 [main.js](project/src/main.js)，测试模式 `#proof` 直接初始化游戏。新增资源要能随单文件离线使用。模块采用带 `.js` 后缀的显式相对导入，构建和测试路径集中在 [scripts/paths.cjs](project/scripts/paths.cjs)。

哈尔的站姿模型和贴图已导出到 `project/src/actors/howl.bin` 和 `howl.webp`，随 HTML 离线分发。常规构建无需 Blender。仅在需要从用户提供的修复版模型重新导出时，在仓库根目录运行以下命令。导出脚本不会保存对源文件的修改。

```powershell
blender --background --factory-startup --disable-autoexec docs/3d-main/3d-main/assets/howl/repaired/Howl_Repaired.blend --python-exit-code 1 --python project/scripts/export-howl.py
```

## 目录与职责

| 路径 | 内容 |
| --- | --- |
| `project/src/main.js`、`frame.html` | 场景装配、输入、每帧更新与渲染，以及页面结构和基础样式 |
| `project/src/core/` | `journey.js` 管移动和交互，`camera.js` 管视角，`thresholds.js`、`windows.js` 管门后预览与窗外实景 |
| `project/src/world/` | `regions.js` 地区定义，`paths.js` 道路与阻挡，`land.js` 地形、天空和地图装载，`maps/` 各地独有景物 |
| `project/src/castle/` | 城堡、老城和港湾小屋外观、客厅、二楼走廊、卧室、驾驶室、炉火。门的去向、交互点、房间边界与碰撞集中在 `interior.js` |
| `project/src/actors/` | `dandy.js` 稻草人，`folk.js` 邮差、面包师、观星老人和小狗，哈尔的轻量模型与贴图 |
| `project/src/story/` | `story.js` 主线，`progress.js` 章节起点和重置，`errands.js` 位置及触发条件，`post-office.js` 道具与人物调度，其他文件负责彩蛋、心脏、风灯和停战演出 |
| `project/src/ui/`、`audio/` | 地图、门盘、任务面板、印记手记、配乐与提示音 |
| `project/scripts/`、`project/tests/` | 构建与截图工具，单元测试、浏览器测试及公共辅助代码 |
| `prompt/` | 最初的设计提示词与 `refs/` 参考图。部分早期需求已被后续玩法更新取代 |
| `test/` | `logs/` 测试日志，`screenshots/` 测试时生成的截图，`previews/` 拼图与动图。静态截图可清理 |

## 运行机制与易错点

[main.js](project/src/main.js) 的 `frame()` 推进状态与镜头，`draw()`、`paint()` 渲染。四张户外地图共用 `out`。室内有客厅 `hall`、二楼走廊 `corridor`、卧室 `bed` 和驾驶室 `bridge` 四个场景。

客厅楼梯顶的星芒门 `stairs` 通往走廊。中段左侧的月牙蓝门 `bedroom` 通往卧室，尽头圆窗右侧的舵轮门 `bridge` 通往驾驶室。出口 `back` 和 `salon` 返回对应门前。走廊入口 `down` 回到客厅楼梯口。实景门靠图案辨认，地图和任务提示保留房间名称。

- `g.zone` 是当前空间，`g.region` 是实际地图，`g.dest` 是门盘选中的目的地。转盘选色与推门换地图分开发生。地图索引依次是 0 草坡、1 湖畔、2 老城、3 港湾，门盘顺时针顺序为 `[0, 1, 3, 2]`。
- 徒步直接控制镜头锚点。徒步和驾驶共用相对于镜头的移动向量。W/S 前后，A/D 横移，斜向速度归一化，拖动画面改变朝向。没有玩家模型，仍受家具、建筑与水岸碰撞限制。放梯和推门分两次互动。V 循环切换三种视角，拖动调整俯仰，滚轮或双指控制缩放。
- 生火恢复驾驶，送信解锁门盘。老城和港湾使用固定小屋（`g.town`），室外禁止驾驶和收放楼梯。走近室内船舵，地区和门盘同时回到草坡，保持停驻。玩家再按 E 才掌舵。
- 背景音乐和互动配乐共用一个 Web Audio 上下文，开关独立。`audio/music.js` 管播放和音量，`audio/cues.js` 管互动乐句。互动配乐默认开启，关闭时保存 `meadow.cues.muted`。只在动作成功时调用 `signal`，避免渲染和输入重复触发。
- 主线存入浏览器 `localStorage` 的 `meadow.fourLetters.v1`。进度由 `step`、送信阶段 `post`、拼信标记 `bound` 和缎带标记 `ribbon` 共同决定。四盏风灯、七颗星石和四地彩蛋分别使用 `mask`、`stars`、`secrets` 位掩码。
- `step === 7` 表示已经停战（`plot.peace`）。第四章的 `homecoming` 依次取 0、1、2、3，分别表示等待取戒指、已戴戒指、已接住流星、哈尔已归来。旧存档缺少该字段时从 0 开始。哈尔常驻客厅、彩蛋线索和归来回放以四章完成（`plot.finished`）为准。
- 旅行印记独立保存在 `meadow.stamps.1` 和 `meadow.stamps.map.<地区索引>`。按 Esc 或点右上角齿轮打开 `ui/settings.js`。重玩章节时 `story/progress.js` 仅回退剧情，保留印记、星石和彩蛋。完整重置仅删除本游戏的存档和四地印记。调整存档字段时为旧存档提供缺省值并更新读档测试。

## 如何扩展

1. **增加任务或对话**　先在 [errands.js](project/src/story/errands.js) 确定位置和触发范围，再检查 [story.js](project/src/story/story.js) 的 `nearby()`、`act()`、`goal()`。彩蛋由靠近后互动触发，通关后任务面板和手记显示线索与进度。同步维护 `briefing()`、`trail()`、`ui/chapters.js` 和 `ui/story-ui.js`。涉及物件和特写时再修改 `post-office.js`、`camera.js`。
2. **扩展地图**　先改 [regions.js](project/src/world/regions.js) 与 `world/maps/`，同步更新 `paths.js`、`land.js` 的 `install()` 和 `ui/atlas.js`。目前门盘、风灯和手记按四地设计。新增第五地时还需检查门盘扇区、`mask === 15`、彩蛋位数、任务计数及旧存档迁移。保留已有地图索引。
3. **改房间与出入口**　同步核对模型、`castle/interior.js` 的交互位置和通行范围、`core/thresholds.js` 的门后预览及 `core/windows.js` 的窗外视角。检查进出两个方向的半开门画面。

## 回归与排错

| 根目录命令 | 用途 |
| --- | --- |
| `npm --prefix project test` | 24 种点灯顺序、旧存档、地标可达性、走廊导航、驾驶与碰撞、门廊间隙。直接加载源码 |
| `npm --prefix project run test:browser` | 桌面和手机竖屏模拟，检查移动、视角、室内、投喂及断网运行 |
| `npm --prefix project run test:welcome` | 开始页、外链、时段与音乐切换、加载动画、键盘和触屏启动、刷新 |
| `npm --prefix project run test:audio` | 离线检查键盘和触屏互动的声音输出、独立静音、偏好保存和背景音乐 |
| `npm --prefix project run test:story` | 走通四章、重开和存档。追加 `-- desktop` 或 `-- mobile` 可只测一种尺寸 |
| `npm --prefix project run test:settings` | 设置菜单、重玩已解锁章节、取消与完整重置、其他存储键保护 |
| `npm --prefix project run test:move` | 视角、键盘及摇杆平移、斜向速度、拖动驾驶 |
| `npm --prefix project run test:doors` | 双向开门、走廊往返、三种视角、老城靠舵回草坡 |
| `npm --prefix project run test:helm` | 实时时钟下验证旧存档、靠舵、掌舵和离舵 |
| `npm --prefix project run test:secrets` | 四地彩蛋、通关后线索与计数、七星石和结局回放 |
| `npm --prefix project run test:play` | 实时操作稻草人对话、地图、进屋和翻书 |
| `npm --prefix project run verify` | 顺序运行构建、单元测试、浏览器基础路线和四章测试 |
| `npm --prefix project run previews` | 使用已有桌面截图生成拼图。四地实景使用历史地图截图，缺图会提示 |

浏览器测试读取根目录 HTML，改完源码请先构建。测试入口 [tests/run.cjs](project/tests/run.cjs) 同时输出终端和 `test/logs/<套件名>.log`，同一套件下次运行会更新该日志。截图清理后，如需生成拼图，先按 `project/scripts/previews.cjs` 中的文件名准备桌面截图。历史机位图不会由常规测试自动恢复。

大部分浏览器测试用 `HowlsCastle.html#proof` 开启手动时钟，`window.advance(seconds, paint)` 推进时间，`window.inspect()` 读取状态。正常游玩请移除 `#proof`。需要单独排查开场画面时，可运行 `npm --prefix project run capture -- '!start'`，图片写入 `test/screenshots/手动/gamestart.jpg`。
