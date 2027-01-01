import { app } from "../../../scripts/app.js";

const API_BASE = "/model-info-editor";
const MENU_LABEL = "修改预览信息";
const MODEL_EXTS = /\.(safetensors|ckpt|pt|pt2|bin|pth|pkl|sft)$/i;
const OVERRIDES_KEY = "__comfyModelInfoOverrides";

const CSS = `
.mie-mask{position:fixed;inset:0;background:rgba(0,0,0,.62);z-index:100000;display:flex;align-items:center;justify-content:center;}
.mie-dialog{width:min(780px,94vw);max-height:90vh;overflow:hidden;display:flex;flex-direction:column;background:var(--comfy-menu-bg,#262626);color:var(--comfy-menu-text-color,#eee);border:1px solid #5a5a5a;border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.6);font-size:13px;}
.mie-head{padding:12px 16px;border-bottom:1px solid #4a4a4a;display:flex;align-items:center;justify-content:space-between;gap:12px;}
.mie-head b{font-size:14px;}
.mie-sub{font-size:11px;color:#9a9a9a;margin-top:3px;word-break:break-all;}
.mie-close{cursor:pointer;border:0;background:transparent;color:#ccc;font-size:20px;line-height:1;padding:2px 6px;}
.mie-close:hover{color:#fff;}
.mie-body{display:flex;gap:16px;padding:14px 16px;overflow:auto;}
.mie-left{width:230px;flex:none;display:flex;flex-direction:column;gap:8px;}
.mie-preview{width:100%;aspect-ratio:1/1;border:1px dashed #666;border-radius:8px;background:#1b1b1b;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#888;text-align:center;font-size:12px;}
.mie-preview img{width:100%;height:100%;object-fit:contain;}
.mie-preview.dragover{border-color:#5a90ff;background:#24304a;}
.mie-right{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px;}
.mie-row{display:flex;gap:8px;align-items:center;}
.mie-row>label{width:78px;flex:none;color:#bbb;font-size:12px;}
.mie-in,.mie-ta{flex:1;min-width:0;background:#1c1c1c;color:#e8e8e8;border:1px solid #5a5a5a;border-radius:5px;padding:6px 8px;font-size:12px;box-sizing:border-box;font-family:inherit;}
.mie-ta{resize:vertical;min-height:56px;line-height:1.45;}
.mie-checks{display:flex;gap:18px;align-items:center;padding:2px 0 2px 86px;}
.mie-checks label{display:flex;gap:5px;align-items:center;color:#ccc;cursor:pointer;}
.mie-btn{cursor:pointer;border:1px solid #666;border-radius:5px;background:#3a3a3a;color:#e8e8e8;padding:6px 11px;font-size:12px;white-space:nowrap;}
.mie-btn:hover{background:#4b4b4b;border-color:#8a8a8a;}
.mie-btn.primary{background:#2f6feb;border-color:#5a90ff;color:#fff;}
.mie-btn.primary:hover{background:#4a83f5;}
.mie-btn.ghost{background:transparent;}
.mie-foot{padding:10px 16px;border-top:1px solid #4a4a4a;display:flex;align-items:center;justify-content:space-between;gap:10px;}
.mie-path{font-size:11px;color:#888;word-break:break-all;flex:1;min-width:0;}
.mie-actions{display:flex;gap:8px;flex:none;}
.mie-menu{position:fixed;z-index:100001;min-width:190px;background:var(--comfy-menu-bg,#2b2b2b);color:var(--comfy-menu-text-color,#eee);border:1px solid #5a5a5a;border-radius:7px;box-shadow:0 8px 24px rgba(0,0,0,.5);padding:4px;}
.mie-menu-item{padding:7px 10px;border-radius:4px;cursor:pointer;display:flex;gap:8px;align-items:center;font-size:12px;}
.mie-menu-item:hover{background:#3d5585;}
.mie-toast{position:fixed;right:18px;bottom:18px;z-index:100003;background:#2b2b2b;color:#eee;border:1px solid #5a5a5a;border-radius:7px;padding:9px 14px;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:420px;}
.mie-toast.err{border-color:#c55;color:#ffb3b3;}
.mie-picker-mask{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:100001;display:flex;align-items:center;justify-content:center;}
.mie-picker{width:min(860px,94vw);max-height:86vh;display:flex;flex-direction:column;background:var(--comfy-menu-bg,#262626);color:var(--comfy-menu-text-color,#eee);border:1px solid #5a5a5a;border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.6);font-size:12px;}
.mie-picker-head{padding:11px 14px;border-bottom:1px solid #4a4a4a;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.mie-picker-head b{font-size:13px;}
.mie-picker-dir{font-size:11px;color:#999;flex:1;min-width:160px;word-break:break-all;}
.mie-picker-grid{padding:12px 14px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px;min-height:120px;align-content:start;}
.mie-thumb{border:1px solid #555;border-radius:6px;overflow:hidden;background:#1b1b1b;cursor:pointer;display:flex;flex-direction:column;}
.mie-thumb:hover{border-color:#5a90ff;background:#24304a;}
.mie-thumb img{width:100%;aspect-ratio:1/1;object-fit:cover;display:block;background:#141414;}
.mie-thumb span{padding:5px 6px;font-size:11px;color:#ccc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mie-picker-foot{padding:9px 14px;border-top:1px solid #4a4a4a;display:flex;align-items:center;justify-content:space-between;gap:8px;}
.mie-picker-empty{padding:30px 10px;color:#999;text-align:center;grid-column:1/-1;}
/* 工作流侧边栏移动 / 新建文件夹 */
.wm-menu{position:fixed;z-index:100002;min-width:210px;max-height:360px;overflow:auto;
        background:var(--comfy-menu-bg,#2b2b2b);color:var(--comfy-menu-text-color,#eee);
        border:1px solid #5a5a5a;border-radius:7px;box-shadow:0 8px 24px rgba(0,0,0,.55);padding:4px;}
      .wm-menu-head{padding:6px 10px 5px;font-size:11px;color:#999;border-bottom:1px solid #4a4a4a;margin-bottom:4px;}
      .wm-menu-item{padding:7px 10px;border-radius:4px;cursor:pointer;display:flex;gap:8px;align-items:center;font-size:12px;}
      .wm-menu-item:hover{background:#3d5585;}
      .wm-menu-empty{padding:8px 10px;font-size:12px;color:#999;}
      .wm-dialog-mask{position:fixed;inset:0;z-index:100004;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;}
      .wm-dialog{width:min(380px,92vw);background:var(--comfy-menu-bg,#2b2b2b);color:var(--comfy-menu-text-color,#eee);
        border:1px solid #5a5a5a;border-radius:9px;box-shadow:0 12px 36px rgba(0,0,0,.6);padding:14px 16px;font-size:13px;}
      .wm-dialog-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;}
      .wm-dialog-close{border:0;background:transparent;color:#aaa;font-size:19px;cursor:pointer;line-height:1;}
      .wm-dialog-close:hover{color:#fff;}
      .wm-dialog-sub{font-size:11px;color:#999;margin-bottom:10px;word-break:break-all;}
      .wm-dialog-input{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #666;border-radius:5px;
        background:rgba(0,0,0,.28);color:inherit;font-size:13px;outline:none;}
      .wm-dialog-input:focus{border-color:#5a90ff;}
      .wm-dialog-foot{display:flex;justify-content:flex-end;gap:8px;margin-top:12px;}
      .wm-btn{padding:6px 14px;border-radius:5px;border:1px solid #666;cursor:pointer;font-size:12px;color:inherit;background:#3a3a3a;}
      .wm-btn:hover{background:#4a4a4a;}
      .wm-btn.primary{background:#2f6feb;border-color:#5a90ff;color:#fff;}
      .wm-btn.primary:hover{background:#4883f5;}
      .wm-dialog-err{color:#ffb3b3;font-size:11px;min-height:15px;margin-top:6px;}
      .wm-drop-target{outline:2px solid #5a90ff!important;outline-offset:-2px;background:rgba(90,144,255,.2)!important;border-radius:5px;}
`;

