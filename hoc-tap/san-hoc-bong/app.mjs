import { cardDetails } from "./card-details.mjs";
import { config } from "./config.mjs";
import { folded, isFresh, labels, loadSnapshot, statusOf } from "./model.mjs";

const byId = (id) => document.getElementById(id);
const search = byId("search");
const dimensions = ["country", "level", "funding"].map((key) => byId(key));
const status = byId("status");
const schoolOnly = byId("school");
const schoolLevels = new Set(["Trung học", "Đại học"]);
const statusOrder = { open: 0, upcoming: 1, unknown: 2, closed: 3, expired: 3 };
const savedOnly = byId("saved");
const results = byId("results");
const empty = byId("empty");
const count = byId("count");
const dataStatus = byId("data-status");
const storageKey = "maxngo.scholarship.saved.v1";
const dates = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
});
let saved = new Set();
let dataset;

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(stored)) saved = new Set(stored.filter((id) => typeof id === "string"));
} catch {
  // Saving remains available for the current page when storage is blocked.
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderCard(item, state) {
  const card = element("li", null, "card");
  const details = cardDetails.get(item.programId ?? item.id);
  if (details) {
    const figure = element("figure", null, "campus");
    const photo = element("img");
    photo.src = new URL(`./images/${details.photo}.jpg`, import.meta.url).href;
    photo.alt = "";
    photo.loading = "lazy";
    photo.decoding = "async";
    photo.addEventListener("error", () => figure.remove(), { once: true });
    figure.append(photo, element("figcaption", details.caption));
    card.append(figure);
  }

  const content = element("div", null, "card-content");
  const heading = element("div", null, "card-heading");
  const badge = element("span", labels[state], "badge");
  badge.dataset.state = state;
  heading.append(badge);
  if (item.cycle) heading.append(element("span", item.cycle, "cycle"));
  content.append(heading, element("h3", item.title), element("p", item.provider, "provider"));

  const facts = element("dl", null, "card-facts");
  for (const [label, value] of [["Quốc gia", item.country], ["Bậc học", item.level], ["Tài trợ", item.funding]]) {
    const fact = element("div");
    fact.append(element("dt", label), element("dd", value));
    facts.append(fact);
  }
  content.append(facts, element("p", item.description, "description"));
  if (details?.note && (!details.cycle || details.cycle === item.cycle)) {
    const note = element("p", null, "card-note");
    note.append(element("strong", "Điểm cần lưu ý"), document.createTextNode(details.note));
    content.append(note);
  }

  const eligibility = item.eligibilityVN === "confirmed"
    ? "Người Việt đủ điều kiện về quốc tịch" : "Chưa xác nhận điều kiện quốc tịch Việt Nam";
  content.append(element("p", eligibility, "card-note"));
  if (item.reviewPending) {
    content.append(element("p", "Nguồn cần rà soát. Các mốc bên dưới là thông tin đã đối chiếu trước đó.", "card-note"));
  }
  for (const [label, value] of [["Quốc tịch", item.nationality], ["Yêu cầu", item.requirements], ["Tài trợ gồm", item.coverage]]) {
    if (!value) continue;
    const note = element("p", null, "card-note");
    note.append(element("strong", label), document.createTextNode(value));
    content.append(note);
  }

  const deadline = element("div", null, "deadline");
  const deadlineLabel = (item.closesAt || item.deadlineOn) && state === "unknown" ? "Hạn đã ghi nhận" : "Hạn nộp";
  const deadlineValue = item.closesAt
    ? `${dates.format(Date.parse(item.closesAt))} (giờ Việt Nam)`
    : item.deadlineOn?.split("-").reverse().join("/") || "Xem trên trang chính thức";
  const deadlineKinds = { scholarship: "Hạn học bổng", admission: "Hạn nhập học", nomination: "Hạn đề cử" };
  if (item.deadlines?.length) {
    for (const entry of item.deadlines) {
      const value = entry.at
        ? `${dates.format(Date.parse(entry.at))} (giờ Việt Nam) · ${entry.local.replace("T", " ")} ${entry.zone}`
        : entry.date.split("-").reverse().join("/");
      deadline.append(element("span", deadlineKinds[entry.kind]), element("strong", value));
    }
  } else {
    deadline.append(element("span", deadlineLabel), element("strong", deadlineValue));
  }
  deadline.append(element("small", `Đối chiếu nguồn · ${dates.format(Date.parse(item.checkedAt))}`));
  content.append(deadline);

  const actions = element("div", null, "card-actions");
  const link = element("a", "Xem nguồn chính thức ↗");
  link.href = item.url;
  link.className = "official-source";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const save = element("button", "Lưu học bổng");
  save.type = "button";
  save.dataset.save = item.id;
  save.setAttribute("aria-label", `Lưu học bổng ${item.title}`);
  const updateSave = () => {
    save.setAttribute("aria-pressed", String(saved.has(item.id)));
    save.textContent = saved.has(item.id) ? "Đã lưu" : "Lưu học bổng";
  };
  updateSave();
  save.addEventListener("click", () => {
    if (saved.has(item.id)) saved.delete(item.id);
    else saved.add(item.id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
    } catch {
      byId("storage-note").hidden = false;
    }
    if (savedOnly.checked) {
      render();
      (results.querySelector("button") || savedOnly).focus();
    } else {
      updateSave();
    }
  });
  actions.append(link);
  if (item.applyUrl && !item.archived && state !== "expired" && state !== "closed") {
    const apply = element("a", "Cổng nộp hồ sơ ↗");
    apply.href = item.applyUrl;
    apply.target = "_blank";
    apply.rel = "noopener noreferrer";
    actions.append(apply);
  }
  actions.append(save);
  content.append(actions);
  card.append(content);
  return card;
}

const filterToggle = byId("filter-toggle");
const filterPanel = byId("filter-panel");

filterToggle.addEventListener("click", () => {
  filterPanel.hidden = !filterPanel.hidden;
  filterToggle.setAttribute("aria-expanded", String(!filterPanel.hidden));
});

filterPanel.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  filterToggle.click();
  filterToggle.focus();
});

