const requestTypeGroups = {
  "主站类": ["主站触点", "icon"],
  "APP Store类": ["商店功能图", "商店运营图"],
  "营销传播类": ["活动主视觉", "海报", "长图", "H5", "视频封面"],
  "品牌建设类": ["品牌升级", "Logo", "品牌 VIS"],
  "物料 / 线下类": ["物料延展", "展会物料"],
  "文化礼赠类": ["集团家礼"],
};

const defaultRequestTypes = Object.values(requestTypeGroups).flat();
const customRequestTypeValue = "__custom_request_type__";

const directions = ["🏛️ 京东品牌背书", "💎 品质感", "⚡ 年轻活力", "🛰️ 科技感", "🏮 节日氛围", "📚 文化感", "📈 高转化", "◻️ 克制高级"];

const fields = [
  "projectName",
  "summary",
  "requestNature",
  "requestType",
  "priority",
  "businessOwner",
  "finalConfirmer",
  "finalDate",
  "launchDate",
  "originalRequest",
  "originalRequestUrl",
  "iterationType",
  "iterationScope",
  "backgroundGoal",
  "audienceScenarioMindset",
  "keyMessage",
  "designRequirementNote",
  "deliverablesNote",
  "visualTaboo",
  "brandReview",
  "references",
];

const state = {
  requestNature: "全新需求",
  requestType: "活动主视觉",
  priority: "P2",
  status: "待设计接收",
  designDirections: [],
  customRequestTypes: [],
  deliverables: [{ name: "", size: "", format: "PNG / ZERO / SVG" }],
  deliverablesNote: "",
};

let demoLoaded = false;
let isAddingCustomType = false;

const dom = {
  home: document.querySelector("#home"),
  composerLayer: document.querySelector("#composerLayer"),
  composer: document.querySelector("#composer"),
  review: document.querySelector("#review"),
  requestType: document.querySelector("#requestType"),
  directionTags: document.querySelector("#directionTags"),
  deliverableList: document.querySelector("#deliverableList"),
  iterationPanel: document.querySelector("#iterationPanel"),
  qualityText: document.querySelector("#qualityText"),
  qualityBar: document.querySelector("#qualityBar"),
  briefLink: document.querySelector("#briefLink"),
  briefPreview: document.querySelector("#briefPreview"),
  navEntryBtn: document.querySelector("#navEntryBtn"),
  navRequestsBtn: document.querySelector("#navRequestsBtn"),
  requestTypeButton: document.querySelector("#requestTypeButton"),
  requestTypeMenu: document.querySelector("#requestTypeMenu"),
  requestTypeSelect: document.querySelector("#requestTypeSelect"),
  darkModeBtn: document.querySelector("#darkModeBtn"),
  lightModeBtn: document.querySelector("#lightModeBtn"),
  workspaceTitle: document.querySelector("#workspaceTitle"),
  startWorkspace: document.querySelector("#startWorkspace"),
  requestsWorkspace: document.querySelector("#requestsWorkspace"),
  requestList: document.querySelector("#requestList"),
};

function init() {
  applyTheme(localStorage.getItem("brandBriefTheme") || "dark");
  renderRequestTypes();
  renderDirectionTags();
  renderDeliverables();
  bindEvents();
  const loaded = loadFromHash();
  if (!loaded) {
    loadDraft();
    writeStateToDom();
    updateQuality();
    showHome();
  }
}

function renderRequestTypes() {
  const customTypes = [
    ...new Set([...(state.customRequestTypes || []), state.requestType].filter((type) => type && !defaultRequestTypes.includes(type))),
  ];
  const groupedTypes = {
    ...requestTypeGroups,
    ...(customTypes.length ? { 自定义: customTypes } : {}),
  };
  const currentType = state.requestType || "活动主视觉";
  dom.requestType.value = currentType;
  dom.requestTypeButton.textContent = currentType;
  dom.requestTypeMenu.innerHTML =
    Object.entries(groupedTypes)
      .map(
        ([group, types]) => `
          <div class="custom-select-group" role="presentation">
            <span>${escapeHtml(group)}</span>
            ${types
              .map((type) => {
                const isSelected = type === currentType;
                return `<button class="custom-select-option${isSelected ? " is-selected" : ""}" type="button" role="option" aria-selected="${isSelected}" data-request-type="${escapeAttr(type)}">${escapeHtml(type)}</button>`;
              })
              .join("")}
          </div>`,
      )
      .join("") +
    `<button class="custom-select-option custom-select-custom" type="button" role="option" aria-selected="false" data-request-type="${customRequestTypeValue}">+ 自定义需求类型</button>`;
}

