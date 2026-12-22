const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
const videoInput = document.querySelector("#video-upload");
const videoGrid = document.querySelector("#video-grid");
const videoStatus = document.querySelector("#video-status");
const uploadAdmin = document.querySelector("#upload-admin");
const adminLoginForm = document.querySelector("#admin-login-form");
const adminLogoutButton = document.querySelector("#admin-logout");
const adminEmail = document.querySelector("#admin-email");
const commentForm = document.querySelector("#comment-form");
const commentList = document.querySelector("#comment-list");
const commentField = document.querySelector("#student-comment");
const charCount = document.querySelector("#char-count");
const commentStatus = document.querySelector("#comment-status");
const config = window.MATEMATIK_CONFIG ?? {};
const videoUrls = new Set();
let isUploadingVideos = false;
let uploaderSession = null;
let currentComments = [];

document.querySelector("#current-year").textContent = new Date().getFullYear();
adminEmail.value = typeof config.email === "string" ? config.email : "";
configureContactLinks();

function configureContactLinks() {
  const whatsappLink = document.querySelector(".whatsapp-link");
  const emailLink = document.querySelector(".email-link");
  const instagramLink = document.querySelector(".instagram-link");
  const phone = typeof config.whatsappPhone === "string"
    ? config.whatsappPhone.replace(/\D/g, "")
    : "";
  const email = typeof config.email === "string" ? config.email.trim() : "";
  const instagramUsername = typeof config.instagramUsername === "string"
    ? config.instagramUsername.trim().replace(/^@/, "")
    : "";

  if (phone) whatsappLink.href = `https://wa.me/${phone}`;
  if (email) emailLink.href = `mailto:${email}`;
  if (instagramUsername) instagramLink.href = `https://www.instagram.com/${encodeURIComponent(instagramUsername)}/`;
}

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Menüyü aç" : "Menüyü kapat");
  mainNav.classList.toggle("is-open", !isOpen);
});

mainNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    mainNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Menüyü aç");
  }
});

document.querySelectorAll(".upload-trigger").forEach((button) => {
  button.addEventListener("click", openVideoUploader);
});

adminLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!hasSupabaseConfig()) {
    setVideoStatus("Önce Supabase kurulumunu tamamla.", "error");
    return;
  }

  const formData = new FormData(adminLoginForm);
  const email = String(formData.get("email")).trim();
  const password = String(formData.get("password"));
  const loginButton = adminLoginForm.querySelector('button[type="submit"]');
  loginButton.disabled = true;
  loginButton.textContent = "Giriş yapılıyor…";
  try {
    const response = await fetch(`${config.supabaseUrl.replace(/\/+$/, "")}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: config.supabaseAnonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Yönetici girişi başarısız oldu (${response.status}). ${detail || "E-posta ve şifreyi kontrol et."}`);
    }

    const session = await response.json();
    if (typeof session.access_token !== "string") {
      throw new Error("Giriş yanıtında oturum anahtarı bulunamadı.");
    }
    const configuredEmail = typeof config.email === "string" ? config.email.trim().toLowerCase() : "";
    const authenticatedEmail = typeof session.user?.email === "string"
      ? session.user.email.trim().toLowerCase()
      : "";
    if (!configuredEmail || authenticatedEmail !== configuredEmail) {
      throw new Error("Bu hesap yönetici yetkisine sahip değil.");
    }

    uploaderSession = { access_token: session.access_token, email: authenticatedEmail };
    uploadAdmin.hidden = false;
    adminLoginForm.hidden = true;
    adminLoginForm.reset();
    adminEmail.value = typeof config.email === "string" ? config.email : "";
    adminLogoutButton.hidden = false;
    renderComments(currentComments);
    setVideoStatus("Yönetici girişi açık. Video ekleyebilirsin.", "success");
  } catch (error) {
    console.error("Yönetici girişi başarısız oldu.", error);
    setVideoStatus(error.message, "error");
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Giriş yap";
  }
});

