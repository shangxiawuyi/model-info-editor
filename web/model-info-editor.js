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
  if (e.target instanceof Element) {
    if (e.target.closest(".model-lib-tree-explorer, li.tree-explorer-item, .node-content")) return true;
  }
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

app.registerExtension({
  name: "Comfy.ModelInfoEditor",
  init() {
    addCss();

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