function renderDirectionTags() {
  dom.directionTags.innerHTML = directions
    .map((direction) => `<button class="tag-button" type="button" data-direction="${escapeAttr(direction)}">${escapeHtml(direction)}</button>`)
    .join("");
}

function bindEvents() {
  fields.forEach((id) => {
    const element = document.querySelector(`#${id}`);
    if (!element) return;
    element.addEventListener("input", () => updateField(id, element.value));
    element.addEventListener("change", () => updateField(id, element.value));
  });

  dom.directionTags.addEventListener("click", (event) => {
    const button = event.target.closest("[data-direction]");
    if (!button) return;
    const current = new Set(state.designDirections || []);
    const direction = button.dataset.direction;
    if (current.has(direction)) current.delete(direction);
    else current.add(direction);
    state.designDirections = [...current];
    markEdited();
    updateDirectionTags();
    updateQuality();
    saveDraft();
  });

  dom.requestTypeButton.addEventListener("click", () => {
    toggleRequestTypeMenu();
  });

  dom.requestTypeMenu.addEventListener("click", (event) => {
    const option = event.target.closest("[data-request-type]");
    if (!option) return;
    selectRequestType(option.dataset.requestType);
  });

  document.addEventListener("click", (event) => {
    if (!dom.requestTypeSelect.contains(event.target)) closeRequestTypeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeRequestTypeMenu();
  });

  document.querySelector("#addDeliverableBtn").addEventListener("click", () => {
    state.deliverables.push({ name: "", size: "", format: "PNG / ZERO / SVG" });
    markEdited();
    renderDeliverables();
    saveDraft();
  });

  document.querySelector("#requestNature").addEventListener("change", () => {
    toggleIteration();
  });

  document.querySelector("#newRequestBtn").addEventListener("click", startNewRequest);
  document.querySelector("#homeCreateBtn").addEventListener("click", startNewRequest);
  document.querySelector("#listCreateBtn").addEventListener("click", startNewRequest);
  dom.navEntryBtn.addEventListener("click", showHome);
  dom.navRequestsBtn.addEventListener("click", showRequests);
  dom.darkModeBtn.addEventListener("click", () => applyTheme("dark"));
  dom.lightModeBtn.addEventListener("click", () => applyTheme("light"));
  document.querySelector("#demoBtn").addEventListener("click", loadDemo);
  document.querySelector("#resetBtn").addEventListener("click", closeComposer);
  document.querySelector("#generateBtn").addEventListener("click", generateBrief);
  document.querySelector("#editBtn").addEventListener("click", () => {
    dom.review.hidden = true;
    showComposer();
  });
  document.querySelector("#reviewHomeBtn").addEventListener("click", showHome);
  document.querySelector("#reviewCloseBtn").addEventListener("click", showHome);
  document.querySelector("#copyBtn").addEventListener("click", copyLink);
  document.querySelector("#downloadMdBtn").addEventListener("click", downloadMarkdown);
  document.querySelector("#downloadImageBtn").addEventListener("click", downloadImage);
}

function showHome() {
  dom.home.hidden = false;
  dom.startWorkspace.hidden = false;
  dom.requestsWorkspace.hidden = true;
  dom.composerLayer.hidden = true;
  dom.composer.hidden = true;
  dom.review.hidden = true;
  dom.workspaceTitle.textContent = "品牌Brief";
  setActiveNav("entry");
  if (location.hash) {
    history.replaceState(null, "", location.pathname);
  }
}

function showRequests() {
  dom.home.hidden = false;
  dom.startWorkspace.hidden = true;
  dom.requestsWorkspace.hidden = false;
  dom.composerLayer.hidden = true;
  dom.composer.hidden = true;
  dom.review.hidden = true;
  dom.workspaceTitle.textContent = "历史需求";
  setActiveNav("requests");
  renderRequestList();
  if (location.hash) {
    history.replaceState(null, "", location.pathname);
  }
}