adminLogoutButton.addEventListener("click", () => {
  uploaderSession = null;
  adminLoginForm.hidden = false;
  adminLogoutButton.hidden = true;
  renderComments(currentComments);
  setVideoStatus("Yönetici oturumu kapatıldı.");
});

function openVideoUploader() {
  if (isUploadingVideos) return;
  if (hasSupabaseConfig() && !uploaderSession) {
    uploadAdmin.hidden = false;
    setVideoStatus("Video yüklemek için yönetici hesabınla giriş yap.");
    adminEmail.focus();
    return;
  }
  videoInput.click();
}

videoInput.addEventListener("change", async () => {
  const files = Array.from(videoInput.files ?? []);
  if (!files.length) return;

  const invalidFiles = files.filter((file) => !file.type.startsWith("video/"));
  if (invalidFiles.length) {
    setVideoStatus("Yalnızca video dosyaları eklenebilir.", "error");
    videoInput.value = "";
    return;
  }

  videoGrid.querySelector(".video-empty")?.remove();
  if (!hasSupabaseConfig()) {
    for (const file of files) {
      const url = URL.createObjectURL(file);
      videoUrls.add(url);
      addVideoCard(file.name, url, true);
    }
    setVideoStatus("Videolar bu tarayıcıda önizleniyor; herkese açık yükleme için Supabase kurulumunu tamamla.");
    videoInput.value = "";
    return;
  }

  if (!uploaderSession) {
    setVideoStatus("Video yüklemek için yönetici hesabınla giriş yap.", "error");
    videoInput.value = "";
    return;
  }

  setVideoStatus("");
  isUploadingVideos = true;
  document.querySelectorAll(".upload-trigger").forEach((button) => {
    button.disabled = true;
  });
  try {
    for (const [index, file] of files.entries()) {
      setVideoStatus(`Video yükleniyor (${index + 1}/${files.length}): ${file.name}`);
      const objectName = `${Date.now()}-${index}-${safeFileName(file.name)}`;
      await supabaseStorageRequest(`lesson-videos/${encodeURIComponent(objectName)}`, {
        method: "POST",
        authToken: uploaderSession.access_token,
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "x-upsert": "false",
        },
        body: file,
      });
    }
    setVideoStatus("Video(lar) herkese açık olarak yüklendi.", "success");
    await loadVideos();
  } catch (error) {
    console.error("Video yüklenirken hata oluştu.", error);
    setVideoStatus(error.message, "error");
    await loadVideos();
  } finally {
    isUploadingVideos = false;
    document.querySelectorAll(".upload-trigger").forEach((button) => {
      button.disabled = false;
    });
  }
  videoInput.value = "";
});

function safeFileName(name) {
  return name
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-120) || "video";
}

function addVideoCard(name, url, local = false) {
  const card = document.createElement("article");
  card.className = "video-card";

  const player = document.createElement("video");
  player.controls = true;
  player.preload = "metadata";
  player.src = url;

  const caption = document.createElement("div");
  caption.className = "video-card-title";

  const title = document.createElement("span");
  title.textContent = name;

  caption.append(title);
  if (local) {
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Kaldır";
    removeButton.setAttribute("aria-label", `${name} videosunu kaldır`);
    removeButton.addEventListener("click", () => {
      URL.revokeObjectURL(url);
      videoUrls.delete(url);
      card.remove();
      if (!videoGrid.querySelector(".video-card")) {
        videoGrid.append(videoEmptyTemplate());
      }
    });
    caption.append(removeButton);
  }
  card.append(player, caption);
  videoGrid.append(card);
}

function videoEmptyTemplate() {
  const empty = document.createElement("div");
  empty.className = "video-empty";

  const icon = document.createElement("span");
  icon.className = "empty-play";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "▶";

  const title = document.createElement("strong");
  title.textContent = "İlk videonu ekle";

  const description = document.createElement("span");
  description.textContent = "Seçtiğin videolar bu tarayıcıda önizlenir.";

  const trigger = document.createElement("button");
  trigger.className = "text-link upload-trigger";
  trigger.type = "button";
  trigger.textContent = "Bilgisayardan video seç ↗";
  trigger.disabled = isUploadingVideos;
  trigger.addEventListener("click", () => {
    openVideoUploader();
  });

  empty.append(icon, title, description, trigger);
  return empty;
}

