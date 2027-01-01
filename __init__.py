"""Model Info Editor —— 模型库预览信息编辑 + 工作流侧边栏移动 / 新建文件夹。

不添加状态栏按钮；模型库树节点右键「修改预览信息」，
工作流浏览右键「移动到文件夹…」/ 空白处右键「新建文件夹」，并支持拖拽移动。
元数据保存到同名 .metadata.json（无则新建，有则增量更新），
预览图保存到同名 .png，与 ComfyUI Model Library / ComfyUI-Manager 约定一致。
"""

VERSION = "1.1.0"
WEB_DIRECTORY = "./web"
NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}

try:
    from server import PromptServer
    from .api import register_routes
    register_routes(PromptServer.instance)
    print(f"[model-info-editor] v{VERSION} loaded: 模型库预览信息编辑 + 工作流侧边栏移动/新建文件夹")
except Exception as e:
    print(f"[model-info-editor] 路由注册失败: {e}")

__all__ = ["VERSION", "WEB_DIRECTORY", "NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS"]