function showComposer() {
  dom.home.hidden = false;
  dom.startWorkspace.hidden = false;
  dom.requestsWorkspace.hidden = true;
  dom.composerLayer.hidden = false;
  dom.review.hidden = true;
  dom.composer.hidden = false;
  dom.workspaceTitle.textContent = "品牌Brief";
  setActiveNav("entry");
}

function closeComposer() {
  saveDraft();
  showHome();
}

function startNewRequest() {
  resetState();
  writeStateToDom();
  updateQuality();
  demoLoaded = false;
  updateDemoButton();
  showComposer();
  document.querySelector("#projectName").focus();
}

function updateField(id, value) {
  if (id === "requestType" && value === customRequestTypeValue) {
    dom.requestType.value = state.requestType || "活动主视觉";
    addCustomRequestType();
    return;
  }
  state[id] = value;
  if (id === "requestNature") toggleIteration();
  markEdited();
  updateQuality();
  saveDraft();
}

function toggleRequestTypeMenu() {
  const isOpen = !dom.requestTypeMenu.hidden;
  if (isOpen) closeRequestTypeMenu();
  else openRequestTypeMenu();
}

function openRequestTypeMenu() {
  dom.requestTypeMenu.hidden = false;
  dom.requestTypeButton.setAttribute("aria-expanded", "true");
}

function closeRequestTypeMenu() {
  dom.requestTypeMenu.hidden = true;
  dom.requestTypeButton.setAttribute("aria-expanded", "false");
}

function selectRequestType(value) {
  closeRequestTypeMenu();
  if (value === customRequestTypeValue) {
    addCustomRequestType();
    return;
  }
  updateField("requestType", value);
  renderRequestTypes();
}

function markEdited() {
  if (!demoLoaded) return;
  demoLoaded = false;
  updateDemoButton();
}

function toggleIteration() {
  dom.iterationPanel.hidden = state.requestNature !== "历史需求迭代";
}

function renderDeliverables() {
  dom.deliverableList.innerHTML = state.deliverables
    .map(
      (item, index) => `
      <div class="deliverable-row">
        <input data-deliverable="${index}" data-key="name" value="${escapeAttr(item.name || "")}" placeholder="物料名称，如 活动主 KV" />
        <input data-deliverable="${index}" data-key="size" value="${escapeAttr(item.size || "")}" placeholder="尺寸，如 1920 x 1080" />
        <input data-deliverable="${index}" data-key="format" value="${escapeAttr(item.format || "")}" placeholder="格式，如 PNG / ZERO / SVG" />
        <button class="remove-row" type="button" data-remove="${index}" aria-label="删除">−</button>
      </div>`,
    )
    .join("");

  dom.deliverableList.querySelectorAll("[data-deliverable]").forEach((input) => {
    input.addEventListener("input", () => {
      const index = Number(input.dataset.deliverable);
      state.deliverables[index][input.dataset.key] = input.value;
      markEdited();
      updateQuality();
      saveDraft();
    });
  });

  dom.deliverableList.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      state.deliverables.splice(Number(button.dataset.remove), 1);
      if (!state.deliverables.length) state.deliverables.push({ name: "", size: "", format: "PNG / ZERO / SVG" });
      markEdited();
      renderDeliverables();
      updateQuality();
      saveDraft();
    });
  });
}

function updateDirectionTags() {
  dom.directionTags.querySelectorAll("[data-direction]").forEach((button) => {
    button.classList.toggle("is-selected", state.designDirections.includes(button.dataset.direction));
  });
}

function updateQuality() {
  const keys = [
    "projectName",
    "summary",
    "businessOwner",
    "finalConfirmer",
    "finalDate",
    "launchDate",
    "backgroundGoal",
    "audienceScenarioMindset",
    "keyMessage",
  ];
  const base = keys.filter((key) => String(state[key] || "").trim()).length;
  const hasDirection = state.designDirections.length || state.designRequirementNote;
  const hasDeliverable = state.deliverables.some((item) => item.name && item.size) || String(state.deliverablesNote || "").trim();
  const score = Math.round(((base + Number(Boolean(hasDirection)) + Number(Boolean(hasDeliverable))) / 11) * 100);
  dom.qualityBar.style.width = `${score}%`;
  dom.qualityText.textContent = "Brief核心信息完善度";
}

