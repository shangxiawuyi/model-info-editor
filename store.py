"""模型预览信息编辑器的文件读写逻辑。

数据落盘位置（与 ComfyUI / ComfyUI-Manager 的现有约定一致）：
  - <模型名>.metadata.json : Manager 标准 sidecar，无则新建、有则增量合并
  - <模型名>.png           : Model Library 悬停卡片读取的同名预览图

所有写操作都限定在 folder_paths 登记的模型目录内，且采用原子替换；
替换预览图时不删除旧图，而是移入同目录的 .model_info_editor_backup/ 备份子目录。
"""

from __future__ import annotations

import base64
import io
import json
import os
import re
import time
from pathlib import Path

import folder_paths
from PIL import Image

FOLDER_BLACKLIST = {"configs", "custom_nodes"}
IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".webp")
BACKUP_DIRNAME = ".model_info_editor_backup"
MAX_IMAGE_BYTES = 20 * 1024 * 1024
MAX_IMAGE_SIDE = 2048

TEXT_FIELDS = (
    "title", "author", "description", "usage_hint", "trigger_phrase",
    "notes", "modelDescription", "base_model", "preview_url",
)
BOOL_FIELDS = ("favorite", "exclude")


class StoreError(Exception):
    pass


def _model_exts():
    return {e.lower() for e in folder_paths.supported_pt_extensions}


def get_base_folder(directory: str, path_index: int):
    if directory in FOLDER_BLACKLIST or directory not in folder_paths.folder_names_and_paths:
        raise StoreError(f"不允许的模型目录: {directory}")
    folders = folder_paths.folder_names_and_paths[directory][0]
    if not isinstance(path_index, int) or path_index < 0 or path_index >= len(folders):
        raise StoreError(f"无效的目录索引: {path_index}")
    base = os.path.abspath(folders[path_index])
    if not os.path.isdir(base):
        raise StoreError(f"目录不存在: {base}")
    return base


def _normalize_hint(hint: str) -> str:
    hint = str(hint or "").strip().replace("\\", "/")
    hint = hint.lstrip("/")
    if hint.lower().endswith(".webp"):
        hint = hint[:-5]
    if not hint or ".." in hint.split("/"):
        raise StoreError("无效的模型文件名")
    return hint


def resolve_model(directory: str, path_index: int, hint: str) -> dict:
    """根据前端给出的目录、索引与文件名线索定位真实模型文件。"""
    base = get_base_folder(directory, path_index)
    hint = _normalize_hint(hint)
    exts = _model_exts()

    stem = None
    candidates = []
    lower = hint.lower()
    matched_ext = next((e for e in sorted(exts, key=len, reverse=True) if lower.endswith(e)), None)
    if matched_ext:
        stem = hint[:-len(matched_ext)]
        candidates = [hint]
    else:
        stem = hint
        candidates = [hint + e for e in (".safetensors", ".ckpt", ".pt", ".pt2", ".bin", ".pth", ".pkl", ".sft")]
        candidates += [hint + e for e in sorted(exts) if e not in (".safetensors", ".ckpt", ".pt", ".pt2", ".bin", ".pth", ".pkl", ".sft")]

    for cand in candidates:
        full = _exact_case_path(base, cand)
        if full is None:
            continue
        if not folder_paths.is_within_directory(base, full):
            continue
        if os.path.isfile(full) and os.path.splitext(full)[1].lower() in exts:
            return _model_info(directory, path_index, base, full)

    raise StoreError(f"找不到模型文件: {hint}")


def _exact_case_path(base: str, rel_candidate: str):
    """逐段匹配真实文件名大小写，避免 Windows 上生成错误大小写的 sidecar 文件。"""
    cur = base
    real_parts = []
    for part in rel_candidate.replace("\\", "/").split("/"):
        if not part or part == ".":
            continue
        if not os.path.isdir(cur):
            return None
        try:
            entries = os.listdir(cur)
        except OSError:
            return None
        hit = next((e for e in entries if e.lower() == part.lower()), None)
        if hit is None:
            return None
        real_parts.append(hit)
        cur = os.path.join(cur, hit)
    return os.path.normpath(os.path.join(base, *real_parts)) if real_parts else None


def locate_anywhere(hint: str) -> dict:
    """当无法从缩略图 URL 得到目录时，在所有允许的模型目录中按名称定位。"""
    errors = []
    clean = _normalize_hint(hint).replace("\\", "/")
    hints = [hint]
    # 前端 data-testid 线索可能带 "loras/xxx.safetensors" 前缀，先按该目录精确解析
    if "/" in clean:
        head, tail = clean.split("/", 1)
        if head in folder_paths.folder_names_and_paths and tail:
            folders = folder_paths.folder_names_and_paths[head][0]
            for idx in range(len(folders)):
                try:
                    return resolve_model(head, idx, tail)
                except StoreError as exc:
                    errors.append(str(exc))
        hints.append(clean.rsplit("/", 1)[-1])
    for cand in hints:
        for directory in folder_paths.folder_names_and_paths:
            if directory in FOLDER_BLACKLIST:
                continue
            folders = folder_paths.folder_names_and_paths[directory][0]
            for idx in range(len(folders)):
                try:
                    return resolve_model(directory, idx, cand)
                except StoreError as exc:
                    errors.append(str(exc))
    raise StoreError(f"找不到模型文件: {hint}")


def _model_info(directory: str, path_index: int, base: str, full: str) -> dict:
    rel = os.path.relpath(full, base).replace("\\", "/")
    stem = full[: -len(os.path.splitext(full)[1])]
    return {
        "directory": directory,
        "path_index": path_index,
        "filename": rel,
        "file_path": full,
        "stem": stem,
        "metadata_path": stem + ".metadata.json",
        "previews": find_previews(full),
    }