function addCss() {
  if (document.getElementById("mie-css")) return;
  const s = document.createElement("style");
  s.id = "mie-css";
  s.textContent = CSS;
  document.head.appendChild(s);
}

async function apiCall(path, method = "GET", body) {
  const opt = { method };
  if (body !== undefined) {
    opt.headers = { "Content-Type": "application/json" };
    opt.body = JSON.stringify(body);
  }
  const resp = await app.api.fetchApi(API_BASE + path, opt);
  return await resp.json();
}

function toast(msg, isErr = false) {
  document.querySelectorAll(".mie-toast").forEach((n) => n.remove());
  const t = document.createElement("div");
  t.className = "mie-toast" + (isErr ? " err" : "");
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

/** 取右键所在的模型库「模型」树节点（排除文件夹）。 */
function getModelRow(el) {
  if (!(el instanceof Element)) return null;
  const li = el.closest("li.tree-explorer-item, li[role='treeitem']");
  if (!li) return null;
  return li.getAttribute("data-tree-node-type") === "folder" ? null : li;
}

/** 从模型节点 DOM 解析模型定位信息（优先缩略图 URL，精确含 path_index）。 */
function extractTarget(li) {
  if (!li) return null;
  // 1. 缩略图 span: background-image: url(/api/experiment/models/preview/<dir>/<idx>/<file>.webp)
  const icon = li.querySelector("[data-testid='tree-node-icon-image'], .model-lib-model-icon");
  if (icon) {
    const bg = icon.style.backgroundImage || getComputedStyle(icon).backgroundImage || "";
    const m = bg.match(/url\(["']?([^"')]+)["']?\)/);
    if (m) {
      const p = m[1].match(/\/api\/experiment\/models\/preview\/([^/]+)\/(\d+)\/(.+)$/);
      if (p) {
        return {
          directory: decodeURIComponent(p[1]),
          path_index: Number(p[2]),
          hint: decodeURIComponent(p[3]).replace(/\.webp$/i, ""),
          exact: true,
        };
      }
    }
  }
  // 2. data-testid="tree-node-root/loras/xxx.safetensors" 含完整相对路径
  //    拆分出目录与文件名，直接走 /get；含中文/括号的名称无缩略图时也能精确定位
  const tid = li.querySelector("[data-testid^='tree-node-root/']");
  if (tid) {
    const rel = tid.getAttribute("data-testid").slice("tree-node-root/".length);
    const parts = rel.split("/").filter(Boolean);
    const hint = parts.slice(1).join("/");
    if (parts.length >= 2 && hint && MODEL_EXTS.test(hint)) {
      return { directory: parts[0], path_index: 0, hint, exact: true };
    }
    if (rel && MODEL_EXTS.test(rel)) {
      return { directory: "", path_index: 0, hint: rel, exact: false };
    }
  }
  // 3. 兜底：显示名（无扩展名时后端 /locate 自动补）
  const label = li.getAttribute("aria-label") || (li.querySelector(".node-label") || {}).textContent || "";
  const text = String(label).trim();
  if (text) return { directory: "", path_index: 0, hint: text, exact: false };
  return null;
}

/** 判断右键是否发生在模型库树区域内。 */
function isInModelLibrary(e) {
  if (!(e.target instanceof Element)) return false;
  // 工作流侧边栏（浏览/搜索）也使用 .node-content，必须先排除，避免抢掉原生右键菜单
  if (e.target.closest(".comfyui-workflows-browse, .comfyui-workflows-search-panel")) return false;
  if (e.target.closest(".model-lib-tree-explorer")) return true;
  const tree = document.querySelector(".model-lib-tree-explorer");
  if (!tree) return false;
  const r = tree.getBoundingClientRect();
  return r.width > 0 && e.clientX >= r.left - 40 && e.clientX <= r.right + 12 &&
    e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4;
}

function closeFloatingMenus() {
  document.querySelectorAll(".mie-menu").forEach((n) => {
    if (n._mieAbort) n._mieAbort.abort();
    n.remove();
  });
}

function showFloatingMenu(x, y, onPick) {
  closeFloatingMenus();
  const menu = document.createElement("div");
  menu.className = "mie-menu";
  const ac = new AbortController();
  menu._mieAbort = ac;
  const item = document.createElement("div");
  item.className = "mie-menu-item";
  item.innerHTML = '<i class="pi pi-file-edit"></i><span></span>';
  item.querySelector("span").textContent = MENU_LABEL;
  item.onclick = (e) => {
    e.stopPropagation();
    closeFloatingMenus();
    onPick();
  };
  menu.appendChild(item);
  menu.style.left = Math.min(x, window.innerWidth - 210) + "px";
  menu.style.top = Math.min(y, window.innerHeight - 60) + "px";
  document.body.appendChild(menu);
  document.addEventListener("pointerdown", (ev) => {
    if (!menu.contains(ev.target)) closeFloatingMenus();
  }, { capture: true, signal: ac.signal });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") closeFloatingMenus();
  }, { signal: ac.signal });
}