function readDomToState() {
  fields.forEach((id) => {
    const element = document.querySelector(`#${id}`);
    if (element) state[id] = element.value;
  });
}

function writeStateToDom() {
  normalizeDesignDirections();
  renderRequestTypes();
  fields.forEach((id) => {
    const element = document.querySelector(`#${id}`);
    if (element) element.value = state[id] ?? "";
  });
  toggleIteration();
  updateDirectionTags();
  renderDeliverables();
}

function generateBrief() {
  readDomToState();
  const id = state.requestId || createId();
  state.requestId = id;
  state.updatedAt = new Date().toISOString();
  localStorage.setItem(`brandBrief:${id}`, JSON.stringify(state));
  location.hash = `brief/${id}`;
  renderReview(id);
}

function renderReview(id = state.requestId) {
  dom.home.hidden = true;
  dom.composerLayer.hidden = true;
  dom.composer.hidden = true;
  dom.review.hidden = false;
  dom.briefLink.value = `${location.origin}${location.pathname}#brief/${id}`;
  dom.briefPreview.innerHTML = briefHtml(state);
}

function setActiveNav(target) {
  dom.navEntryBtn.classList.toggle("is-active", target === "entry");
  dom.navRequestsBtn.classList.toggle("is-active", target === "requests");
}

function applyTheme(theme) {
  const nextTheme = theme === "light" ? "light" : "dark";
  document.body.dataset.theme = nextTheme;
  localStorage.setItem("brandBriefTheme", nextTheme);
  dom.darkModeBtn?.classList.toggle("is-active", nextTheme === "dark");
  dom.lightModeBtn?.classList.toggle("is-active", nextTheme === "light");
}

function renderRequestList() {
  const requests = getSavedRequests();
  if (!requests.length) {
    dom.requestList.innerHTML = `
      <div class="request-empty">
        <strong>还没有已生成的需求</strong>
        <span>生成需求页后，会自动出现在这里。</span>
      </div>`;
    return;
  }

  dom.requestList.innerHTML = requests
    .map(
      (item) => `
        <div class="request-row">
          <button class="request-row-open" type="button" data-request-id="${escapeAttr(item.requestId)}">
            <span class="request-row-main">
              <strong>${escapeHtml(item.projectName || "未命名需求")}</strong>
              <small>${escapeHtml(item.summary || "暂无摘要")}</small>
            </span>
            <span class="request-row-meta">${escapeHtml(item.requestType || "未分类")}</span>
            <span class="request-row-meta">${escapeHtml(item.priority || "P2")}</span>
            <span class="request-row-meta">${escapeHtml(item.launchDate || "未定上线")}</span>
          </button>
          <button class="request-delete-button" type="button" data-delete-request-id="${escapeAttr(item.requestId)}" aria-label="删除需求">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M6 6l1 15h10l1-15" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
            </svg>
          </button>
        </div>`,
    )
    .join("");

  dom.requestList.querySelectorAll("[data-request-id]").forEach((button) => {
    button.addEventListener("click", () => openSavedRequest(button.dataset.requestId));
  });
  dom.requestList.querySelectorAll("[data-delete-request-id]").forEach((button) => {
    button.addEventListener("click", () => deleteSavedRequest(button.dataset.deleteRequestId));
  });
}

function getSavedRequests() {
  const requests = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith("brandBrief:")) continue;
    try {
      const item = JSON.parse(localStorage.getItem(key));
      const requestId = item.requestId || key.replace("brandBrief:", "");
      requests.push({ ...item, requestId });
    } catch {
      // Ignore malformed local drafts so one bad item does not break the list.
    }
  }
  return requests.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
}

function openSavedRequest(id) {
  const saved = localStorage.getItem(`brandBrief:${id}`);
  if (!saved) return;
  Object.keys(state).forEach((key) => delete state[key]);
  Object.assign(state, JSON.parse(saved));
  writeStateToDom();
  location.hash = `brief/${id}`;
  renderReview(id);
}