def find_previews(full_path: str) -> list[str]:
    """与 app/model_manager.py 的 get_model_previews 同名规则保持一致。"""
    stem = full_path[: -len(os.path.splitext(full_path)[1])]
    dirname = os.path.dirname(full_path)
    if not os.path.isdir(dirname):
        return []
    prefix = os.path.basename(stem) + "."
    found = []
    for name in sorted(os.listdir(dirname)):
        if not name.startswith(prefix):
            continue
        p = os.path.join(dirname, name)
        if not os.path.isfile(p):
            continue
        if os.path.splitext(p)[1].lower() not in IMAGE_EXTS:
            continue
        s = p[: -len(os.path.splitext(p)[1])]
        if s == stem or s == stem + ".preview":
            found.append(p)
    # .png 优先，便于覆盖目标统一
    found.sort(key=lambda p: (0 if p.lower().endswith(".png") else 1, p.lower()))
    return found


def read_metadata(full_path: str) -> dict:
    stem = full_path[: -len(os.path.splitext(full_path)[1])]
    mp = Path(stem + ".metadata.json")
    if not mp.is_file():
        return {}
    try:
        d = json.loads(mp.read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except Exception as exc:
        raise StoreError(f"现有 metadata.json 解析失败: {exc}")


def _atomic_write_text(path: Path, text: str):
    tmp = path.with_name(path.name + f".tmp.{os.getpid()}")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def _atomic_write_bytes(path: Path, data: bytes):
    tmp = path.with_name(path.name + f".tmp.{os.getpid()}")
    tmp.write_bytes(data)
    os.replace(tmp, path)


def save_metadata(full_path: str, updates: dict) -> dict:
    """增量合并更新 metadata.json：保留既有字段，不覆盖未提交的键。"""
    if not isinstance(updates, dict):
        raise StoreError("metadata 必须是对象")
    stem = full_path[: -len(os.path.splitext(full_path)[1])]
    d = read_metadata(full_path)

    explicit = set(updates.keys())
    for k in TEXT_FIELDS:
        if k in updates and updates[k] is not None:
            d[k] = str(updates[k]).strip()
    for k in BOOL_FIELDS:
        if k in updates:
            d[k] = bool(updates[k])

    if "tags" in updates:
        v = updates["tags"]
        if isinstance(v, str):
            tags = [t.strip() for t in re.split(r"[,，\n]", v) if t.strip()]
        elif isinstance(v, list):
            tags = [str(t).strip() for t in v if str(t).strip()]
        else:
            tags = []
        # 去重保序
        d["tags"] = list(dict.fromkeys(tags))

    # ComfyUI Manager 与 Model Library 悬停卡片的字段互相同步
    if "notes" in explicit and "usage_hint" not in explicit:
        d["usage_hint"] = d.get("notes", "")
    if "usage_hint" in explicit and "notes" not in explicit:
        d["notes"] = d.get("usage_hint", "")
    if "modelDescription" in explicit and "description" not in explicit:
        d["description"] = d.get("modelDescription", "")
    if "description" in explicit and "modelDescription" not in explicit:
        d["modelDescription"] = d.get("description", "")

    mp = Path(stem + ".metadata.json")
    _atomic_write_text(mp, json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    return d


def _backup_existing_previews(full_path: str, keep: str | None = None) -> list[str]:
    """把旧预览图移入备份子目录（不删除任何文件），返回被移走的文件名。"""
    stem = full_path[: -len(os.path.splitext(full_path)[1])]
    dirname = os.path.dirname(full_path)
    backup_dir = os.path.join(dirname, BACKUP_DIRNAME)
    moved = []
    for p in find_previews(full_path):
        if keep and os.path.normcase(p) == os.path.normcase(keep):
            continue
        os.makedirs(backup_dir, exist_ok=True)
        name = os.path.basename(p)
        ts = time.strftime("%Y%m%d_%H%M%S")
        dest = os.path.join(backup_dir, f"{ts}_{name}")
        i = 1
        while os.path.exists(dest):
            dest = os.path.join(backup_dir, f"{ts}_{i}_{name}")
            i += 1
        os.replace(p, dest)
        moved.append(name)
    return moved


def save_preview(full_path: str, image_b64: str) -> dict:
    try:
        raw = base64.b64decode(image_b64, validate=True)
    except Exception as exc:
        raise StoreError(f"图片 base64 无效: {exc}")
    if not raw or len(raw) > MAX_IMAGE_BYTES:
        raise StoreError("图片为空或超过 20MB")
    try:
        img = Image.open(io.BytesIO(raw))
        img.load()
    except Exception as exc:
        raise StoreError(f"无法识别图片: {exc}")

    if max(img.size) > MAX_IMAGE_SIDE:
        img.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE), Image.Resampling.LANCZOS)
    out = io.BytesIO()
    img.save(out, format="PNG")
    stem = full_path[: -len(os.path.splitext(full_path)[1])]
    target = Path(stem + ".png")
    moved = _backup_existing_previews(full_path, keep=str(target))
    _atomic_write_bytes(target, out.getvalue())
    return {"preview_file": target.name, "backed_up": moved, "size": len(out.getvalue())}


def remove_preview(full_path: str) -> dict:
    moved = _backup_existing_previews(full_path)
    return {"preview_file": "", "backed_up": moved}


def clear_server_cache():
    try:
        from server import PromptServer
        mgr = getattr(PromptServer.instance, "model_file_manager", None)
        if mgr is not None:
            mgr.clear_cache()
    except Exception:
        pass
