"""Model Info Editor —— 在 ComfyUI 模型库右键编辑模型 / LoRA 预览信息。

不添加状态栏按钮；仅在模型库树节点右键菜单追加「修改预览信息」。
元数据保存到同名 .metadata.json（无则新建，有则增量更新），
预览图保存到同名 .png，与 ComfyUI Model Library / ComfyUI-Manager 约定一致。
"""

VERSION = "1.0.0"
WEB_DIRECTORY = "./web"

try:
    from server import PromptServer
    from .api import register_routes
    register_routes(PromptServer.instance)
    print(f"[model-info-editor] v{VERSION} loaded: 模型库右键预览信息编辑")
except Exception as e:
    print(f"[model-info-editor] 路由注册失败: {e}")

__all__ = ["VERSION", "WEB_DIRECTORY"]