function deleteSavedRequest(id) {
  const saved = localStorage.getItem(`brandBrief:${id}`);
  if (!saved) return;
  const item = JSON.parse(saved);
  const title = item.projectName || "未命名需求";
  if (!window.confirm(`删除「${title}」？`)) return;
  localStorage.removeItem(`brandBrief:${id}`);
  if (state.requestId === id) {
    delete state.requestId;
  }
  renderRequestList();
}

function briefHtml(data) {
  return `
    <article class="generated-brief">
      <h2 class="generated-title">${escapeHtml(data.projectName || "未命名需求")}</h2>
      <p class="generated-summary">${escapeHtml(data.summary || "未填写一句话摘要")}</p>

      <div class="property-row generated-property-row" aria-label="需求属性">
        ${readOnlyChip("🧾 编号", data.requestId)}
        ${readOnlyChip("✨ 性质", data.requestNature)}
        ${readOnlyChip("📌 类型", data.requestType)}
        ${readOnlyChip("🔥 优先级", data.priority)}
        ${readOnlyChip("👤 业务", data.businessOwner)}
        ${readOnlyChip("✅ 决策人", data.finalConfirmer)}
        ${readOnlyChip("📦 交付", data.finalDate)}
        ${readOnlyChip("🚀 上线", data.launchDate)}
      </div>

      ${data.requestNature === "历史需求迭代" ? iterationHtml(data) : ""}

      <div class="brief-editor generated-editor">
        ${answerBlock("项目背景 / 业务目标", data.backgroundGoal)}
        ${answerBlock("用户人群 / 使用场景 / 品牌心智", data.audienceScenarioMindset)}
        ${answerBlock("必须露出的信息 / 基础文档", data.keyMessage)}
        ${answerBlock("设计方向", formatDesignRequirement(data))}

        <section class="brief-question brief-answer">
          <div class="section-line">
            <span>交付物与尺寸</span>
          </div>
          ${deliverableTable(data.deliverables, data.deliverablesNote)}
          ${deliverableNote(data.deliverablesNote)}
        </section>

        <details class="optional-panel generated-optional" open>
          <summary>补充约束：视觉禁忌 / 品牌审核 / 参考资料</summary>
          <div class="optional-grid">
            ${answerBlock("视觉禁忌", data.visualTaboo)}
            ${answerBlock("品牌审核定性", data.brandReview)}
            ${answerBlock("参考资料", data.references)}
          </div>
        </details>
      </div>
    </article>`;
}

function iterationHtml(data) {
  return `
    <section class="iteration-panel generated-iteration">
      <div class="inline-grid">
        ${answerMini("原需求", data.originalRequest, data.originalRequestUrl)}
        ${answerMini("历史需求链接", data.originalRequestUrl, data.originalRequestUrl)}
        ${answerMini("迭代类型", data.iterationType)}
      </div>
      ${answerBlock("迭代范围", data.iterationScope)}
    </section>`;
}

function formatDesignRequirement(data) {
  const direction = data.designDirections?.length ? `方向标签：${data.designDirections.join("、")}` : "";
  return [direction, data.designRequirementNote].filter(Boolean).join("\n");
}

function deliverableTable(rows = [], note = "") {
  const validRows = rows.filter((row) => row.name || row.size || row.format);
  if (!validRows.length && !note) return `<p class="empty-state">暂无交付物。</p>`;
  if (!validRows.length) return "";
  return `
    <table class="deliverable-table">
      <thead><tr><th>物料</th><th>尺寸</th><th>格式</th></tr></thead>
      <tbody>
        ${validRows
          .map((row) => `<tr><td>${escapeHtml(row.name || "未填写")}</td><td>${escapeHtml(row.size || "未填写")}</td><td>${escapeHtml(row.format || "未填写")}</td></tr>`)
          .join("")}
      </tbody>
    </table>`;
}

function deliverableNote(value) {
  if (!value) return "";
  return `<div class="deliverable-note"><span>补充说明</span><p>${escapeHtml(value)}</p></div>`;
}