commentField.addEventListener("input", () => {
  charCount.textContent = `${commentField.value.length} / 500`;
});

commentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setCommentStatus("");
  if (!commentForm.reportValidity()) return;

  const formData = new FormData(commentForm);
  const name = String(formData.get("name")).trim();
  const body = String(formData.get("comment")).trim();
  if (!name || !body) {
    setCommentStatus("Adını ve yorumunu boş bırakma.", "error");
    return;
  }

  if (!hasSupabaseConfig()) {
    setCommentStatus("Ortak yorum alanını açmak için Supabase ayarlarını site-config.js dosyasına ekle.", "error");
    return;
  }

  const submitButton = commentForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Paylaşılıyor…";
  try {
    await supabaseRequest("comments", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ name, body }),
    });
    commentForm.reset();
    charCount.textContent = "0 / 500";
    await loadComments();
    if (commentStatus.dataset.state !== "error") {
      setCommentStatus("Yorumun paylaşıldı.", "success");
    }
  } catch (error) {
    console.error("Yorum paylaşılırken hata oluştu.", error);
    setCommentStatus(error.message, "error");
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Yorumu paylaş <span aria-hidden="true">↗</span>';
  }
});

function hasSupabaseConfig() {
  return typeof config.supabaseUrl === "string" &&
    typeof config.supabaseAnonKey === "string" &&
    config.supabaseUrl.startsWith("https://") &&
    config.supabaseAnonKey.length > 0;
}

function setCommentStatus(message, state = "") {
  commentStatus.textContent = message;
  if (state) {
    commentStatus.dataset.state = state;
  } else {
    delete commentStatus.dataset.state;
  }
}

async function supabaseRequest(path, options = {}) {
  return requestSupabaseApi(`/rest/v1/${path}`, options);
}

async function supabaseStorageRequest(path, options = {}) {
  return requestSupabaseApi(`/storage/v1/object/${path}`, options);
}

