# Model Info Editor

> Edit model / LoRA preview images and hover metadata directly from the ComfyUI Model Library context menu. No status bar or top-menu buttons are added.

在 ComfyUI 模型库的「模型 / LoRA」节点上右键，即可编辑该模型的预览图与悬停信息卡片。不添加状态栏、不占用顶部或侧边菜单。

## 功能

- **右键入口**：模型库中的模型 / LoRA 节点右键 →「修改预览信息」（文件夹与空白区域保留原生菜单）
- **文字信息**：显示标题、作者、触发词、标签、用途 / 提示、详细描述、基础模型、收藏、从列表排除
- **选择预览图**：
  - 「选择图片…」直接打开**生图输出文件夹**图片浏览器（按最新生成排序，支持缩略图点选、文件名筛选、刷新、加载更多）
  - 「本地文件…」选择任意本地图片，另支持拖拽与粘贴
  - 「清除」移除预览图（旧图移入备份目录，不直接删除）
- **悬停展示**：鼠标悬停在模型库条目上时，信息卡片同时展示预览图与上述文字信息
- **兼容性写法**：元数据落盘为同名 `.metadata.json`（无则新建、有则增量合并），同时双写 `notes`/`usage_hint`、`modelDescription`/`description`，兼容 ComfyUI-Manager 与 Model Library；预览图落盘为同名 `.png` / `.jpg` / `.webp`，符合 Model Library 预览规则
- **保存后自动刷新**模型库；不改动其他插件或模型权重文件

## 安装

**方式一：ComfyUI-Manager（Registry 上架后）**
在 Manager 中搜索 `model-info-editor` 安装，重启 ComfyUI。

**方式二：手动安装**
将本目录复制到 `<ComfyUI>/custom_nodes/comfyui-model-info-editor/`，重启 ComfyUI。
无需额外 `pip install`：仅使用 ComfyUI 自带的 `aiohttp`、`folder_paths`、`Pillow`。

## 使用

1. 打开右侧栏「模型库」，展开 `loras` 或 `checkpoints` 等目录。
2. 在任意模型 / LoRA 文件上右键，选择「修改预览信息」。
3. 填写文字字段；点「选择图片…」从生图输出目录挑一张作为预览图，或使用「本地文件…」/ 拖拽 / 粘贴。
4. 点「保存」，将鼠标悬停回该模型条目即可看到图文并茂的预览信息卡片。

## 文件落盘位置

| 内容 | 位置 | 说明 |
|---|---|---|
| 元数据 | `<模型名>.metadata.json` | 与模型同目录；无则新建，有则增量合并，保留原有字段 |
| 预览图 | `<模型名>.png` | 与模型同目录；也可识别 `<模型名>.preview.png` 等 ComfyUI 标准命名 |
| 旧预览图备份 | `.model_info_editor_backup/` | 替换或清除预览图时移入该子目录，不删除文件 |

## 兼容性与限制

- 已验证环境：ComfyUI 0.48.x + `comfyui-frontend-package` 1.61.17（Windows）。
- 前端右键菜单依赖模型库树 DOM 与 `/view_metadata` 字段；ComfyUI 前端大版本更新后可能需要重新对齐选择器与字段名。
- 生图输出图片浏览依赖 ComfyUI 资产系统 `/api/assets`（返回 `tags: ["output"]` 的记录）；若资产系统关闭会自动提示改用「本地文件…」。
- 浏览器安全限制不允许网页指定系统文件对话框的初始目录，因此「选择图片…」使用内置的输出目录图片面板，而非直接改动系统对话框路径。

## 安全说明

- 所有写操作限定在 `folder_paths` 登记的模型目录内，带路径白名单、真实大小写归真、目录穿越校验与原子替换。
- 不发起外部网络请求、不执行命令、不使用 `eval` / `exec`、无代码混淆。

## License

MIT（见 [LICENSE](LICENSE)）
