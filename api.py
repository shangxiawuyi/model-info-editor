"""模型预览信息编辑器 HTTP 路由。"""

from __future__ import annotations

import json
import os
import urllib.parse

from aiohttp import web

from . import store


def _args_from_query(query) -> tuple[str, int, str]:
    directory = query.get("directory", "")
    try:
        path_index = int(query.get("path_index", "0"))
    except (TypeError, ValueError):
        raise store.StoreError("path_index 必须是整数")
    hint = query.get("hint", "") or query.get("filename", "")
    if not directory or not hint:
        raise store.StoreError("缺少 directory 或 hint")
    return directory, path_index, hint


def _preview_url(info: dict) -> str:
    previews = info.get("previews") or []
    if not previews:
        return ""
    qs = urllib.parse.urlencode({
        "directory": info["directory"],
        "path_index": info["path_index"],
        "hint": info["filename"],
        "t": int(os.path.getmtime(previews[0])),
    })
    return f"/model-info-editor/preview?{qs}"


def _header_metadata(full_path: str) -> dict:
    if not full_path.lower().endswith(".safetensors"):
        return {}
    try:
        import comfy.utils
        raw = comfy.utils.safetensors_header(full_path, max_size=1024 * 1024)
        if not raw:
            return {}
        d = json.loads(raw)
        meta = d.get("__metadata__", {})
        return meta if isinstance(meta, dict) else {}
    except Exception:
        return {}


def _detail(info: dict, metadata: dict) -> dict:
    return {
        "ok": True,
        "directory": info["directory"],
        "path_index": info["path_index"],
        "filename": info["filename"],
        "file_path": info["file_path"],
        "metadata_path": info["metadata_path"],
        "has_metadata_json": os.path.isfile(info["metadata_path"]),
        "preview_file": os.path.basename(info["previews"][0]) if info["previews"] else "",
        "preview_url": _preview_url(info),
        "metadata": metadata,
        "header_metadata": _header_metadata(info["file_path"]),
    }


def register_routes(server):
    r = server.routes

    @r.get("/model-info-editor/get")
    async def get_info(request):
        try:
            directory, path_index, hint = _args_from_query(request.query)
            info = store.resolve_model(directory, path_index, hint)
            return web.json_response(_detail(info, store.read_metadata(info["file_path"])))
        except store.StoreError as exc:
            return web.json_response({"ok": False, "msg": str(exc)}, status=400)
        except Exception as exc:
            return web.json_response({"ok": False, "msg": f"读取失败: {exc}"}, status=500)

    @r.get("/model-info-editor/locate")
    async def locate_info(request):
        hint = request.query.get("hint", "")
        if not hint:
            return web.json_response({"ok": False, "msg": "缺少 hint"}, status=400)
        try:
            info = store.locate_anywhere(hint)
            return web.json_response(_detail(info, store.read_metadata(info["file_path"])))
        except store.StoreError as exc:
            return web.json_response({"ok": False, "msg": str(exc)}, status=404)
        except Exception as exc:
            return web.json_response({"ok": False, "msg": f"定位失败: {exc}"}, status=500)

    @r.post("/model-info-editor/save")
    async def save_info(request):
        try:
            body = await request.json()
            if not isinstance(body, dict):
                raise store.StoreError("请求体必须是 JSON 对象")
            directory, path_index, hint = _args_from_query(body)
            info = store.resolve_model(directory, path_index, hint)
            metadata = body.get("metadata") or {}
            image = body.get("image")
            remove_image = bool(body.get("remove_image", False))

            preview_result = None
            if isinstance(image, dict) and image.get("data"):
                preview_result = store.save_preview(info["file_path"], str(image["data"]))
            elif remove_image:
                preview_result = store.remove_preview(info["file_path"])

            merged = store.save_metadata(info["file_path"], metadata)
            store.clear_server_cache()

            # 重新解析以获取最新预览图
            fresh = store.resolve_model(directory, path_index, info["filename"])
            detail = _detail(fresh, merged)
            detail["preview_result"] = preview_result
            return web.json_response(detail)
        except store.StoreError as exc:
            return web.json_response({"ok": False, "msg": str(exc)}, status=400)
        except Exception as exc:
            return web.json_response({"ok": False, "msg": f"保存失败: {exc}"}, status=500)

    @r.get("/model-info-editor/preview")
    async def get_preview(request):
        try:
            directory, path_index, hint = _args_from_query(request.query)
            info = store.resolve_model(directory, path_index, hint)
            if not info["previews"]:
                return web.Response(status=404)
            return web.FileResponse(
                info["previews"][0],
                headers={"Cache-Control": "no-store, max-age=0"},
            )
        except store.StoreError:
            return web.Response(status=400)
        except Exception:
            return web.Response(status=404)