async function requestSupabaseApi(path, options = {}) {
  const baseUrl = config.supabaseUrl.replace(/\/+$/, "");
  const { authToken, ...requestOptions } = options;
  const response = await fetch(`${baseUrl}${path}`, {
    ...requestOptions,
    headers: {
      apikey: config.supabaseAnonKey,
      Authorization: `Bearer ${authToken ?? config.supabaseAnonKey}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase isteği başarısız oldu (${response.status}). ${detail || "Supabase ayarlarını kontrol et."}`);
  }
  if (response.status === 204) return null;
  if (!response.headers.get("content-type")?.includes("application/json")) return null;
  return response.json();
}

function setVideoStatus(message, state = "") {
  videoStatus.textContent = message;
  if (state) {
    videoStatus.dataset.state = state;
  } else {
    delete videoStatus.dataset.state;
  }
}

async function loadVideos() {
  if (!hasSupabaseConfig()) {
    setVideoStatus("Supabase bağlantısı kurulunca eklenen videolar tüm ziyaretçilere görünür.");
    return;
  }

  try {
    const files = await requestSupabaseApi("/storage/v1/object/list/lesson-videos", {
      method: "POST",
      body: JSON.stringify({
        prefix: "",
        limit: 100,
        offset: 0,
        sortBy: { column: "created_at", order: "desc" },
      }),
    });
    if (!Array.isArray(files)) throw new Error("Video listesi beklenen biçimde alınamadı.");

    videoGrid.replaceChildren();
    const videos = files.filter(
      (file) => file && typeof file.name === "string" && file.id !== null && file.id !== undefined,
    );
    if (videos.length === 0) {
      videoGrid.append(videoEmptyTemplate());
      return;
    }

    const baseUrl = config.supabaseUrl.replace(/\/+$/, "");
    for (const file of videos) {
      const path = encodeURIComponent(file.name);
      const url = `${baseUrl}/storage/v1/object/public/lesson-videos/${path}`;
      addVideoCard(file.name, url);
    }
  } catch (error) {
    console.error("Videolar yüklenirken hata oluştu.", error);
    setVideoStatus(error.message, "error");
  }
}

async function loadComments() {
  if (!hasSupabaseConfig()) {
    commentList.replaceChildren();
    commentList.append(noCommentsTemplate("Ortak yorumları göstermek için Supabase bağlantısı kurulmalı."));
    setCommentStatus("Kurulum tamamlanınca öğrencilerin yorumları burada ortak görünür.");
    return;
  }

  try {
    const comments = await supabaseRequest("comments?select=id,name,body,created_at&order=created_at.desc&limit=100");
    currentComments = comments;
    renderComments(currentComments);
    setCommentStatus("");
  } catch (error) {
    console.error("Yorumlar yüklenirken hata oluştu.", error);
    commentList.replaceChildren(noCommentsTemplate("Yorumlar şu anda yüklenemedi."));
    setCommentStatus(error.message, "error");
  }
}

function noCommentsTemplate(message) {
  const empty = document.createElement("div");
  empty.className = "no-comments";
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "✳";
  const text = document.createElement("p");
  text.textContent = message;
  empty.append(icon, text);
  return empty;
}

function renderComments(comments) {
  currentComments = Array.isArray(comments) ? comments : [];
  commentList.replaceChildren();
  if (currentComments.length === 0) {
    commentList.append(noCommentsTemplate("Henüz yorum yok. Güzel bir başlangıç yapmaya ne dersin?"));
    return;
  }

  for (const comment of currentComments) {
    const item = document.createElement("article");
    item.className = "comment-item";

    const name = document.createElement("strong");
    name.textContent = comment.name;

    const date = document.createElement("time");
    const parsedDate = new Date(comment.created_at);
    date.dateTime = Number.isNaN(parsedDate.getTime()) ? "" : parsedDate.toISOString();
    date.textContent = Number.isNaN(parsedDate.getTime())
      ? ""
      : new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" }).format(parsedDate);

    const text = document.createElement("p");
    text.textContent = comment.body;
    item.append(name, date, text);

    if (uploaderSession?.email === config.email.trim().toLowerCase()) {
      const deleteButton = document.createElement("button");
      deleteButton.className = "comment-delete";
      deleteButton.type = "button";
      deleteButton.textContent = "Yorumu sil";
      deleteButton.setAttribute("aria-label", `${comment.name} adlı öğrencinin yorumunu sil`);
      deleteButton.addEventListener("click", () => deleteComment(comment, deleteButton));
      item.append(deleteButton);
    }
    commentList.append(item);
  }
}

async function deleteComment(comment, button) {
  if (!uploaderSession || !Number.isInteger(Number(comment.id))) {
    setCommentStatus("Bu yorumu silmek için yönetici hesabıyla giriş yap.", "error");
    return;
  }
  if (!window.confirm("Bu yorumu kalıcı olarak silmek istiyor musun?")) return;

  button.disabled = true;
  button.textContent = "Siliniyor…";
  setCommentStatus("");
  try {
    const deleted = await supabaseRequest(`comments?id=eq.${encodeURIComponent(comment.id)}&select=id`, {
      method: "DELETE",
      authToken: uploaderSession.access_token,
      headers: { Prefer: "return=representation" },
    });
    if (!Array.isArray(deleted) || deleted.length === 0) {
      throw new Error("Yorum silinemedi. Yetkiyi ve Supabase kurulumunu kontrol et.");
    }
    await loadComments();
    if (commentStatus.dataset.state !== "error") {
      setCommentStatus("Yorum silindi.", "success");
    }
  } catch (error) {
    console.error("Yorum silinirken hata oluştu.", error);
    setCommentStatus(error.message, "error");
    button.disabled = false;
    button.textContent = "Yorumu sil";
  }
}

void loadVideos();
void loadComments();

window.addEventListener("pagehide", () => {
  for (const url of videoUrls) URL.revokeObjectURL(url);
  videoUrls.clear();
});