function loadDemo() {
  if (demoLoaded) {
    clearComposer();
    return;
  }
  Object.assign(state, {
    requestNature: "历史需求迭代",
    requestType: "活动主视觉",
    priority: "P1",
    projectName: "618 商店活动主视觉迭代",
    summary: "强化商店大促入口识别，同时提升京东品牌背书和品质感。",
    businessOwner: "商店运营团队 / 王同学",
    finalConfirmer: "品牌负责人 李同学",
    finalDate: shiftDate(7),
    launchDate: shiftDate(9),
    originalRequest: "BR-2026-0601 商店 618 运营视觉",
    originalRequestUrl: "https://example.com/brief/BR-20260601-618",
    iterationType: "风格方向调整",
    iterationScope: "保留 618 活动主题和核心利益点；调整主视觉风格、色彩层级和品牌标识露出；新增商店首页焦点图尺寸。",
    backgroundGoal: "618 期间商店承接平台重点流量，需要在主站和商店频道形成统一活动视觉。目标是提升活动入口点击和商店频道转化，让用户在首屏快速理解活动利益点。",
    audienceScenarioMindset: "面向站内高频购物用户、价格敏感用户和关注品质保障的新用户。用户会在主站焦点位、商店首页、活动页头图和社媒预热图中看到，希望强化官方、可靠、精选好物的品牌心智。",
    keyMessage: "第一优先级：618 商店大促开启；第二优先级：官方精选、限时权益；第三优先级：活动时间和入口引导。可参考产品 JS 中的活动规则和频道权益说明。",
    designDirections: ["🏛️ 京东品牌背书", "💎 品质感", "📈 高转化"],
    designRequirementNote: "希望保留大促热度，但减少过度拥挤的促销元素。需要使用品牌主色和官方标识。",
    visualTaboo: "避免山寨电商感、过度红金、夸张爆炸贴、低价甩卖表达；不能弱化品牌标识。",
    brandReview: "需要品牌负责人审核主 KV 定性，涉及官方标识和活动利益点表述，文案需业务确认。",
    references: "品牌规范、上一版主视觉、竞品活动页截图均放在飞书资料包。",
    deliverables: [
      { name: "活动主 KV", size: "1920 x 1080", format: "PNG / ZERO / SVG" },
      { name: "商店首页焦点图", size: "750 x 360", format: "PNG" },
      { name: "社媒预热图", size: "1080 x 1080", format: "JPG / PNG" },
    ],
    deliverablesNote: "如业务最终投放清单有变化，按主 KV 视觉延展到商店首页、站内频道和社媒预热图，尺寸由投放侧确认后统一适配。",
  });
  writeStateToDom();
  updateQuality();
  demoLoaded = true;
  updateDemoButton();
  saveDraft();
}

function normalizeDesignDirections() {
  state.designDirections = (state.designDirections || []).map((direction) => (direction === "🏛️ 官方可信" ? "🏛️ 京东品牌背书" : direction));
}

function clearComposer() {
  resetState();
  writeStateToDom();
  updateQuality();
  demoLoaded = false;
  updateDemoButton();
  localStorage.removeItem("brandBriefDraft");
  document.querySelector("#projectName").focus();
}

function updateDemoButton() {
  const button = document.querySelector("#demoBtn");
  if (button) button.textContent = demoLoaded ? "清空示例" : "填入示例";
}

function resetAll() {
  resetState();
  localStorage.removeItem("brandBriefDraft");
  location.hash = "";
  dom.review.hidden = true;
  dom.home.hidden = false;
  dom.composerLayer.hidden = false;
  dom.composer.hidden = false;
  writeStateToDom();
  updateQuality();
}

function resetState() {
  Object.keys(state).forEach((key) => delete state[key]);
  Object.assign(state, {
    requestNature: "全新需求",
    requestType: "活动主视觉",
    priority: "P2",
    status: "待设计接收",
    designDirections: [],
    customRequestTypes: [],
    deliverables: [{ name: "", size: "", format: "PNG / ZERO / SVG" }],
    deliverablesNote: "",
  });
}

function saveDraft() {
  localStorage.setItem("brandBriefDraft", JSON.stringify(state));
}