function renderActiveFilters() {
  const selected = [
    ...dimensions.map((control) => control.value),
    status.value && status.selectedOptions[0].textContent,
    schoolOnly.checked && "Dành cho học sinh",
    savedOnly.checked && "Đã lưu",
  ].filter(Boolean);
  const active = byId("active-filters");
  active.replaceChildren(...selected.map((value) => element("li", value)));
  active.hidden = selected.length === 0;
  byId("filter-count").textContent = selected.length ? String(selected.length) : "";
}

function render() {
  if (!dataset) return;
  const { source, data } = dataset;
  const now = Date.now();
  const mode = source === "seed" ? "Bản dữ liệu dự phòng" : "Dữ liệu học bổng";
  renderActiveFilters();
  const old = !isFresh(data.generatedAt, now) || data.items.some((item) => !isFresh(item.checkedAt, now));
  dataStatus.textContent = `${mode} · Cập nhật ${dates.format(Date.parse(data.generatedAt))} (giờ Việt Nam).`
    + (old ? " Một số nguồn đã quá 72 giờ chưa đối chiếu. Hãy kiểm tra trực tiếp trước khi nộp." : "");
  const terms = folded(search.value).split(/\s+/).filter(Boolean);
  const records = data.items.map((item) => ({ item, state: statusOf(item, now) })).filter(({ item, state }) => {
    const searchable = folded([item.title, item.provider, item.country, item.level, item.funding, item.description].join(" "));
    return terms.every((term) => searchable.includes(term))
      && dimensions.every((control) => !control.value || item[control.id] === control.value)
      && (!status.value || state === status.value)
      && (!schoolOnly.checked || schoolLevels.has(item.level))
      && (!savedOnly.checked || saved.has(item.id));
  });
  records.sort((a, b) => statusOrder[a.state] - statusOrder[b.state]
    || (a.item.closesAt ?? a.item.deadlineOn ?? "~").localeCompare(b.item.closesAt ?? b.item.deadlineOn ?? "~"));
  results.replaceChildren(...records.map(({ item, state }) => renderCard(item, state)));
  count.textContent = `${records.length} học bổng`;
  empty.hidden = records.length > 0;
  empty.textContent = "Không có học bổng phù hợp. Hãy đổi hoặc xóa bộ lọc.";
}

async function start() {
  try {
    dataset = await loadSnapshot(config);
  } catch {
    count.textContent = "";
    dataStatus.textContent = "Chưa tải được danh sách học bổng. Hãy tải lại trang sau.";
    return;
  }
  dimensions.forEach((control) => {
    const values = [...new Set(dataset.data.items.map((item) => item[control.id]))];
    values.sort((a, b) => a.localeCompare(b, "vi"));
    control.append(...values.map((value) => new Option(value, value)));
  });
  search.addEventListener("input", render);
  [...dimensions, status, schoolOnly, savedOnly].forEach((control) => control.addEventListener("change", render));
  byId("reset").addEventListener("click", () => {
    [search, ...dimensions, status].forEach((control) => { control.value = ""; });
    schoolOnly.checked = false;
    savedOnly.checked = false;
    render();
  });
  render();
  // Keep deadlines current without interrupting a keyboard user inside a result.
  setInterval(() => { if (!results.contains(document.activeElement)) render(); }, 60_000);
}

start();