function refreshModelLibrary() {
  const tree = document.querySelector(".model-lib-tree-explorer");
  if (!tree) return false;
  const panel = tree.closest(".comfyui-sidebar, aside, [role='complementary']") || tree.parentElement.parentElement;
  if (!panel) return false;
  const btn = [...panel.querySelectorAll("button[aria-label]")].find((b) =>
    /refresh|刷新/i.test(b.getAttribute("aria-label") || ""));
  if (btn) {
    btn.click();
    return true;
  }
  return false;
}

function valueOf(header, keys, fallback = "") {
  for (const k of keys) {
    if (header && header[k] !== undefined && header[k] !== null && String(header[k]).trim()) {
      return String(header[k]).trim();
    }
  }
  return fallback;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(",")[1] || "");
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

async function openEditor(target) {
  let detail;
  if (target.exact) {
    detail = await apiCall(`/get?directory=${encodeURIComponent(target.directory)}` +
      `&path_index=${target.path_index}&hint=${encodeURIComponent(target.hint)}`);
  } else {
    detail = await apiCall(`/locate?hint=${encodeURIComponent(target.hint)}`);
  }
  if (!detail || !detail.ok) {
    toast((detail && detail.msg) || "无法定位该模型", true);
    return;
  }

  const meta = detail.metadata || {};
  const head = detail.header_metadata || {};
  const initial = {
    title: meta.title || valueOf(head, ["modelspec.title", "title", "display_name", "name"], ""),
    author: meta.author || valueOf(head, ["modelspec.author", "author"], ""),
    trigger_phrase: meta.trigger_phrase || valueOf(head, ["modelspec.trigger_phrase", "trigger_phrase"], ""),
    tags: Array.isArray(meta.tags) ? meta.tags.join(", ") : (meta.tags || ""),
    notes: meta.notes || meta.usage_hint || valueOf(head, ["modelspec.usage_hint", "usage_hint"], ""),
    modelDescription: meta.modelDescription || meta.description || valueOf(head, ["modelspec.description", "description"], ""),
    base_model: meta.base_model || "",
    favorite: !!meta.favorite,
    exclude: !!meta.exclude,
  };
  let imageB64 = "";
  let removeImage = false;
  let previewUrl = detail.preview_url;

  const mask = document.createElement("div");
  mask.className = "mie-mask";
  mask.innerHTML = `
    <div class="mie-dialog">
      <div class="mie-head">
        <div><b>${MENU_LABEL}</b><div class="mie-sub"></div></div>
        <button class="mie-close" title="关闭">×</button>
      </div>
      <div class="mie-body">
        <div class="mie-left">
          <div class="mie-preview">暂无预览图<br>选择 / 拖拽 / 粘贴图片</div>
          <div class="mie-row"><button class="mie-btn" data-act="pick">选择图片…</button><button class="mie-btn ghost" data-act="local">本地文件…</button><button class="mie-btn ghost" data-act="clear">清除</button></div>
          <input type="file" accept="image/png,image/jpeg,image/webp" style="display:none">
          <div class="mie-sub" data-imgname></div>
        </div>
        <div class="mie-right">
          <div class="mie-row"><label>显示标题</label><input class="mie-in" data-k="title"></div>
          <div class="mie-row"><label>作者</label><input class="mie-in" data-k="author"></div>
          <div class="mie-row"><label>触发词</label><input class="mie-in" data-k="trigger_phrase" placeholder="例如 swlv999，无触发词留空"></div>
          <div class="mie-row"><label>标签</label><input class="mie-in" data-k="tags" placeholder="逗号分隔，例如 崩铁, 银狼, 角色"></div>
          <div class="mie-row"><label>用途 / 提示</label><textarea class="mie-ta" data-k="notes" placeholder="悬停卡片 Usage Hint / Manager notes"></textarea></div>
          <div class="mie-row"><label>详细描述</label><textarea class="mie-ta" data-k="modelDescription" placeholder="效果、强度、搭配建议等"></textarea></div>
          <div class="mie-row"><label>基础模型</label><input class="mie-in" data-k="base_model" placeholder="例如 Krea 2"></div>
          <div class="mie-checks">
            <label><input type="checkbox" data-k="favorite"> 收藏置顶</label>
            <label><input type="checkbox" data-k="exclude"> 从列表排除</label>
          </div>
        </div>
      </div>
      <div class="mie-foot">
        <div class="mie-path" data-path></div>
        <div class="mie-actions">
          <button class="mie-btn ghost" data-act="cancel">取消</button>
          <button class="mie-btn primary" data-act="save">保存</button>
        </div>
      </div>
    </div>`;

  mask.querySelector(".mie-sub").textContent = `${detail.directory} / ${detail.filename}` +
    (detail.has_metadata_json ? "  ·  已有 metadata.json（增量更新）" : "  ·  将新建 metadata.json");
  mask.querySelector("[data-path]").textContent = "元数据: " + detail.metadata_path;
  const previewBox = mask.querySelector(".mie-preview");
  const imgName = mask.querySelector("[data-imgname]");
  const fileInput = mask.querySelector("input[type=file]");

  function renderPreview() {
    if (imageB64) {
      previewBox.innerHTML = "";
      const im = document.createElement("img");
      im.src = "data:image/png;base64," + imageB64;
      previewBox.appendChild(im);
    } else if (removeImage) {
      previewBox.textContent = "已标记清除预览图（保存时移入备份目录）";
    } else if (previewUrl) {
      previewBox.innerHTML = "";
      const im = document.createElement("img");
      im.src = previewUrl + "&_=" + Date.now();
      previewBox.appendChild(im);
    } else {
      previewBox.textContent = "暂无预览图\n选择 / 拖拽 / 粘贴图片";
    }
    imgName.textContent = detail.preview_file ? `当前: ${detail.preview_file}` : "";
  }

  for (const [k, v] of Object.entries(initial)) {
    const el = mask.querySelector(`[data-k="${k}"]`);
    if (!el) continue;
    if (el.type === "checkbox") el.checked = !!v;
    else el.value = v == null ? "" : String(v);
  }
  renderPreview();

  async function acceptFile(file) {
    if (!file || !/^image\//.test(file.type)) return;
    if (file.size > 20 * 1024 * 1024) {
      toast("图片超过 20MB", true);
      return;
    }
    imageB64 = await fileToBase64(file);
    removeImage = false;
    imgName.textContent = "待保存: " + file.name;
    renderPreview();
  }

  fileInput.onchange = () => acceptFile(fileInput.files[0]);
  previewBox.addEventListener("dragover", (e) => {
    e.preventDefault();
    previewBox.classList.add("dragover");
  });
  previewBox.addEventListener("dragleave", () => previewBox.classList.remove("dragover"));
  previewBox.addEventListener("drop", (e) => {
    e.preventDefault();
    previewBox.classList.remove("dragover");
    acceptFile(e.dataTransfer.files[0]);
  });
  mask.addEventListener("paste", (e) => {
    for (const it of (e.clipboardData || {}).items || []) {
      if (it.type && it.type.startsWith("image/")) {
        acceptFile(it.getAsFile());
        break;
      }
    }
  });

  /** 点击「选择图片」时直接打开生图输出文件夹（基于 ComfyUI /api/assets 输出资产）。 */
  async function openOutputPicker() {
    const pmask = document.createElement("div");
    pmask.className = "mie-picker-mask";
    pmask.innerHTML = `
      <div class="mie-picker">
        <div class="mie-picker-head">
          <b>生图输出文件夹</b>
          <span class="mie-picker-dir" data-dir>加载中…</span>
          <input class="mie-in" data-filter placeholder="筛选文件名" style="flex:0 0 170px">
          <button class="mie-btn ghost" data-act="refresh">刷新</button>
          <button class="mie-btn ghost" data-act="close">×</button>
        </div>
        <div class="mie-picker-grid" data-grid><div class="mie-picker-empty">正在读取输出图片…</div></div>
        <div class="mie-picker-foot">
          <span class="mie-sub" data-count></span>
          <div class="mie-actions">
            <button class="mie-btn ghost" data-act="local">本地文件…</button>
            <button class="mie-btn" data-act="more" style="display:none">加载更多</button>
          </div>
        </div>
      </div>`;
    const grid = pmask.querySelector("[data-grid]");
    const dirEl = pmask.querySelector("[data-dir]");
    const countEl = pmask.querySelector("[data-count]");
    const moreBtn = pmask.querySelector('[data-act="more"]');
    const filterIn = pmask.querySelector("[data-filter]");
    let offset = 0;
    let hasMore = false;
    let loading = false;
    let filterTimer = null;

    async function load(append = false) {
      if (loading) return;
      loading = true;
      if (!append) {
        offset = 0;
        grid.innerHTML = '<div class="mie-picker-empty">正在读取输出图片…</div>';
      }
      moreBtn.style.display = "none";
      try {
        const qs = new URLSearchParams({
          tags_all: "output", sort: "created_at", order: "desc", limit: "60", offset: String(offset),
        });
        const name = filterIn.value.trim();
        if (name) qs.set("name_contains", name);
        const resp = await app.api.fetchApi("/api/assets?" + qs.toString());
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        const data = await resp.json();
        const list = data.assets || [];
        if (!append) grid.innerHTML = "";
        if (!list.length && !append) {
          grid.innerHTML = '<div class="mie-picker-empty">输出文件夹暂无图片，可用「本地文件…」选择</div>';
        }
        for (const a of list) {
          const src = a.preview_url || ("/api/view?type=output&filename=" + encodeURIComponent(a.name));
          const card = document.createElement("div");
          card.className = "mie-thumb";
          card.title = (a.metadata && a.metadata.file_path) || a.name;
          const im = document.createElement("img");
          im.src = src;
          im.loading = "lazy";
          const label = document.createElement("span");
          label.textContent = a.name;
          card.append(im, label);
          card.onclick = async () => {
            try {
              const r = await fetch(src);
              if (!r.ok) throw new Error("读取图片失败");
              const blob = await r.blob();
              const file = new File([blob], a.name, { type: blob.type || "image/png" });
              pmask.remove();
              await acceptFile(file);
            } catch (err) {
              toast("读取输出图片失败: " + (err.message || err), true);
            }
          };
          grid.appendChild(card);
          const fp = a.metadata && a.metadata.file_path;
          if (fp && dirEl.textContent === "加载中…") {
            const idx = Math.max(fp.lastIndexOf("\\"), fp.lastIndexOf("/"));
            dirEl.textContent = idx > 0 ? fp.slice(0, idx) : fp;
          }
        }
        offset += list.length;
        hasMore = !!data.has_more;
        countEl.textContent = `已显示 ${offset} / ${data.total ?? offset} 张`;
        if (hasMore) moreBtn.style.display = "";
        if (dirEl.textContent === "加载中…") dirEl.textContent = "ComfyUI 生图输出目录";
      } catch (err) {
        if (!append) {
          grid.innerHTML = '<div class="mie-picker-empty">无法读取输出文件夹，请使用「本地文件…」</div>';
          dirEl.textContent = "输出目录不可用";
        }
        toast("读取生图输出失败: " + (err.message || err), true);
      } finally {
        loading = false;
      }
    }

    const close = () => {
      clearTimeout(filterTimer);
      document.removeEventListener("keydown", onKey);
      pmask.remove();
    };
    function onKey(e) {
      if (e.key === "Escape") close();
    }
    pmask.querySelector('[data-act="close"]').onclick = close;
    pmask.querySelector('[data-act="refresh"]').onclick = () => load(false);
    pmask.querySelector('[data-act="local"]').onclick = () => { close(); fileInput.click(); };
    moreBtn.onclick = () => load(true);
    filterIn.oninput = () => { clearTimeout(filterTimer); filterTimer = setTimeout(() => load(false), 250); };
    pmask.onclick = (e) => { if (e.target === pmask) close(); };
    document.addEventListener("keydown", onKey);
    document.body.appendChild(pmask);
    load(false);
  }

  mask.querySelector('[data-act="pick"]').onclick = openOutputPicker;
  mask.querySelector('[data-act="local"]').onclick = () => fileInput.click();
  mask.querySelector('[data-act="clear"]').onclick = () => {
    imageB64 = "";
    removeImage = !!previewUrl;
    renderPreview();
  };
  mask.querySelector(".mie-close").onclick = () => mask.remove();
  mask.querySelector('[data-act="cancel"]').onclick = () => mask.remove();
  mask.onclick = (e) => {
    if (e.target === mask) mask.remove();
  };
  mask.querySelector('[data-act="save"]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = "保存中…";
    const metadata = {};
    for (const k of ["title", "author", "trigger_phrase", "tags", "notes", "modelDescription", "base_model"]) {
      metadata[k] = mask.querySelector(`[data-k="${k}"]`).value;
    }
    metadata.favorite = mask.querySelector('[data-k="favorite"]').checked;
    metadata.exclude = mask.querySelector('[data-k="exclude"]').checked;
    try {
      const r = await apiCall("/save", "POST", {
        directory: detail.directory,
        path_index: detail.path_index,
        hint: detail.filename,
        metadata,
        image: imageB64 ? { data: imageB64 } : null,
        remove_image: removeImage,
      });
      if (!r || !r.ok) throw new Error((r && r.msg) || "保存失败");
      window[OVERRIDES_KEY] = window[OVERRIDES_KEY] || {};
      window[OVERRIDES_KEY][`${detail.directory}/${detail.filename}`] = {
        title: r.metadata.title || "",
        author: r.metadata.author || "",
        description: r.metadata.description || "",
        usage_hint: r.metadata.usage_hint || "",
        trigger_phrase: r.metadata.trigger_phrase || "",
        tags: Array.isArray(r.metadata.tags) ? r.metadata.tags.join(",") : "",
      };
      mask.remove();
      const refreshed = refreshModelLibrary();
      toast(refreshed ? "已保存预览信息，模型库已刷新" : "已保存预览信息，请点模型库刷新按钮生效");
    } catch (err) {
      toast(err.message || "保存失败", true);
      btn.disabled = false;
      btn.textContent = "保存";
    }
  };
  document.body.appendChild(mask);
}

/* ===== 工作流侧边栏：移动 / 拖拽 / 新建文件夹（合并自 workflow-move-menu） ===== */
function initWorkflowMove(showToast) {

  const MENU_ATTR = "data-wm-item";
  let cache = { time: 0, paths: [], workflows: [] };
  let ctx = null;
  let picker = null;

  function closePicker() {
    if (picker) {
      picker.remove();
      picker = null;
    }
  }

  async function loadDirs(force) {
    if (!force && Date.now() - cache.time < 8000 && cache.paths.length) {
      return cache;
    }
    const [u, w] = await Promise.all([
      fetch("/api/userdata?dir=workflows&recurse=true&split=false&full_info=true").then((r) =>
        r.ok ? r.json() : []
      ),
      fetch("/api/workflows").then((r) => (r.ok ? r.json() : { data: [] })),
    ]);
    cache = {
      time: Date.now(),
      paths: (u || []).map((x) => x.path).filter((p) => typeof p === "string"),
      workflows: (w && w.data) || [],
    };
    return cache;
  }

  function dirname(p) {
    const i = p.lastIndexOf("/");
    return i < 0 ? "" : p.slice(0, i);
  }

  /** 从扁平树 DOM 推导当前节点父文件夹链（步长 24px，顶层 8px） */
  function parentChainFromDom(li, browse) {
    const items = [...browse.querySelectorAll(".tree-explorer-item")];
    const idx = items.indexOf(li);
    if (idx < 0) return [];
    const pad = parseFloat(li.style.paddingLeft) || 8;
    const level = Math.max(0, Math.round((pad - 8) / 24));
    const stack = [];
    for (let i = 0; i < idx; i++) {
      const el = items[i];
      const p = parseFloat(el.style.paddingLeft) || 8;
      const lv = Math.max(0, Math.round((p - 8) / 24));
      if (lv >= level) continue;
      stack[lv] = el.getAttribute("data-tree-node-type") === "folder"
        ? (el.getAttribute("aria-label") || "").trim()
        : "";
      stack.length = lv + 1;
    }
    return stack.slice(0, level).filter(Boolean);
  }

  function levelOf(el) {
    return Math.max(0, Math.round(((parseFloat(el.style.paddingLeft) || 8) - 8) / 24));
  }

  /** 从扁平树 DOM 推导某个节点（含自身）的完整路径链 */
  function chainFromDom(li, browse) {
    const items = [...browse.querySelectorAll(".tree-explorer-item")];
    const idx = items.indexOf(li);
    if (idx < 0) return [];
    const level = levelOf(li);
    const stack = [];
    for (let i = 0; i <= idx; i++) {
      const el = items[i];
      const lv = levelOf(el);
      if (lv > level) continue;
      if (lv < level) {
        if (stack[lv] !== undefined) stack.length = lv + 1;
        continue;
      }
      stack[lv] = el.getAttribute("data-tree-node-type") === "folder"
        ? (el.getAttribute("aria-label") || "").trim()
        : "";
      stack.length = lv + 1;
    }
    return stack.slice(0, level + 1).filter(Boolean);
  }

  /** 空白处右键：按最后一个可见条目推断目标文件夹 */
  function blankTargetDir(e, browse) {
    const items = [...browse.querySelectorAll(".tree-explorer-item")]
      .filter((li) => li.getBoundingClientRect().top <= e.clientY + 2);
    if (!items.length) return "";
    return chainFromDom(items[items.length - 1], browse).join("/");
  }

  function refreshSidebar() {
    const btn = document.querySelector('[data-testid="workflows-refresh-button"]');
    if (btn) btn.click();
    // ComfyUI 有时首刷仍带旧树，补一次延迟刷新确保源位置消失
    setTimeout(() => btn?.click(), 320);
  }

  /** 新建文件夹弹窗 */
  function showCreateDialog(targetDir) {
    closePicker();
    document.querySelectorAll(".wm-dialog-mask").forEach((n) => n.remove());
    const mask = document.createElement("div");
    mask.className = "wm-dialog-mask";
    mask.innerHTML = '<div class="wm-dialog">' +
      '<div class="wm-dialog-head"><b>新建文件夹</b><button type="button" class="wm-dialog-close">×</button></div>' +
      '<div class="wm-dialog-sub"></div>' +
      '<input class="wm-dialog-input" type="text" placeholder="输入文件夹名称" maxlength="80" />' +
      '<div class="wm-dialog-err"></div>' +
      '<div class="wm-dialog-foot"><button type="button" class="wm-btn cancel">取消</button><button type="button" class="wm-btn primary">创建</button></div>' +
      '</div>';
    const sub = mask.querySelector(".wm-dialog-sub");
    const input = mask.querySelector(".wm-dialog-input");
    const err = mask.querySelector(".wm-dialog-err");
    sub.textContent = "位置：" + (targetDir || "工作流根目录");
    const close = () => { ac.abort(); mask.remove(); };
    const ac = new AbortController();
    mask.querySelector(".wm-dialog-close").onclick = close;
    mask.querySelector(".cancel").onclick = close;
    mask.addEventListener("pointerdown", (ev) => { if (ev.target === mask) close(); }, { signal: ac.signal });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") close();
      if (ev.key === "Enter") submit();
    }, { signal: ac.signal });
    async function submit() {
      const name = input.value.trim();
      if (!name) { err.textContent = "请输入文件夹名称"; return; }
      err.textContent = "";
      try {
        const r = await fetch("/api/workflow-folder-create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dir: targetDir, name: name }),
        });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          err.textContent = j.error || ("创建失败 " + r.status);
          return;
        }
        cache.time = 0;
        close();
        refreshSidebar();
        showToast("已新建文件夹 " + name);
      } catch (ex) {
        err.textContent = ex.message || "创建失败";
      }
    }
    mask.querySelector(".primary").onclick = submit;
    document.body.appendChild(mask);
    setTimeout(() => input.focus(), 0);
  }

  /** 解析某个工作流 DOM 条目对应的相对路径（相对 workflows/） */
  async function resolveFromLi(li, browse) {
    if (!li || !browse) return null;
    const label = (li.getAttribute("aria-label") || "").trim();
    if (!label) return null;

    const data = await loadDirs(false);
    const chain = parentChainFromDom(li, browse).join("/");
    const wfs = data.workflows.filter((w) => typeof w.path === "string" && w.path.endsWith(".json"));
    let hit = wfs.find((w) => dirname(w.path) === chain && w.name === label);
    if (!hit) {
      hit = wfs.find((w) => w.path === (chain ? chain + "/" : "") + label + ".json");
    }
    if (!hit) {
      const sameName = wfs.filter((w) => w.name === label);
      if (sameName.length === 1) hit = sameName[0];
    }
    if (!hit) return null;
    return { srcPath: hit.path, fileName: hit.path.split("/").pop(), dir: dirname(hit.path) };
  }

  /** 解析右键命中的工作流文件相对路径（相对 workflows/） */
  async function resolveContext(e) {
    const li = e.target && e.target.closest
      ? e.target.closest("li.tree-explorer-item[data-tree-node-type='node']")
      : null;
    if (!li) return null;
    const browse = li.closest(".comfyui-workflows-browse, .comfyui-workflows-search-panel");
    return resolveFromLi(li, browse);
  }

  /** 列出某目录下的一级文件夹 */
  function subFoldersOf(paths, dir) {
    const prefix = dir ? dir + "/" : "";
    const set = new Set();
    for (const p of paths) {
      if (!p.startsWith(prefix)) continue;
      const rest = p.slice(prefix.length);
      const slash = rest.indexOf("/");
      if (slash > 0) set.add(rest.slice(0, slash));
    }
    return [...set].sort((a, b) => a.localeCompare(b, "zh"));
  }

  /** 构建选项：当前层级子文件夹 + 同级目录/上一级（当已在子目录时） */
  async function foldersAtLevel(dir, force) {
    const data = await loadDirs(force);
    const options = [];
    const children = subFoldersOf(data.paths, dir);
    for (const f of children) {
      options.push({ label: f, targetDir: dir ? dir + "/" + f : f, group: "current" });
    }
    if (dir) {
      const up = dirname(dir);
      options.push({ label: "↑ 上一级（" + (up || "根目录") + "）", targetDir: up, group: "sibling" });
      for (const f of subFoldersOf(data.paths, up)) {
        if (f === dir.split("/").pop()) continue;
        options.push({ label: f, targetDir: up ? up + "/" + f : f, group: "sibling" });
      }
    }
    return options;
  }

  function addRow(box, label, icon, onPick) {
    const item = document.createElement("div");
    item.className = "wm-menu-item";
    item.innerHTML = '<i class="' + icon + '"></i><span></span>';
    item.querySelector("span").textContent = label;
    item.onclick = async (ev) => {
      ev.stopPropagation();
      closePicker();
      await onPick();
    };
    box.appendChild(item);
  }

  function showPicker(x, y, options, onPick, headDir) {
    closePicker();
    const box = document.createElement("div");
    box.className = "wm-menu";
    const head = document.createElement("div");
    head.className = "wm-menu-head";
    const d = headDir === undefined ? (ctx ? ctx.dir : "") : headDir;
    head.textContent = d ? "当前层级：" + d : "当前层级：工作流根目录";
    box.appendChild(head);
    if (!options.length) {
      const empty = document.createElement("div");
      empty.className = "wm-menu-empty";
      empty.textContent = "当前层级没有文件夹";
      box.appendChild(empty);
    }
    let lastGroup = null;
    for (const opt of options) {
      if (opt.group !== lastGroup && lastGroup !== null) {
        const sep = document.createElement("div");
        sep.className = "wm-menu-head";
        sep.textContent = "同级 / 上级目录";
        box.appendChild(sep);
      }
      lastGroup = opt.group;
      addRow(box, opt.label, opt.group === "sibling" ? "pi pi-arrow-up-left" : "pi pi-folder",
        () => onPick(opt.targetDir));
    }
    document.body.appendChild(box);
    const rect = box.getBoundingClientRect();
    box.style.left = Math.max(4, Math.min(x, window.innerWidth - rect.width - 8)) + "px";
    box.style.top = Math.max(4, Math.min(y, window.innerHeight - rect.height - 8)) + "px";
    picker = box;
    const ac = new AbortController();
    box._wmAbort = ac;
    document.addEventListener("pointerdown", (ev) => {
      if (!box.contains(ev.target)) closePicker();
    }, { signal: ac.signal, once: true });
  }

  async function performMove(info, targetDir) {
    if (!info) return;
    const folder = targetDir || "";
    if (folder === info.dir) { showToast("已在目标文件夹"); return; }
    const dest = (folder ? folder + "/" : "") + info.fileName;
    try {
      const r = await fetch("/api/workflow-move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ src: info.srcPath, dest: dest }),
      });
      if (!r.ok) {
        const txt = await r.text().catch(() => "");
        throw new Error(r.status === 409 ? "目标文件夹已存在同名工作流" : (txt || "移动失败 " + r.status));
      }
      cache.time = 0;
      refreshSidebar();
      showToast("已移动到 " + (folder || "根目录"));
    } catch (err) {
      showToast(err.message || "移动失败", true);
    }
  }

  async function moveTo(targetDir) {
    await performMove(ctx, targetDir);
  }

  /* ===== 拖拽移动：把工作流节点直接拖到文件夹上 ===== */
  let dragSrc = null;
  let dropHigh = null;

  function clearDropHighlight() {
    if (dropHigh) { dropHigh.classList.remove("wm-drop-target"); dropHigh = null; }
  }

  function dropInfo(e) {
    let el = e.target && e.target.closest ? e.target : null;
    // ComfyUI 拖拽时会用 [data-pdnd-honey-pot] 浮层接管事件，按坐标穿透到真实节点
    if (!el || el.closest("[data-pdnd-honey-pot]")) {
      el = document.elementFromPoint(e.clientX, e.clientY);
    }
    if (!el) return null;
    const browse = el.closest(".comfyui-workflows-browse");
    if (!browse) return null;
    const fileNode = el.closest("li.tree-explorer-item[data-tree-node-type='node']");
    if (fileNode) {
      // 拖到某个工作流上 = 移入它所在的文件夹
      return { el: fileNode, dir: chainFromDom(fileNode, browse).join("/"), onFolder: true };
    }
    const folder = el.closest("li.tree-explorer-item[data-tree-node-type='folder']");
    if (folder) return { el: folder, dir: chainFromDom(folder, browse).join("/"), onFolder: true };
    if (el.closest("li.tree-explorer-item")) return null;
    return { el: browse, dir: "", onFolder: false };
  }

  function setupDragDrop() {
    document.addEventListener("dragstart", (e) => {
      const li = e.target && e.target.closest
        ? e.target.closest("li.tree-explorer-item[data-tree-node-type='node']")
        : null;
      const browse = li && li.closest(".comfyui-workflows-browse");
      if (!browse) return;
      // 不阻止原生 dragstart，保持「拖到画布打开」可用
      dragSrc = { li, browse };
    }, true);

    document.addEventListener("dragover", (e) => {
      if (!dragSrc) return;
      const t = dropInfo(e);
      if (!t) { clearDropHighlight(); return; }
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      if (dropHigh !== t.el) {
        clearDropHighlight();
        dropHigh = t.el;
        t.el.classList.add("wm-drop-target");
      }
    }, true);

    document.addEventListener("drop", async (e) => {
      if (!dragSrc) return;
      const t = dropInfo(e);
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      const src = dragSrc;
      const info = await resolveFromLi(src.li, src.browse);
      clearDropHighlight();
      dragSrc = null;
      if (!info) { showToast("无法识别拖动的工作流", true); return; }
      if (t.onFolder) {
        await performMove(info, t.dir);
      } else {
        // 拖到空白处：弹目标选择（含根目录），避免误判层级
        let opts = [{ label: "工作流根目录", targetDir: "", group: "current" }];
        try {
          opts = opts.concat(await foldersAtLevel("", false));
        } catch (err) { showToast("读取目录失败", true); }
        showPicker(e.clientX, e.clientY, opts, (d) => performMove(info, d), "");
      }
    }, true);

    document.addEventListener("dragend", () => {
      clearDropHighlight();
      dragSrc = null;
    }, true);
  }

  function clearInjected() {
    document.querySelectorAll('[data-reka-menu-content] [data-wm-item="1"]').forEach((n) => n.remove());
  }

  function injectMenuItem(x, y) {
    clearInjected();
    const menu = document.querySelector('[data-reka-menu-content][role="menu"]');
    if (!menu || !ctx) return false;
    const item = document.createElement("div");
    item.setAttribute(MENU_ATTR, "1");
    item.setAttribute("role", "menuitem");
    item.setAttribute("data-reka-collection-item", "");
    item.setAttribute("tabindex", "-1");
    item.className = "flex min-h-8 cursor-default items-center gap-2 rounded-md px-3 py-1.5 text-sm outline-none data-highlighted:bg-accent";
    item.innerHTML = '<i class="icon-[lucide--folder-input]"></i><span class="min-w-0 flex-1"><span class="block truncate">移动到文件夹…</span></span>';
    item.onclick = async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      clearInjected();
      menu.close?.();
      let folders = [];
      try { folders = await foldersAtLevel(ctx.dir, false); } catch (err) { showToast("读取目录失败", true); }
      showPicker(x, y, folders, moveTo);
    };
    menu.appendChild(item);
    return true;
  }

  function init() {

      setupDragDrop();
      document.addEventListener("contextmenu", async (e) => {
        closePicker();
        clearInjected();
        document.querySelectorAll(".wm-dialog-mask").forEach((n) => n.remove());
        ctx = null;
        const browse = e.target && e.target.closest
          ? e.target.closest(".comfyui-workflows-browse")
          : null;
        if (!browse) return;
        const onItem = !!e.target.closest("li.tree-explorer-item");
        const onNode = !!e.target.closest("li.tree-explorer-item[data-tree-node-type='node']");
        if (!onNode) {
          // 文件夹与文件条目保留原生菜单；空白处无原生菜单，自建「新建文件夹」
          if (onItem) return;
          e.preventDefault();
          showCreateDialog(blankTargetDir(e, browse));
          return;
        }
        try {
          ctx = await resolveContext(e);
        } catch (err) {
          console.warn("[workflow-move-menu] 解析右键目标失败", err);
        }
        if (!ctx) return;
        const x = e.clientX, y = e.clientY;
        let tries = 0;
        const timer = setInterval(() => {
          tries++;
          if (injectMenuItem(x, y) || tries > 12) clearInterval(timer);
        }, 25);
      }, true);
      document.addEventListener("pointerdown", (e) => {
        if (picker && !picker.contains(e.target)) closePicker();
      }, true);
  }
  return init;
}