function loadDraft() {
  const draft = localStorage.getItem("brandBriefDraft");
  if (!draft) return;
  Object.assign(state, JSON.parse(draft));
}

function loadFromHash() {
  const match = location.hash.match(/^#brief\/(.+)$/);
  if (!match) return false;
  const saved = localStorage.getItem(`brandBrief:${match[1]}`);
  if (!saved) return false;
  Object.assign(state, JSON.parse(saved));
  writeStateToDom();
  renderReview(match[1]);
  return true;
}

function copyLink() {
  if (!dom.briefLink.value) return;
  navigator.clipboard?.writeText(dom.briefLink.value);
  const button = document.querySelector("#copyBtn");
  button.textContent = "已复制";
  setTimeout(() => {
    button.textContent = "复制链接";
  }, 1200);
}

function addCustomRequestType() {
  if (isAddingCustomType) return;
  isAddingCustomType = true;
  const previousType = state.requestType || "活动主视觉";
  const value = window.prompt("输入自定义需求类型");
  isAddingCustomType = false;
  const type = String(value || "").trim();
  if (!type) {
    renderRequestTypes();
    dom.requestType.value = previousType;
    return;
  }
  state.customRequestTypes = [...new Set([...(state.customRequestTypes || []), type])];
  state.requestType = type;
  renderRequestTypes();
  dom.requestType.value = type;
  markEdited();
  updateQuality();
  saveDraft();
}

function downloadMarkdown() {
  readDomToState();
  const markdown = generateMarkdown(state);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFilename(state.projectName || state.requestId || "brand-brief")}.md`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function downloadImage() {
  const target = document.querySelector(".generated-brief");
  if (!target) return;
  const button = document.querySelector("#downloadImageBtn");
  const previousText = button.textContent;
  button.textContent = "生成中";
  button.disabled = true;

  try {
    const { svg, width, height } = createCaptureSvg(target);
    const blob = await svgToPng(svg, width, height);
    triggerDownload(blob, `${safeFilename(state.projectName || state.requestId || "brand-brief")}.png`);
  } catch {
    button.textContent = "生成失败";
    setTimeout(() => {
      button.textContent = previousText;
    }, 1400);
  } finally {
    if (button.textContent !== "生成失败") button.textContent = previousText;
    button.disabled = false;
  }
}

function createCaptureSvg(element) {
  const rect = element.getBoundingClientRect();
  const width = Math.ceil(rect.width);
  const height = Math.ceil(rect.height);
  const clone = element.cloneNode(true);
  inlineStyles(element, clone);
  clone.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
  clone.style.margin = "0";

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <foreignObject width="100%" height="100%">
        ${new XMLSerializer().serializeToString(clone)}
      </foreignObject>
    </svg>`;
  return { svg, width, height };
}

