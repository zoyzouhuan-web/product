// popup.js
const $ = (id) => document.getElementById(id);
const pageUrlEl = $("pageUrl");
const pageWidthEl = $("pageWidth");
const exportBtn = $("exportBtn");
const statusEl = $("status");
const filePermEl = $("filePerm");
const openPermBtn = $("openPermBtn");

let currentTab = null;
let currentWidth = 0;
let currentTitle = "page";

function setStatus(text, level) {
  statusEl.textContent = text;
  statusEl.className = "status " + (level || "ok");
  statusEl.classList.remove("hidden");
}

function clearStatus() {
  statusEl.classList.add("hidden");
}

function shortUrl(url) {
  if (!url) return "—";
  try {
    const u = new URL(url);
    if (u.protocol === "file:") {
      const segs = decodeURIComponent(u.pathname).split("/");
      return segs[segs.length - 1] || u.pathname;
    }
    return u.host + (u.pathname.length > 1 ? u.pathname : "");
  } catch (_) {
    return url;
  }
}

function isAllowedTab(url) {
  if (!url) return false;
  return /^(https?|file):/i.test(url);
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

async function checkFilePermissionIfNeeded(tab) {
  if (!tab || !tab.url || !tab.url.startsWith("file:")) return true;
  const allowed = await chrome.extension.isAllowedFileSchemeAccess();
  if (!allowed) {
    filePermEl.classList.remove("hidden");
    return false;
  }
  filePermEl.classList.add("hidden");
  return true;
}

async function readWindowWidth(tabId) {
  try {
    const res = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => ({
        innerWidth: window.innerWidth,
        title: document.title,
      }),
    });
    return (res && res[0] && res[0].result) || null;
  } catch (e) {
    return null;
  }
}

async function init() {
  const tab = await getActiveTab();
  currentTab = tab;
  pageUrlEl.textContent = shortUrl(tab && tab.url);
  pageUrlEl.title = (tab && tab.url) || "";

  const fileOk = await checkFilePermissionIfNeeded(tab);

  if (!tab || !isAllowedTab(tab.url)) {
    pageWidthEl.textContent = "（不支持当前页面）";
    exportBtn.disabled = true;
    setStatus("仅支持 http/https 与 file:// 页面。", "warn");
    return;
  }

  if (!fileOk) {
    pageWidthEl.textContent = "—";
    exportBtn.disabled = true;
    return;
  }

  const info = await readWindowWidth(tab.id);
  if (info && info.innerWidth) {
    currentWidth = info.innerWidth;
    currentTitle = info.title || "page";
    pageWidthEl.textContent = currentWidth + " px";
  } else {
    currentWidth = 1280;
    pageWidthEl.textContent = "1280 px（已回退）";
  }

  // 恢复倍率偏好
  const stored = await chrome.storage.local.get("scale");
  if (stored && stored.scale) {
    const radio = document.querySelector(
      `input[name="scale"][value="${stored.scale}"]`
    );
    if (radio) radio.checked = true;
  }
}

async function doExport() {
  if (!currentTab) return;
  const scale = parseInt(
    document.querySelector('input[name="scale"]:checked').value,
    10
  );
  await chrome.storage.local.set({ scale: String(scale) });

  exportBtn.disabled = true;
  exportBtn.textContent = "导出中…";
  setStatus("正在渲染并截图，约需数秒…", "warn");

  try {
    const result = await chrome.runtime.sendMessage({
      action: "capture",
      tabId: currentTab.id,
      scale,
      width: currentWidth,
      title: currentTitle,
    });
    if (!result || !result.ok) {
      setStatus("导出失败：" + ((result && result.error) || "未知错误"), "err");
      return;
    }
    let msg = `已下载 · ${result.width} × ${result.height}`;
    if (result.warning) msg += "\n" + result.warning;
    setStatus(msg, result.warning ? "warn" : "ok");
  } catch (e) {
    setStatus("导出失败：" + (e.message || e), "err");
  } finally {
    exportBtn.disabled = false;
    exportBtn.textContent = "导出长图";
  }
}

exportBtn.addEventListener("click", doExport);

openPermBtn.addEventListener("click", async () => {
  const id = chrome.runtime.id;
  await chrome.tabs.create({ url: `chrome://extensions/?id=${id}` });
});

init();