app.registerExtension({
  name: "Comfy.ModelInfoEditor",
  init() {
    addCss();
    initWorkflowMove(toast)();

    // 让原生模型库悬停卡片读取我们写入的 .metadata.json 文字信息
    try {
      const origFetchApi = app.api.fetchApi.bind(app.api);
      app.api.fetchApi = async (route, options) => {
        const resp = await origFetchApi(route, options);
        // 兼容 /view_metadata/ 与 /api/view_metadata/ 两种路由；
        // 官方 LoRA 的 safetensors 无 __metadata__ 头时后端返回 404，也需用 .metadata.json 补齐
        const META_PREFIX = "/view_metadata/";
        if (typeof route !== "string" || resp.status >= 500) return resp;
        const pos = route.indexOf(META_PREFIX);
        if (pos === -1) return resp;
        try {
          const tail = route.slice(pos + META_PREFIX.length);
          const qIndex = tail.indexOf("?");
          const dir = decodeURIComponent((qIndex === -1 ? tail : tail.slice(0, qIndex)).split("/")[0]);
          const filename = new URLSearchParams(qIndex === -1 ? "" : tail.slice(qIndex + 1)).get("filename") || "";
          const key = `${dir}/${filename}`;
          let extra = (window[OVERRIDES_KEY] || {})[key] || null;
          let previewUrl = "";
          if (filename) {
            const gr = await fetch(`${API_BASE}/get?directory=${encodeURIComponent(dir)}&hint=${encodeURIComponent(filename)}`);
            if (gr.ok) {
              const gd = await gr.json();
              if (gd.ok) {
                previewUrl = gd.preview_url || "";
                if (!extra && gd.metadata && Object.keys(gd.metadata).length) {
                  const m = gd.metadata;
                  extra = {
                    title: m.title || "",
                    author: m.author || "",
                    description: m.description || m.modelDescription || "",
                    usage_hint: m.usage_hint || m.notes || "",
                    trigger_phrase: m.trigger_phrase || "",
                    tags: Array.isArray(m.tags) ? m.tags.join(",") : "",
                  };
                }
              }
            }
          }
          if (extra || previewUrl) {
            // 部分官方 LoRA 的 safetensors 无 __metadata__ 头，/view_metadata 返回空 body，
            // 此时 .json() 会抛错导致整段注入被跳过；空 body 视为 {}
            let body = {};
            try { body = await resp.clone().json(); } catch (_) { body = {}; }
            const merged = { ...(body || {}) };
            for (const [k, v] of Object.entries(extra || {})) {
              merged[k] = v;
              if (v) merged["modelspec." + k] = v;
              else delete merged["modelspec." + k];
            }
            // 模型库悬停卡片 ModelPreview 仅在 modelDef.image 存在时展示图片
            if (previewUrl) {
              merged.thumbnail = previewUrl;
              merged.image = previewUrl;
              merged["modelspec.thumbnail"] = previewUrl;
              merged["modelspec.image"] = previewUrl;
            }
            return new Response(JSON.stringify(merged), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
        } catch (_) { /* 合并失败则沿用原始响应 */ }
        return resp;
      };
    } catch (err) {
      console.warn("[model-info-editor] 悬停元数据合并未启用", err);
    }

    // 在模型库树区域接管右键并弹出「修改预览信息」；其他区域保持原生菜单
    // 不添加任何状态栏元素
    document.addEventListener("contextmenu", (e) => {
      closeFloatingMenus();
      if (!isInModelLibrary(e)) return;
      const li = getModelRow(e.target);
      if (!li) return; // 文件夹与空白区域保留原生菜单
      const target = extractTarget(li);
      e.preventDefault();
      e.stopPropagation();
      showFloatingMenu(e.clientX, e.clientY, () => {
        if (!target) {
          toast("无法定位该模型，请右键具体的模型或 LoRA 文件", true);
          return;
        }
        openEditor(target).catch((err) => toast(String(err), true));
      });
    }, true);
  },
});