async function svgToPng(svg, width, height) {
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const image = await loadImage(svgUrl);
  URL.revokeObjectURL(svgUrl);

  const scale = Math.min(2, window.devicePixelRatio || 1);
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  context.fillStyle = "#1a1a1c";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(scale, scale);
  context.drawImage(image, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("图片生成失败"));
    }, "image/png", 0.96);
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function inlineStyles(source, clone) {
  const computed = getComputedStyle(source);
  clone.style.cssText = Array.from(computed)
    .map((property) => `${property}:${computed.getPropertyValue(property)};`)
    .join("");
  Array.from(source.children).forEach((child, index) => {
    inlineStyles(child, clone.children[index]);
  });
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function generateMarkdown(data) {
  const deliverables = (data.deliverables || []).filter((row) => row.name || row.size || row.format);
  const deliverablesNote = String(data.deliverablesNote || "").trim();
  const lines = [
    `# ${md(data.projectName || "品牌设计需求")}`,
    "",
    `> ${md(data.summary || "未填写")}`,
    "",
    "## 基本信息",
    "",
    `- 需求编号：${md(data.requestId || "未生成")}`,
    `- 需求性质：${md(data.requestNature || "未填写")}`,
    `- 需求类型：${md(data.requestType || "未填写")}`,
    `- 优先级：${md(data.priority || "未填写")}`,
    `- 业务负责人：${md(data.businessOwner || "未填写")}`,
    `- 决策人：${md(data.finalConfirmer || "未填写")}`,
    `- 最终交付：${md(data.finalDate || "未填写")}`,
    `- 预期上线：${md(data.launchDate || "未填写")}`,
    "",
  ];

  if (data.requestNature === "历史需求迭代") {
    lines.push("## 历史需求", "");
    lines.push(`- 原需求：${data.originalRequestUrl ? `[${md(data.originalRequest || data.originalRequestUrl)}](${data.originalRequestUrl})` : md(data.originalRequest || "未填写")}`);
    lines.push(`- 迭代类型：${md(data.iterationType || "未填写")}`);
    lines.push(`- 迭代范围：${md(data.iterationScope || "未填写")}`);
    lines.push("");
  }

  lines.push(
    "## 项目背景 / 业务目标",
    "",
    mdBlock(data.backgroundGoal),
    "",
    "## 用户人群 / 使用场景 / 品牌心智",
    "",
    mdBlock(data.audienceScenarioMindset),
    "",
    "## 必须露出的信息 / 基础文档",
    "",
    mdBlock(data.keyMessage),
    "",
    "## 设计方向",
    "",
    mdBlock(formatDesignRequirement(data)),
    "",
    "## 交付物与尺寸",
    "",
  );

  if (deliverables.length) {
    lines.push("| 物料 | 尺寸 | 格式 |", "| --- | --- | --- |");
    deliverables.forEach((row) => {
      lines.push(`| ${md(row.name || "未填写")} | ${md(row.size || "未填写")} | ${md(row.format || "未填写")} |`);
    });
    if (deliverablesNote) lines.push("", `补充说明：${md(deliverablesNote)}`);
  } else if (deliverablesNote) {
    lines.push(mdBlock(deliverablesNote));
  } else {
    lines.push("未填写");
  }

  lines.push(
    "",
    "## 补充约束",
    "",
    `- 视觉禁忌：${md(data.visualTaboo || "未填写")}`,
    `- 品牌审核定性：${md(data.brandReview || "未填写")}`,
    `- 参考资料：${md(data.references || "未填写")}`,
    "",
  );

  return lines.join("\n");
}

function metaCell(label, value) {
  return `<div class="preview-cell"><span>${label}</span><strong>${escapeHtml(value || "未填写")}</strong></div>`;
}

function block(label, value) {
  return `<section class="preview-block"><h2>${label}</h2><p>${escapeHtml(value || "未填写")}</p></section>`;
}

function linkBlock(label, value, url) {
  const text = value || url || "未填写";
  const content = url
    ? `<a href="${escapeAttr(url)}" target="_blank" rel="noreferrer">${escapeHtml(text)}</a>`
    : `<p>${escapeHtml(text)}</p>`;
  return `<section class="preview-block"><h2>${label}</h2>${content}</section>`;
}

function readOnlyChip(label, value) {
  return `<div class="property-chip generated-chip"><span>${label}</span><strong>${escapeHtml(value || "未填写")}</strong></div>`;
}

function answerBlock(label, value) {
  return `<section class="brief-question brief-answer"><span>${label}</span><p>${escapeHtml(value || "未填写")}</p></section>`;
}

function answerMini(label, value, url) {
  const text = value || "未填写";
  const content = url
    ? `<a href="${escapeAttr(url)}" target="_blank" rel="noreferrer">${escapeHtml(text)}</a>`
    : `<strong>${escapeHtml(text)}</strong>`;
  return `<div class="answer-mini"><span>${label}</span>${content}</div>`;
}

function timeItem(label, value) {
  return `<li><strong>${label}</strong><time>${escapeHtml(value || "未填写")}</time></li>`;
}

function md(value) {
  return String(value || "")
    .replaceAll("\\", "\\\\")
    .replaceAll("|", "\\|")
    .replaceAll("[", "\\[")
    .replaceAll("]", "\\]")
    .replaceAll("*", "\\*")
    .replaceAll("_", "\\_")
    .replaceAll("#", "\\#");
}

function mdBlock(value) {
  return md(value || "未填写");
}

function safeFilename(value) {
  return String(value || "brand-brief")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

function createId() {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  return `BR-${stamp}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
}

function shiftDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("\n", " ");
}

init();
