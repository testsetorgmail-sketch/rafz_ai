const $ = id => document.getElementById(id);
const state = {
  history: []
};

const modal = $("settingsModal");
function openSettings() { modal.classList.add("show"); }
function closeSettings() { modal.classList.remove("show"); }
$("openSettings").addEventListener("click", openSettings);
$("topSettings").addEventListener("click", openSettings);
$("closeSettings").addEventListener("click", closeSettings);
modal.addEventListener("click", e => { if (e.target === modal) closeSettings(); });
$("saveSettings").addEventListener("click", closeSettings);

function addMessage(role, content) {
  const messages = $("messages");
  const row = document.createElement("div");
  row.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "K" : "R";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = content;
  row.append(avatar, bubble);
  messages.appendChild(row);
  $("chatArea").scrollTop = $("chatArea").scrollHeight;
  return bubble;
}
function setBusy(busy) {
  $("sendBtn").disabled = busy;
  $("sendBtn").textContent = busy ? "…" : "↑";
}
async function sendMessage(text) {
  const prompt = text.trim();
  if (!prompt) return;
  $("welcome").style.display = "none";
  addMessage("user", prompt);
  state.history.push({ role: "user", content: prompt });
  $("prompt").value = "";
  $("prompt").style.height = "auto";
  const typing = addMessage("assistant", "Rafz AI sedang berpikir...");
  typing.parentElement.classList.add("typing");
  setBusy(true);
  $("connectionText").textContent = "Sedang berpikir...";
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: state.history
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Permintaan gagal.");
    typing.textContent = data.reply;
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
$("chatForm").addEventListener("submit", e => {
  e.preventDefault();
  sendMessage($("prompt").value);
});
$("prompt").addEventListener("input", e => {
  e.target.style.height = "auto";
  e.target.style.height = Math.min(e.target.scrollHeight, 130) + "px";
});
$("prompt").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    $("chatForm").requestSubmit();
  }
});
document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt));
});
$("newChat").addEventListener("click", () => {
  state.history = [];
  $("messages").innerHTML = "";
  $("welcome").style.display = "";
  $("prompt").focus();
});
                                 
