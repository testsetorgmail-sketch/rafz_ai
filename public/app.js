const $ = id => document.getElementById(id);
const state = { history: [], attachments: [] };
const MAX_IMAGE = 7 * 1024 * 1024;
const MAX_VIDEO = 25 * 1024 * 1024;

const modal = $("settingsModal");
function openSettings() { modal.classList.add("show"); }
function closeSettings() { modal.classList.remove("show"); }
$("openSettings").addEventListener("click", openSettings);
$("topSettings").addEventListener("click", openSettings);
$("closeSettings").addEventListener("click", closeSettings);
modal.addEventListener("click", e => { if (e.target === modal) closeSettings(); });
$("saveSettings").addEventListener("click", closeSettings);

function addMessage(role, content, files = []) {
  const messages = $("messages");
  const row = document.createElement("div");
  row.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "K" : "R";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (typeof content === "string") {
    const text = document.createElement("div");
    text.textContent = content;
    bubble.append(text);
  }
  files.forEach(file => {
    if (file.kind === "image") {
      const img = document.createElement("img");
      img.className = "message-image";
      img.src = file.dataUrl;
      img.alt = file.name;
      bubble.append(img);
    } else {
      const tag = document.createElement("div");
      tag.className = "message-file-tag";
      tag.textContent = `▶ ${file.name} · video dilampirkan`;
      bubble.append(tag);
    }
  });
  row.append(avatar, bubble);
  messages.appendChild(row);
  $("chatArea").scrollTop = $("chatArea").scrollHeight;
  return bubble;
}
function setBusy(busy) {
  $("sendBtn").disabled = busy;
  $("sendBtn").textContent = busy ? "…" : "↑";
  $("attachBtn").disabled = busy;
}
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Gagal membaca ${file.name}`));
    reader.readAsDataURL(file);
  });
}
function renderAttachments() {
  const tray = $("attachmentTray");
  tray.innerHTML = "";
  tray.hidden = state.attachments.length === 0;
  state.attachments.forEach((file, index) => {
    const chip = document.createElement("div");
    chip.className = "attachment-chip";
    if (file.kind === "image") {
      const img = document.createElement("img"); img.src = file.dataUrl; img.alt = ""; chip.append(img);
    } else {
      const icon = document.createElement("span"); icon.className = "video-file-icon"; icon.textContent = "▶"; chip.append(icon);
    }
    const name = document.createElement("span"); name.className = "attachment-name"; name.textContent = file.name; chip.append(name);
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "remove-attachment"; remove.textContent = "×"; remove.setAttribute("aria-label", `Hapus ${file.name}`);
    remove.addEventListener("click", () => { state.attachments.splice(index, 1); renderAttachments(); });
    chip.append(remove); tray.append(chip);
  });
}
$("attachBtn").addEventListener("click", () => $("fileInput").click());
$("fileInput").addEventListener("change", async event => {
  const files = Array.from(event.target.files || []);
  for (const file of files) {
    if (file.type.startsWith("image/")) {
      if (file.size > MAX_IMAGE) { alert(`${file.name} terlalu besar. Maksimum foto 7 MB.`); continue; }
      try { state.attachments.push({ kind: "image", name: file.name, mime: file.type, dataUrl: await fileToDataUrl(file) }); }
      catch (err) { alert(err.message); }
    } else if (file.type.startsWith("video/")) {
      if (file.size > MAX_VIDEO) { alert(`${file.name} terlalu besar. Maksimum video 25 MB.`); continue; }
      state.attachments.push({ kind: "video", name: file.name, mime: file.type, size: file.size, dataUrl: URL.createObjectURL(file) });
    } else {
      alert(`Format ${file.name} belum didukung. Pilih foto atau video.`);
    }
  }
  renderAttachments();
  event.target.value = "";
});

async function sendMessage(text) {
  const prompt = text.trim();
  const files = [...state.attachments];
  if (!prompt && files.length === 0) return;
  $("welcome").style.display = "none";
  const videoNotes = files.filter(f => f.kind === "video").map(f => `[Video terlampir: ${f.name}. File tersedia sebagai lampiran di antarmuka, tetapi model chat saat ini belum dapat menonton atau menganalisis isi video.]`);
  const userText = [prompt, ...videoNotes].filter(Boolean).join("\n\n");
  addMessage("user", prompt || "File dilampirkan", files);
  const content = [];
  if (userText) content.push({ type: "text", text: userText });
  files.filter(f => f.kind === "image").forEach(f => content.push({ type: "image_url", image_url: { url: f.dataUrl } }));
  state.history.push({ role: "user", content: content.length === 1 && content[0].type === "text" ? content[0].text : content });
  state.attachments = [];
  renderAttachments();
  $("prompt").value = "";
  $("prompt").style.height = "auto";
  const typing = addMessage("assistant", "Rafz AI sedang berpikir...");
  typing.parentElement.classList.add("typing");
  setBusy(true);
  $("connectionText").textContent = "Sedang berpikir...";
  try {
    const response = await fetch("/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: state.history })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Permintaan gagal.");
    typing.textContent = typeof data.reply === "string" ? data.reply : JSON.stringify(data.reply);
    typing.parentElement.classList.remove("typing");
    state.history.push({ role: "assistant", content: data.reply });
    $("connectionText").textContent = "Terhubung";
  } catch (error) {
    typing.textContent = "Terjadi kesalahan: " + error.message;
    typing.parentElement.classList.remove("typing");
    state.history.pop();
    $("connectionText").textContent = "Periksa koneksi/API";
  } finally {
    setBusy(false);
    $("chatArea").scrollTop = $("chatArea").scrollHeight;
  }
}
$("chatForm").addEventListener("submit", e => { e.preventDefault(); sendMessage($("prompt").value); });
$("prompt").addEventListener("input", e => { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 130) + "px"; });
$("prompt").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("chatForm").requestSubmit(); } });
document.querySelectorAll(".suggestion").forEach(button => button.addEventListener("click", () => sendMessage(button.dataset.prompt)));
$("newChat").addEventListener("click", () => { state.history = []; state.attachments = []; renderAttachments(); $("messages").innerHTML = ""; $("welcome").style.display = ""; $("prompt").focus(); });
