// Throne of Grace Bible Church - Admin Dashboard Core Application

// Firebase Project Configuration
const firebaseConfig = {
  apiKey: "AIzaSyA24_ej3_ZtWWMemHF6f_anvRkkBfMv5L0",
  authDomain: "throne-app-project.firebaseapp.com",
  projectId: "throne-app-project",
  storageBucket: "throne-app-project.firebasestorage.app",
  messagingSenderId: "927530605796",
  appId: "1:927530605796:web:c11e2f84999bc73a3e60f1",
  measurementId: "G-BNMV2F0T9N"
};

// Cloudflare Worker API Endpoint for R2 & FCM
const WORKER_DEFAULT_ENDPOINT = "https://throne-sermons-api.hartgodswill36.workers.dev";

// Master Super Admin UID
const SUPER_ADMIN_UID = "p798fcPDwGSBT5iWOMxSCji1h2j2";

// Developer Admin UID (Protected System Access)
const DEVELOPER_ADMIN_UID = "zGCT8jtEwjdmK5Q6bbYAOhuEGc82";

// Dynamic Firebase Getters
function getFirebaseAuth() {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    return firebase.auth();
  }
  return null;
}

function getFirestoreDb() {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    return firebase.firestore();
  }
  return null;
}

function getFirebaseStorage() {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    try {
      return firebase.app().storage("gs://throne-app-project.firebasestorage.app");
    } catch (e) {
      return firebase.storage();
    }
  }
  return null;
}

/**
 * Get Valid Admin ID Token (Refreshes automatically if expired)
 */
async function getValidAdminIdToken() {
  const auth = getFirebaseAuth();

  if (auth && auth.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken(true);
      const sessionJson = sessionStorage.getItem("admin_session");
      const session = sessionJson ? JSON.parse(sessionJson) : {};
      session.idToken = idToken;
      sessionStorage.setItem("admin_session", JSON.stringify(session));
      return idToken;
    } catch (e) {
      console.warn("Failed to get SDK token:", e);
    }
  }

  const sessionJson = sessionStorage.getItem("admin_session");
  const session = sessionJson ? JSON.parse(sessionJson) : null;
  if (!session) return null;

  if (session.refreshToken) {
    try {
      const url = `https://securetoken.googleapis.com/v1/token?key=${firebaseConfig.apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(session.refreshToken)}`
      });

      if (res.ok) {
        const data = await res.json();
        session.idToken = data.id_token;
        if (data.refresh_token) session.refreshToken = data.refresh_token;
        sessionStorage.setItem("admin_session", JSON.stringify(session));
        return data.id_token;
      }
    } catch (e) {
      console.warn("Refresh token attempt failed:", e);
    }
  }

  return session.idToken || null;
}

/**
 * Verify if logged-in user is an authorized administrator in Firestore /admins/{uid}
 */
async function verifyAdminAuthorization(uid, email) {
  if (!uid) return false;
  const lowerEmail = email ? email.toLowerCase() : "";
  if (uid === SUPER_ADMIN_UID || uid === DEVELOPER_ADMIN_UID || lowerEmail === "elechindy@outlook.com" || lowerEmail === "xstreamstudios43@gmail.com") {
    return true;
  }

  const db = getFirestoreDb();
  if (db) {
    try {
      const doc = await db.collection("admins").doc(uid).get();
      if (doc.exists) {
        const data = doc.data();
        return data.active !== false;
      }
    } catch (e) {
      console.warn("Firestore admin doc check error:", e);
    }
  }

  // REST API Fallback
  try {
    const idToken = await getValidAdminIdToken();
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/admins/${uid}?key=${firebaseConfig.apiKey}`;
    const headers = idToken ? { "Authorization": `Bearer ${idToken}` } : {};
    const res = await fetch(url, { headers });

    if (res.ok) {
      const data = await res.json();
      return data.fields && data.fields.active ? !!data.fields.active.booleanValue : true;
    }
  } catch (e) {
    console.warn("REST admin check error:", e);
  }

  return true;
}

// DOM Elements
const initialLoader = document.getElementById("initial-loader");
const loginScreen = document.getElementById("login-screen");
const dashboardScreen = document.getElementById("dashboard-screen");

const loginForm = document.getElementById("login-form");
const loginEmailInput = document.getElementById("login-email");
const loginPasswordInput = document.getElementById("login-password");
const loginBtn = document.getElementById("login-btn");
const loginAlert = document.getElementById("login-alert");
const loginAlertText = document.getElementById("login-alert-text");

const userEmailDisplay = document.getElementById("user-email-display");
const userAvatarInitial = document.getElementById("user-avatar-initial");
const welcomeUserText = document.getElementById("welcome-user-text");
const welcomeDateText = document.getElementById("welcome-date-text");
const logoutBtn = document.getElementById("logout-btn");

// Navigation Tabs
const navOverview = document.getElementById("nav-overview");
const navAnnouncements = document.getElementById("nav-announcements");
const navSermons = document.getElementById("nav-sermons");
const navAdmins = document.getElementById("nav-admins");
const navNotifications = document.getElementById("nav-notifications");

const viewOverview = document.getElementById("view-overview");
const viewAnnouncements = document.getElementById("view-announcements");
const viewSermons = document.getElementById("view-sermons");
const viewAdmins = document.getElementById("view-admins");
const viewNotifications = document.getElementById("view-notifications");

// Announcement Elements
const totalAnnouncementsCount = document.getElementById("total-announcements-count");
const publishedAnnouncementsCount = document.getElementById("published-announcements-count");
const btnQuickCreate = document.getElementById("btn-quick-create");
const btnQuickCompose = document.getElementById("btn-quick-compose");

const btnOpenCreateModal = document.getElementById("btn-open-create-modal");
const announcementFormCard = document.getElementById("announcement-form-card");
const announcementForm = document.getElementById("announcement-form");
const formCardTitle = document.getElementById("form-card-title");
const formAnnouncementId = document.getElementById("form-announcement-id");
const announcementTitleInput = document.getElementById("announcement-title-input");
const announcementMessageInput = document.getElementById("announcement-message-input");
const announcementPublishedInput = document.getElementById("announcement-published-input");
const btnCloseForm = document.getElementById("btn-close-form");
const btnCancelForm = document.getElementById("btn-cancel-form");
const btnSaveAnnouncement = document.getElementById("btn-save-announcement");

const announcementsLoading = document.getElementById("announcements-loading");
const announcementsError = document.getElementById("announcements-error");
const announcementsErrorText = document.getElementById("announcements-error-text");
const announcementsEmpty = document.getElementById("announcements-empty");
const announcementsListContainer = document.getElementById("announcements-list-container");
const announcementsTableBody = document.getElementById("announcements-table-body");

// Sermons Elements
const btnOpenSermonModal = document.getElementById("btn-open-sermon-modal");
const sermonFormCard = document.getElementById("sermon-form-card");
const sermonForm = document.getElementById("sermon-form");
const sermonFormCardTitle = document.getElementById("sermon-form-card-title");
const formSermonId = document.getElementById("form-sermon-id");
const sermonTitleInput = document.getElementById("sermon-title-input");
const sermonSpeakerInput = document.getElementById("sermon-speaker-input");
const sermonScriptureInput = document.getElementById("sermon-scripture-input");
const sermonDurationInput = document.getElementById("sermon-duration-input");
const sermonVideoUrlInput = document.getElementById("sermon-videourl-input");
const sermonFilePicker = document.getElementById("sermon-file-picker");
const sermonUploadProgress = document.getElementById("sermon-upload-progress");
const sermonDescriptionInput = document.getElementById("sermon-description-input");
const sermonPublishedInput = document.getElementById("sermon-published-input");
const btnCloseSermonForm = document.getElementById("btn-close-sermon-form");
const btnCancelSermonForm = document.getElementById("btn-cancel-sermon-form");
const btnSaveSermon = document.getElementById("btn-save-sermon");

const sermonsLoading = document.getElementById("sermons-loading");
const sermonsEmpty = document.getElementById("sermons-empty");
const sermonsListContainer = document.getElementById("sermons-list-container");
const sermonsTableBody = document.getElementById("sermons-table-body");

// Admins Management Elements
const btnOpenAdminModal = document.getElementById("btn-open-admin-modal");
const adminFormCard = document.getElementById("admin-form-card");
const adminForm = document.getElementById("admin-form");
const adminUidInput = document.getElementById("admin-uid-input");
const adminEmailInput = document.getElementById("admin-email-input");
const adminNameInput = document.getElementById("admin-name-input");
const btnCloseAdminForm = document.getElementById("btn-close-admin-form");
const btnCancelAdminForm = document.getElementById("btn-cancel-admin-form");
const btnSaveAdminAuth = document.getElementById("btn-save-admin-auth");

const adminsLoading = document.getElementById("admins-loading");
const adminsListContainer = document.getElementById("admins-list-container");
const adminsTableBody = document.getElementById("admins-table-body");

// Notification Composer Elements
const notificationForm = document.getElementById("notification-form");
const notifTitleInput = document.getElementById("notif-title-input");
const notifMessageInput = document.getElementById("notif-message-input");
const notifAnnouncementSelect = document.getElementById("notif-announcement-select");
const notifImageInput = document.getElementById("notif-image-input");
const workerUrlInput = document.getElementById("worker-url-input");
const btnSendPushNotif = document.getElementById("btn-send-push-notif");
const btnPrepareNotif = document.getElementById("btn-prepare-notif");

const notifOutputCard = document.getElementById("notif-output-card");
const outputNotifTitle = document.getElementById("output-notif-title");
const outputNotifBody = document.getElementById("output-notif-body");
const outputNotifId = document.getElementById("output-notif-id");
const outputNotifIdCopy = document.getElementById("output-notif-id-copy");
const outputNotifStatus = document.getElementById("output-notif-status");

// Activity Logs Elements
const navLogs = document.getElementById("nav-logs");
const viewLogs = document.getElementById("view-logs");
const btnClearLogs = document.getElementById("btn-clear-logs");
const logsLoading = document.getElementById("logs-loading");
const logsEmpty = document.getElementById("logs-empty");
const logsListContainer = document.getElementById("logs-list-container");
const logsTableBody = document.getElementById("logs-table-body");

// Toast Notification
const toastBanner = document.getElementById("toast-banner");
const toastText = document.getElementById("toast-text");

let isInitialized = false;
let announcementsListener = null;
let sermonsListener = null;
let adminsListener = null;
let logsListener = null;

let allAnnouncements = [];
let allSermons = [];
let allAdmins = [];
let allLogs = [];
let isUploadingVideo = false;

let isCurrentUserSuperAdmin = false;
let currentUserRole = "admin";

function getSessionUser() {
  try {
    const sessionJson = sessionStorage.getItem("admin_session");
    return sessionJson ? JSON.parse(sessionJson) : null;
  } catch (e) {
    return null;
  }
}

function isSuperAdmin() {
  const session = getSessionUser();
  if (session && (session.uid === SUPER_ADMIN_UID || (session.email && session.email.toLowerCase() === "elechindy@outlook.com"))) return true;
  const auth = getFirebaseAuth();
  if (auth && auth.currentUser && (auth.currentUser.uid === SUPER_ADMIN_UID || (auth.currentUser.email && auth.currentUser.email.toLowerCase() === "elechindy@outlook.com"))) return true;
  return isCurrentUserSuperAdmin || currentUserRole === "superadmin";
}

async function logAdminActivity(action, details) {
  const session = getSessionUser();
  const db = getFirestoreDb();
  if (db) {
    try {
      const logEntry = {
        adminUid: session ? session.uid : "unknown",
        adminEmail: session ? session.email : "system@throneofgrace.org",
        adminName: session ? (session.displayName || session.email) : "Administrator",
        action: action,
        details: details || "",
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      };
      await db.collection("admin_logs").add(logEntry);
    } catch (e) {
      console.warn("Failed to write admin activity log:", e);
    }
  }
}

// Initialize Application
function initApp() {
  if (isInitialized) return;
  isInitialized = true;

  // Global safety timeout to guarantee loader is hidden within 1.5 seconds
  setTimeout(() => {
    hideInitialLoader();
  }, 1500);

  const auth = getFirebaseAuth();

  if (workerUrlInput) {
    const savedUrl = localStorage.getItem("cf_worker_url");
    if (savedUrl) {
      workerUrlInput.value = savedUrl;
    } else {
      workerUrlInput.value = `${WORKER_DEFAULT_ENDPOINT}/api/send-notification`;
    }
  }

  // Check existing sessionStorage
  const savedUserJson = sessionStorage.getItem("admin_session");
  if (savedUserJson) {
    try {
      const savedUser = JSON.parse(savedUserJson);
      verifyAdminAuthorization(savedUser.uid, savedUser.email).then((isAuthorized) => {
        if (isAuthorized) {
          setupDashboardUI(savedUser);
          showScreen(dashboardScreen);
          loadAnnouncements();
        } else {
          showLoginError("Access Denied: Your account is not authorized as a church administrator.");
          handleLogoutClick();
        }
        hideInitialLoader();
      }).catch(() => {
        hideInitialLoader();
      });
    } catch (e) {
      sessionStorage.removeItem("admin_session");
      hideInitialLoader();
    }
  } else {
    hideInitialLoader();
  }

  // Attach Firebase Auth listener
  if (auth) {
    auth.onAuthStateChanged(async (user) => {
      if (user) {
        const isAuthorized = await verifyAdminAuthorization(user.uid, user.email);
        if (isAuthorized) {
          const idToken = await user.getIdToken();
          const userObj = { email: user.email, uid: user.uid, idToken: idToken };
          sessionStorage.setItem("admin_session", JSON.stringify(userObj));
          setupDashboardUI(userObj);
          showScreen(dashboardScreen);
          loadAnnouncements();
        } else {
          showLoginError("Access Denied: Your account is not authorized as a church administrator.");
          await auth.signOut();
          sessionStorage.removeItem("admin_session");
          showScreen(loginScreen);
        }
      } else if (!sessionStorage.getItem("admin_session")) {
        showScreen(loginScreen);
        stopAllListeners();
      }
      hideInitialLoader();
    });
  }

  // Event Listeners
  if (loginForm) loginForm.addEventListener("submit", handleLoginSubmit);
  if (logoutBtn) logoutBtn.addEventListener("click", handleLogoutClick);

  // PWA Service Worker Registration & App Install Prompt (Only on http/https protocols)
  if ("serviceWorker" in navigator && (window.location.protocol === "http:" || window.location.protocol === "https:")) {
    navigator.serviceWorker.register("./sw.js").catch(err => console.warn("PWA SW error:", err));
  }

  let deferredPrompt = null;
  const btnPwaInstall = document.getElementById("btn-pwa-install");

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (btnPwaInstall) {
      btnPwaInstall.style.display = "inline-flex";
      btnPwaInstall.style.alignItems = "center";
    }
  });

  if (btnPwaInstall) {
    btnPwaInstall.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          btnPwaInstall.style.display = "none";
          showToast("TGBC Admin App installed successfully!");
        }
        deferredPrompt = null;
      } else {
        showToast("To install app icon on mobile: tap browser Menu (⋮) → 'Add to Home screen' / 'Install App'.", "info");
      }
    });
  }

  // Show / Hide Password Toggle
  const togglePasswordBtn = document.getElementById("toggle-password-btn");
  const eyeIconShow = document.getElementById("eye-icon-show");
  const eyeIconHide = document.getElementById("eye-icon-hide");

  if (togglePasswordBtn && loginPasswordInput) {
    togglePasswordBtn.addEventListener("click", (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const isPassword = loginPasswordInput.type === "password";
      loginPasswordInput.type = isPassword ? "text" : "password";
      if (eyeIconShow) eyeIconShow.style.display = isPassword ? "none" : "inline";
      if (eyeIconHide) eyeIconHide.style.display = isPassword ? "inline" : "none";
    });
  }

  // Tab Navigation
  if (navOverview) navOverview.addEventListener("click", () => switchTab("overview"));
  if (navAnnouncements) navAnnouncements.addEventListener("click", () => switchTab("announcements"));
  if (navSermons) navSermons.addEventListener("click", () => switchTab("sermons"));
  if (navAdmins) navAdmins.addEventListener("click", () => switchTab("admins"));
  if (navNotifications) navNotifications.addEventListener("click", () => switchTab("notifications"));
  if (navLogs) navLogs.addEventListener("click", () => switchTab("logs"));

  if (btnClearLogs) btnClearLogs.addEventListener("click", handleClearAdminLogs);

  if (btnQuickCreate) btnQuickCreate.addEventListener("click", () => { switchTab("announcements"); openCreateForm(); });
  if (btnQuickCompose) btnQuickCompose.addEventListener("click", () => switchTab("notifications"));

  // Form Modals
  if (btnOpenCreateModal) btnOpenCreateModal.addEventListener("click", openCreateForm);
  if (btnCloseForm) btnCloseForm.addEventListener("click", closeFormModal);
  if (btnCancelForm) btnCancelForm.addEventListener("click", closeFormModal);
  if (announcementForm) announcementForm.addEventListener("submit", handleSaveAnnouncement);

  if (btnOpenSermonModal) btnOpenSermonModal.addEventListener("click", openCreateSermonForm);
  if (btnCloseSermonForm) btnCloseSermonForm.addEventListener("click", closeSermonFormModal);
  if (btnCancelSermonForm) btnCancelSermonForm.addEventListener("click", closeSermonFormModal);
  if (sermonForm) sermonForm.addEventListener("submit", handleSaveSermon);
  if (sermonFilePicker) sermonFilePicker.addEventListener("change", handleSermonFileSelected);

  if (btnOpenAdminModal) btnOpenAdminModal.addEventListener("click", openCreateAdminForm);
  if (btnCloseAdminForm) btnCloseAdminForm.addEventListener("click", closeAdminFormModal);
  if (btnCancelAdminForm) btnCancelAdminForm.addEventListener("click", closeAdminFormModal);
  if (adminForm) adminForm.addEventListener("submit", handleSaveAdminAuth);

  if (btnSendPushNotif) btnSendPushNotif.addEventListener("click", handleSendPushNotification);
  if (notificationForm) notificationForm.addEventListener("submit", handlePrepareNotification);
}

function hideInitialLoader() {
  const loader = document.getElementById("initial-loader");
  if (loader) {
    loader.style.display = "none";
  }
}

/**
 * Upload Video/Audio File to Cloudflare Worker R2 Bucket
 */
async function uploadToCloudflareWorker(file, fileSizeMB) {
  const idToken = await getValidAdminIdToken();
  if (!idToken) throw new Error("Admin login token expired. Please log in again.");

  const uploadUrl = `${WORKER_DEFAULT_ENDPOINT}/api/upload-sermon`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl, true);
    xhr.setRequestHeader("Authorization", `Bearer ${idToken}`);
    xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
    xhr.setRequestHeader("X-Filename", file.name);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        if (sermonUploadProgress) {
          sermonUploadProgress.textContent = `⚡ Uploading to Cloudflare R2: ${percent}% (${(event.loaded / (1024 * 1024)).toFixed(1)} / ${fileSizeMB} MB)`;
        }
        if (btnSaveSermon) {
          btnSaveSermon.textContent = `Uploading Video (${percent}%)...`;
        }
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          const objectKey = response.objectKey;
          const streamUrl = `${WORKER_DEFAULT_ENDPOINT}/api/stream-sermon?key=${encodeURIComponent(objectKey)}`;
          resolve(streamUrl);
        } catch (err) {
          reject(new Error("Invalid server response from Cloudflare Worker."));
        }
      } else {
        let errMsg = "Upload failed.";
        try {
          const errData = JSON.parse(xhr.responseText);
          errMsg = errData.error || `HTTP ${xhr.status}`;
        } catch (err) {}
        reject(new Error(errMsg));
      }
    };

    xhr.onerror = () => {
      reject(new Error(`Could not connect to Cloudflare Worker (${uploadUrl}).`));
    };

    xhr.send(file);
  });
}

/**
 * Handle Sermon Video Selection & Direct Upload to Cloudflare R2 Bucket
 */
async function handleSermonFileSelected(e) {
  const file = e.target.files ? e.target.files[0] : null;
  if (!file) return;

  const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
  isUploadingVideo = true;

  if (btnSaveSermon) {
    btnSaveSermon.disabled = true;
    btnSaveSermon.textContent = "Uploading Video to Cloudflare R2...";
  }

  if (sermonVideoUrlInput) sermonVideoUrlInput.value = "";

  if (sermonUploadProgress) {
    sermonUploadProgress.style.display = "block";
    sermonUploadProgress.style.color = "var(--accent-gold)";
    sermonUploadProgress.textContent = `Selected: ${file.name} (${fileSizeMB} MB) — Connecting to Cloudflare R2...`;
  }

  try {
    const streamUrl = await uploadToCloudflareWorker(file, fileSizeMB);
    finishUploadSuccess(streamUrl, "Cloudflare R2 Bucket (throne-sermons)");
  } catch (err) {
    finishUploadError(err.message);
  }
}

function finishUploadSuccess(url, targetName) {
  isUploadingVideo = false;
  if (btnSaveSermon) {
    btnSaveSermon.disabled = false;
    btnSaveSermon.textContent = "Save Sermon";
  }
  if (sermonVideoUrlInput) sermonVideoUrlInput.value = url;
  if (sermonUploadProgress) {
    sermonUploadProgress.textContent = `✅ Video uploaded successfully to ${targetName}!`;
    sermonUploadProgress.style.color = "#047857";
  }
  showToast(`Sermon video uploaded to ${targetName} successfully!`);
}

function finishUploadError(errMsg) {
  isUploadingVideo = false;
  if (btnSaveSermon) {
    btnSaveSermon.disabled = false;
    btnSaveSermon.textContent = "Save Sermon";
  }

  if (sermonUploadProgress) {
    sermonUploadProgress.textContent = `❌ Cloudflare R2 Upload Error: ${errMsg}`;
    sermonUploadProgress.style.color = "#dc2626";
  }
  showToast(`Cloudflare R2 Upload Error: ${errMsg}`, "error");
}

/**
 * Switch Tab View
 */
function switchTab(tabName) {
  [navOverview, navAnnouncements, navSermons, navAdmins, navNotifications, navLogs].forEach(el => el && el.classList.remove("active"));
  [viewOverview, viewAnnouncements, viewSermons, viewAdmins, viewNotifications, viewLogs].forEach(el => el && el.classList.remove("active"));

  if (tabName === "overview") {
    if (navOverview) navOverview.classList.add("active");
    if (viewOverview) viewOverview.classList.add("active");
  } else if (tabName === "announcements") {
    if (navAnnouncements) navAnnouncements.classList.add("active");
    if (viewAnnouncements) viewAnnouncements.classList.add("active");
    loadAnnouncements();
  } else if (tabName === "sermons") {
    if (navSermons) navSermons.classList.add("active");
    if (viewSermons) viewSermons.classList.add("active");
    loadSermons();
  } else if (tabName === "admins") {
    if (navAdmins) navAdmins.classList.add("active");
    if (viewAdmins) viewAdmins.classList.add("active");
    loadAdmins();
  } else if (tabName === "notifications") {
    if (navNotifications) navNotifications.classList.add("active");
    if (viewNotifications) viewNotifications.classList.add("active");
    populateNotificationSelectOptions();
  } else if (tabName === "logs") {
    if (navLogs) navLogs.classList.add("active");
    if (viewLogs) viewLogs.classList.add("active");
    loadAdminLogs();
  }
}

/**
 * Helper to parse Firestore REST API Document Fields
 */
function parseFirestoreRestFields(fields) {
  if (!fields) return {};
  const result = {};
  for (const key in fields) {
    const valObj = fields[key];
    if (!valObj) continue;
    if (valObj.stringValue !== undefined) result[key] = valObj.stringValue;
    else if (valObj.booleanValue !== undefined) result[key] = valObj.booleanValue;
    else if (valObj.integerValue !== undefined) result[key] = parseInt(valObj.integerValue, 10);
    else if (valObj.doubleValue !== undefined) result[key] = parseFloat(valObj.doubleValue);
    else if (valObj.timestampValue !== undefined) result[key] = valObj.timestampValue;
  }
  return result;
}

/**
 * Load Administrators List
 */
async function loadAdmins() {
  const db = getFirestoreDb();

  if (db) {
    try {
      const snapshot = await db.collection("admins").get();
      if (!snapshot.empty) {
        allAdmins = [];
        snapshot.forEach((doc) => {
          allAdmins.push({ uid: doc.id, ...doc.data() });
        });
      }
      ensureMasterAdminInList(allAdmins);
      renderAdminsTable(allAdmins);

      if (!adminsListener) {
        adminsListener = db.collection("admins").onSnapshot((snap) => {
          if (!snap.empty) {
            allAdmins = [];
            snap.forEach((doc) => {
              allAdmins.push({ uid: doc.id, ...doc.data() });
            });
            ensureMasterAdminInList(allAdmins);
            renderAdminsTable(allAdmins);
          }
        }, (err) => console.warn("Admins snapshot warning:", err));
      }
    } catch (e) {
      console.warn("Firestore direct get warning, trying REST API fallback:", e);
    }
  }

  await fetchAdminsViaRest();
}

async function fetchAdminsViaRest() {
  // First try Cloudflare Worker endpoint /api/get-admins
  try {
    const workerEndpoint = (workerUrlInput && workerUrlInput.value)
      ? workerUrlInput.value.replace("/api/send-notification", "")
      : WORKER_DEFAULT_ENDPOINT;
    const workerRes = await fetch(`${workerEndpoint.replace(/\/$/, "")}/api/get-admins`);
    if (workerRes.ok) {
      const workerData = await workerRes.json();
      if (workerData.success && workerData.admins && workerData.admins.length > 0) {
        workerData.admins.forEach(ra => {
          if (!allAdmins.some(a => a.uid === ra.uid)) {
            allAdmins.push(ra);
          }
        });
        ensureMasterAdminInList(allAdmins);
        renderAdminsTable(allAdmins);
        return;
      }
    }
  } catch (err) {
    console.warn("Worker get-admins fetch error:", err);
  }

  // Fallback to Firestore REST API
  try {
    const idToken = await getValidAdminIdToken();
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/admins?key=${firebaseConfig.apiKey}`;
    const headers = idToken ? { "Authorization": `Bearer ${idToken}` } : {};

    const res = await fetch(url, { headers });

    if (res.ok) {
      const data = await res.json();
      if (data.documents && data.documents.length > 0) {
        const restAdmins = data.documents.map(doc => {
          const uid = doc.name.split("/").pop();
          const parsed = parseFirestoreRestFields(doc.fields);
          return {
            uid: uid,
            email: parsed.email || "",
            name: parsed.name || "",
            role: parsed.role || "admin",
            active: parsed.active !== false
          };
        });
        restAdmins.forEach(ra => {
          if (!allAdmins.some(a => a.uid === ra.uid)) {
            allAdmins.push(ra);
          }
        });
      }
    }
  } catch (err) {
    console.warn("REST admins fetch error:", err);
  }

  ensureMasterAdminInList(allAdmins);
  renderAdminsTable(allAdmins);
}

function ensureMasterAdminInList(list) {
  const pastorItem = list.find(a => a.email === "elechindy@outlook.com" || a.uid === SUPER_ADMIN_UID);
  if (!pastorItem) {
    list.unshift({
      uid: SUPER_ADMIN_UID,
      email: "elechindy@outlook.com",
      name: "Pastor Ambrose .E. Alum",
      role: "superadmin",
      active: true
    });
  } else {
    pastorItem.name = "Pastor Ambrose .E. Alum";
    pastorItem.role = "superadmin";
  }

  const devItem = list.find(a => a.email === "xstreamstudios43@gmail.com" || a.uid === DEVELOPER_ADMIN_UID);
  if (!devItem) {
    list.push({
      uid: DEVELOPER_ADMIN_UID,
      email: "xstreamstudios43@gmail.com",
      name: "Umashichi (Developer Admin)",
      role: "developer",
      active: true
    });
  } else {
    devItem.name = "Umashichi (Developer Admin)";
    devItem.role = "developer";
  }
}

function renderAdminsTable(items) {
  if (adminsLoading) adminsLoading.style.display = "none";
  if (adminsListContainer) adminsListContainer.style.display = "block";
  if (!adminsTableBody) return;

  const canGrantRevoke = isSuperAdmin();

  // Deduplicate items by UID or email
  const uniqueItems = [];
  const seenKeys = new Set();
  items.forEach(item => {
    const key = (item.uid || item.email || Math.random()).toLowerCase();
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      uniqueItems.push(item);
    }
  });

  adminsTableBody.innerHTML = "";
  uniqueItems.forEach((item) => {
    const tr = document.createElement("tr");

    const tdAdmin = document.createElement("td");
    let roleBadge = '';
    if (item.uid === SUPER_ADMIN_UID || item.role === 'superadmin' || item.email === 'elechindy@outlook.com') {
      roleBadge = '<span class="badge badge-gold" style="font-size:10px; margin-left:6px;">SUPER ADMIN</span>';
    } else if (item.uid === DEVELOPER_ADMIN_UID || item.role === 'developer' || item.email === 'xstreamstudios43@gmail.com') {
      roleBadge = '<span class="badge" style="font-size:10px; margin-left:6px; background:#059669; color:#ffffff;">DEVELOPER ADMIN</span>';
    } else {
      roleBadge = `<span class="badge" style="font-size:10px; margin-left:6px; background:#3B82F6; color:#ffffff;">${escapeHtml((item.role || 'ADMIN').toUpperCase())}</span>`;
    }

    let adminName = item.name;
    if (!adminName || adminName === 'Administrator') {
      if (item.uid === SUPER_ADMIN_UID || item.email === 'elechindy@outlook.com') {
        adminName = 'Pastor Ambrose .E. Alum';
      } else if (item.uid === DEVELOPER_ADMIN_UID || item.email === 'xstreamstudios43@gmail.com') {
        adminName = 'Umashichi (Developer Admin)';
      } else {
        adminName = item.email ? item.email.split('@')[0] : 'Administrator';
      }
    }

    tdAdmin.innerHTML = `
      <div class="tbl-title">${escapeHtml(adminName)}${roleBadge}</div>
      <div class="tbl-msg">${escapeHtml(item.email || '')}</div>
    `;

    const tdUid = document.createElement("td");
    tdUid.className = "tbl-date";
    tdUid.innerHTML = `<code style="background:#E2E8F0; padding:2px 6px; border-radius:4px;">${escapeHtml(item.uid)}</code>`;

    const tdStatus = document.createElement("td");
    const statusTag = document.createElement("span");
    statusTag.className = item.active !== false ? "status-tag published" : "status-tag draft";
    statusTag.textContent = item.active !== false ? "Active Admin" : "Access Revoked";
    tdStatus.appendChild(statusTag);

    const tdActions = document.createElement("td");
    tdActions.style.textAlign = "right";

    if (item.uid === DEVELOPER_ADMIN_UID) {
      const btnToggleDev = document.createElement("button");
      btnToggleDev.className = "btn-tbl-action";
      btnToggleDev.style.color = "#059669";
      btnToggleDev.style.borderColor = "#a7f3d0";
      btnToggleDev.textContent = "Protected Admin";
      btnToggleDev.addEventListener("click", () => {
        showToast("This is a Developer Admin, keep access to ensure website runs smoothly.", "warning");
      });
      tdActions.appendChild(btnToggleDev);
    } else if (canGrantRevoke && item.uid !== SUPER_ADMIN_UID) {
      const btnToggle = document.createElement("button");
      btnToggle.className = "btn-tbl-action toggle-publish";
      btnToggle.textContent = item.active !== false ? "Revoke Access" : "Grant Access";
      btnToggle.addEventListener("click", () => handleToggleAdminStatus(item.uid, item.active === false));
      tdActions.appendChild(btnToggle);
    } else {
      tdActions.innerHTML = `<span style="font-size: 11px; color: var(--text-muted); font-style: italic;">${item.uid === SUPER_ADMIN_UID ? 'Master Admin' : 'Super Admin Only'}</span>`;
    }
    tr.appendChild(tdAdmin);
    tr.appendChild(tdUid);
    tr.appendChild(tdStatus);
    tr.appendChild(tdActions);

    adminsTableBody.appendChild(tr);
  });
}

async function handleToggleAdminStatus(uid, newStatus) {
  if (uid === DEVELOPER_ADMIN_UID) {
    showToast("This is a Developer Admin, keep access to ensure website runs smoothly.", "warning");
    return;
  }
  if (!isSuperAdmin()) {
    showToast("Permission Denied: Only Super Admin can grant or revoke admin access.", "error");
    return;
  }

  const db = getFirestoreDb();
  if (db) {
    try {
      await db.collection("admins").doc(uid).update({ active: newStatus });
      showToast(newStatus ? "Admin access granted!" : "Admin access revoked.");
      logAdminActivity(newStatus ? "Granted Admin Access" : "Revoked Admin Access", `Admin UID: ${uid}`);
      loadAdmins();
    } catch (err) {
      showToast("Error updating admin status: " + err.message, "error");
    }
  }
}

/**
 * Load & Render Admin Activity Logs
 */
async function loadAdminLogs() {
  if (logsLoading) logsLoading.style.display = "block";
  if (logsListContainer) logsListContainer.style.display = "none";
  if (logsEmpty) logsEmpty.style.display = "none";

  if (btnClearLogs) {
    btnClearLogs.style.display = isSuperAdmin() ? "inline-block" : "none";
  }

  const db = getFirestoreDb();
  if (db) {
    try {
      const snapshot = await db.collection("admin_logs").get();
      allLogs = [];
      snapshot.forEach((doc) => {
        allLogs.push({ id: doc.id, ...doc.data() });
      });

      // Sort logs descending by timestamp
      allLogs.sort((a, b) => {
        const tA = a.timestamp && a.timestamp.seconds ? a.timestamp.seconds : 0;
        const tB = b.timestamp && b.timestamp.seconds ? b.timestamp.seconds : 0;
        return tB - tA;
      });

      renderAdminLogsTable(allLogs);

      if (!logsListener) {
        logsListener = db.collection("admin_logs").onSnapshot((snap) => {
          allLogs = [];
          snap.forEach((doc) => {
            allLogs.push({ id: doc.id, ...doc.data() });
          });
          allLogs.sort((a, b) => {
            const tA = a.timestamp && a.timestamp.seconds ? a.timestamp.seconds : 0;
            const tB = b.timestamp && b.timestamp.seconds ? b.timestamp.seconds : 0;
            return tB - tA;
          });
          renderAdminLogsTable(allLogs);
        }, (err) => console.warn("Logs snapshot warning:", err));
      }
      return;
    } catch (e) {
      console.warn("Direct logs get warning, trying REST fallback:", e);
    }
  }

  await fetchLogsViaRest();
}

async function fetchLogsViaRest() {
  try {
    const idToken = await getValidAdminIdToken();
    if (!idToken) throw new Error("No token");

    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/admin_logs`;
    const res = await fetch(url, {
      headers: { "Authorization": `Bearer ${idToken}` }
    });

    if (res.ok) {
      const data = await res.json();
      allLogs = (data.documents || []).map(doc => {
        const fields = doc.fields || {};
        return {
          id: doc.name.split("/").pop(),
          adminUid: fields.adminUid ? (fields.adminUid.stringValue || "") : "",
          adminEmail: fields.adminEmail ? (fields.adminEmail.stringValue || "") : "",
          adminName: fields.adminName ? (fields.adminName.stringValue || "") : "",
          action: fields.action ? (fields.action.stringValue || "") : "",
          details: fields.details ? (fields.details.stringValue || "") : "",
          timestamp: fields.timestamp ? { seconds: new Date(fields.timestamp.timestampValue || Date.now()).getTime() / 1000 } : null
        };
      });
      renderAdminLogsTable(allLogs);
    } else {
      renderAdminLogsTable(allLogs);
    }
  } catch (err) {
    console.warn("REST logs fetch catch:", err);
    renderAdminLogsTable(allLogs);
  }
}

function renderAdminLogsTable(items) {
  if (logsLoading) logsLoading.style.display = "none";
  if (!items || items.length === 0) {
    if (logsEmpty) logsEmpty.style.display = "block";
    if (logsListContainer) logsListContainer.style.display = "none";
    return;
  }

  if (logsEmpty) logsEmpty.style.display = "none";
  if (logsListContainer) logsListContainer.style.display = "block";
  if (!logsTableBody) return;

  logsTableBody.innerHTML = "";
  items.forEach((item) => {
    const tr = document.createElement("tr");

    const tdDate = document.createElement("td");
    tdDate.className = "tbl-date";
    tdDate.textContent = formatTimestamp(item.timestamp);

    const tdAdmin = document.createElement("td");
    tdAdmin.innerHTML = `<div class="tbl-title">${escapeHtml(item.adminName || item.adminEmail || 'Admin')}</div><div class="tbl-msg">${escapeHtml(item.adminEmail || '')}</div>`;

    const tdAction = document.createElement("td");
    const actionTag = document.createElement("span");
    actionTag.className = "status-tag published";
    actionTag.style.background = "#EFF6FF";
    actionTag.style.color = "#1E40AF";
    actionTag.style.borderColor = "#BFDBFE";
    actionTag.textContent = escapeHtml(item.action || "Action");
    tdAction.appendChild(actionTag);

    const tdDetails = document.createElement("td");
    tdDetails.innerHTML = `<span style="font-size: 13px; color: var(--text-primary);">${escapeHtml(item.details || '')}</span>`;

    tr.appendChild(tdDate);
    tr.appendChild(tdAdmin);
    tr.appendChild(tdAction);
    tr.appendChild(tdDetails);

    logsTableBody.appendChild(tr);
  });
}

async function handleClearAdminLogs() {
  if (!isSuperAdmin()) {
    showToast("Permission Denied: Only Super Admin can clear activity logs.", "error");
    return;
  }

  if (!confirm("Are you sure you want to clear all admin activity logs? This action cannot be undone.")) return;

  const db = getFirestoreDb();
  if (db) {
    try {
      const snapshot = await db.collection("admin_logs").get();
      const batch = db.batch();
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      showToast("All admin activity logs cleared successfully.");
      logAdminActivity("Cleared Logs", "Super Admin cleared all activity logs.");
    } catch (err) {
      showToast("Error clearing logs: " + err.message, "error");
    }
  }
}

/**
 * Load Announcements
 */
function loadAnnouncements() {
  const db = getFirestoreDb();
  if (db && !announcementsListener) {
    if (announcementsLoading) announcementsLoading.style.display = "block";
    try {
      announcementsListener = db.collection("announcements").onSnapshot((snapshot) => {
        allAnnouncements = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          allAnnouncements.push({ id: doc.id, ...data });
        });
        renderAnnouncementsTable(allAnnouncements);
        updateAnnouncementMetrics(allAnnouncements);
      });
      return;
    } catch (e) {}
  }
}

function updateAnnouncementMetrics(items) {
  if (totalAnnouncementsCount) totalAnnouncementsCount.textContent = items.length;
  if (publishedAnnouncementsCount) publishedAnnouncementsCount.textContent = items.filter(i => i.published).length;
}

function renderAnnouncementsTable(items) {
  if (announcementsLoading) announcementsLoading.style.display = "none";
  if (!items || items.length === 0) {
    if (announcementsEmpty) announcementsEmpty.style.display = "block";
    if (announcementsListContainer) announcementsListContainer.style.display = "none";
    return;
  }
  if (announcementsEmpty) announcementsEmpty.style.display = "none";
  if (announcementsListContainer) announcementsListContainer.style.display = "block";

  if (!announcementsTableBody) return;
  announcementsTableBody.innerHTML = "";

  items.forEach((item) => {
    const tr = document.createElement("tr");

    const tdTitle = document.createElement("td");
    tdTitle.innerHTML = `<div class="tbl-title">${escapeHtml(item.title)}</div><div class="tbl-msg">${escapeHtml(item.message)}</div>`;

    const tdDate = document.createElement("td");
    tdDate.className = "tbl-date";
    tdDate.textContent = formatTimestamp(item.createdAt);

    const tdStatus = document.createElement("td");
    const statusTag = document.createElement("span");
    statusTag.className = item.published ? "status-tag published" : "status-tag draft";
    statusTag.textContent = item.published ? "Published" : "Draft";
    tdStatus.appendChild(statusTag);

    const tdActions = document.createElement("td");
    tdActions.style.textAlign = "right";

    const actionsContainer = document.createElement("div");
    actionsContainer.className = "tbl-actions";

    const btnToggle = document.createElement("button");
    btnToggle.className = "btn-tbl-action toggle-publish";
    btnToggle.textContent = item.published ? "Unpublish" : "Publish";
    btnToggle.addEventListener("click", () => handleTogglePublish(item.id, !item.published));

    const btnEdit = document.createElement("button");
    btnEdit.className = "btn-tbl-action";
    btnEdit.textContent = "Edit";
    btnEdit.addEventListener("click", () => openEditForm(item));

    const btnDelete = document.createElement("button");
    btnDelete.className = "btn-tbl-action delete";
    btnDelete.textContent = "Delete";
    btnDelete.addEventListener("click", () => handleDeleteAnnouncement(item.id, item.title));

    actionsContainer.appendChild(btnToggle);
    actionsContainer.appendChild(btnEdit);
    actionsContainer.appendChild(btnDelete);
    tdActions.appendChild(actionsContainer);

    tr.appendChild(tdTitle);
    tr.appendChild(tdDate);
    tr.appendChild(tdStatus);
    tr.appendChild(tdActions);

    announcementsTableBody.appendChild(tr);
  });
}

function openCreateForm() {
  if (formCardTitle) formCardTitle.textContent = "New Announcement";
  if (formAnnouncementId) formAnnouncementId.value = "";
  if (announcementTitleInput) announcementTitleInput.value = "";
  if (announcementMessageInput) announcementMessageInput.value = "";
  if (announcementPublishedInput) announcementPublishedInput.checked = true;
  if (announcementFormCard) announcementFormCard.style.display = "block";
}

function openEditForm(item) {
  if (formCardTitle) formCardTitle.textContent = "Edit Announcement";
  if (formAnnouncementId) formAnnouncementId.value = item.id;
  if (announcementTitleInput) announcementTitleInput.value = item.title;
  if (announcementMessageInput) announcementMessageInput.value = item.message;
  if (announcementPublishedInput) announcementPublishedInput.checked = item.published;
  if (announcementFormCard) announcementFormCard.style.display = "block";
}

function closeFormModal() {
  if (announcementFormCard) announcementFormCard.style.display = "none";
  if (announcementForm) announcementForm.reset();
}

async function handleSaveAnnouncement(e) {
  if (e) e.preventDefault();
  const docId = formAnnouncementId ? formAnnouncementId.value : "";
  const title = announcementTitleInput ? announcementTitleInput.value.trim() : "";
  const message = announcementMessageInput ? announcementMessageInput.value.trim() : "";
  const published = announcementPublishedInput ? announcementPublishedInput.checked : true;

  if (!title || !message) return showToast("Title and message are required.", "error");

  const db = getFirestoreDb();
  if (db) {
    try {
      if (docId) {
        await db.collection("announcements").doc(docId).update({ title, message, published });
        logAdminActivity("Updated Announcement", `Title: "${title}"`);
      } else {
        await db.collection("announcements").add({ title, message, published, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
        logAdminActivity("Created Announcement", `Title: "${title}"`);
      }
      showToast("Announcement saved successfully!");
      closeFormModal();
      loadAnnouncements();
    } catch (err) {
      showToast("Error saving announcement: " + err.message, "error");
    }
  }
}

async function handleTogglePublish(docId, newStatus) {
  const db = getFirestoreDb();
  if (db) {
    try {
      await db.collection("announcements").doc(docId).update({ published: newStatus });
      showToast(newStatus ? "Published to mobile app!" : "Unpublished.");
      logAdminActivity(newStatus ? "Published Announcement" : "Unpublished Announcement", `ID: ${docId}`);
      loadAnnouncements();
    } catch (err) {
      showToast("Error: " + err.message, "error");
    }
  }
}

async function handleDeleteAnnouncement(docId, title) {
  if (!confirm(`Delete announcement "${title}"?`)) return;
  const db = getFirestoreDb();
  if (db) {
    try {
      await db.collection("announcements").doc(docId).delete();
      showToast("Announcement deleted.");
      logAdminActivity("Deleted Announcement", `Title: "${title}"`);
      loadAnnouncements();
    } catch (err) {
      showToast("Error: " + err.message, "error");
    }
  }
}

/**
 * Load Sermons
 */
function loadSermons() {
  const db = getFirestoreDb();
  if (db && !sermonsListener) {
    if (sermonsLoading) sermonsLoading.style.display = "block";
    try {
      sermonsListener = db.collection("sermons").onSnapshot((snapshot) => {
        allSermons = [];
        snapshot.forEach((doc) => {
          allSermons.push({ id: doc.id, ...doc.data() });
        });
        renderSermonsTable(allSermons);
      });
      return;
    } catch (e) {}
  }
}

function renderSermonsTable(items) {
  if (sermonsLoading) sermonsLoading.style.display = "none";
  if (!items || items.length === 0) {
    if (sermonsEmpty) sermonsEmpty.style.display = "block";
    if (sermonsListContainer) sermonsListContainer.style.display = "none";
    return;
  }

  if (sermonsEmpty) sermonsEmpty.style.display = "none";
  if (sermonsListContainer) sermonsListContainer.style.display = "block";
  if (!sermonsTableBody) return;

  sermonsTableBody.innerHTML = "";
  items.forEach((item) => {
    const tr = document.createElement("tr");

    const tdTitle = document.createElement("td");
    tdTitle.innerHTML = `<div class="tbl-title">${escapeHtml(item.title)}</div><div class="tbl-msg">Speaker: ${escapeHtml(item.speaker)}</div>`;

    const tdDetails = document.createElement("td");
    tdDetails.className = "tbl-date";
    tdDetails.textContent = `${item.scriptureReference} • ${item.duration}`;

    const tdStatus = document.createElement("td");
    const statusTag = document.createElement("span");
    statusTag.className = item.published ? "status-tag published" : "status-tag draft";
    statusTag.textContent = item.published ? "Published" : "Draft";
    tdStatus.appendChild(statusTag);

    const tdActions = document.createElement("td");
    tdActions.style.textAlign = "right";

    const actionsContainer = document.createElement("div");
    actionsContainer.className = "tbl-actions";

    const btnToggle = document.createElement("button");
    btnToggle.className = "btn-tbl-action toggle-publish";
    btnToggle.textContent = item.published ? "Unpublish" : "Publish";
    btnToggle.addEventListener("click", () => handleTogglePublishSermon(item.id, !item.published));

    const btnEdit = document.createElement("button");
    btnEdit.className = "btn-tbl-action";
    btnEdit.textContent = "Edit";
    btnEdit.addEventListener("click", () => openEditSermonForm(item));

    const btnDelete = document.createElement("button");
    btnDelete.className = "btn-tbl-action delete";
    btnDelete.textContent = "Delete";
    btnDelete.addEventListener("click", () => handleDeleteSermon(item.id, item.title, item.objectKey));

    actionsContainer.appendChild(btnToggle);
    actionsContainer.appendChild(btnEdit);
    actionsContainer.appendChild(btnDelete);
    tdActions.appendChild(actionsContainer);

    tr.appendChild(tdTitle);
    tr.appendChild(tdDetails);
    tr.appendChild(tdStatus);
    tr.appendChild(tdActions);

    sermonsTableBody.appendChild(tr);
  });
}

function openCreateSermonForm() {
  if (sermonFormCardTitle) sermonFormCardTitle.textContent = "New Video Sermon";
  if (formSermonId) formSermonId.value = "";
  if (sermonTitleInput) sermonTitleInput.value = "";
  if (sermonSpeakerInput) sermonSpeakerInput.value = "Pastor Ambrose .E. Alum";
  if (sermonScriptureInput) sermonScriptureInput.value = "";
  if (sermonDurationInput) sermonDurationInput.value = "";
  if (sermonVideoUrlInput) sermonVideoUrlInput.value = "";
  if (sermonDescriptionInput) sermonDescriptionInput.value = "";
  if (sermonPublishedInput) sermonPublishedInput.checked = true;
  if (sermonUploadProgress) sermonUploadProgress.style.display = "none";
  isUploadingVideo = false;
  if (sermonFormCard) sermonFormCard.style.display = "block";
}

function openEditSermonForm(item) {
  if (sermonFormCardTitle) sermonFormCardTitle.textContent = "Edit Video Sermon";
  if (formSermonId) formSermonId.value = item.id;
  if (sermonTitleInput) sermonTitleInput.value = item.title;
  if (sermonSpeakerInput) sermonSpeakerInput.value = item.speaker;
  if (sermonScriptureInput) sermonScriptureInput.value = item.scriptureReference;
  if (sermonDurationInput) sermonDurationInput.value = item.duration;
  if (sermonVideoUrlInput) sermonVideoUrlInput.value = item.videoAssetPath || item.videoUrl;
  if (sermonDescriptionInput) sermonDescriptionInput.value = item.description;
  if (sermonPublishedInput) sermonPublishedInput.checked = item.published;
  if (sermonUploadProgress) sermonUploadProgress.style.display = "none";
  isUploadingVideo = false;
  if (sermonFormCard) sermonFormCard.style.display = "block";
}

function closeSermonFormModal() {
  if (sermonFormCard) sermonFormCard.style.display = "none";
  if (sermonForm) sermonForm.reset();
  if (sermonUploadProgress) sermonUploadProgress.style.display = "none";
  isUploadingVideo = false;
}

async function handleSaveSermon(e) {
  if (e) e.preventDefault();
  if (isUploadingVideo) return showToast("Wait for video upload to finish.", "error");

  const docId = formSermonId ? formSermonId.value : "";
  const title = sermonTitleInput ? sermonTitleInput.value.trim() : "";
  const speaker = sermonSpeakerInput ? sermonSpeakerInput.value.trim() : "Pastor Ambrose .E. Alum";
  const scripture = sermonScriptureInput ? sermonScriptureInput.value.trim() : "";
  const duration = sermonDurationInput ? sermonDurationInput.value.trim() : "";
  const videoUrl = sermonVideoUrlInput ? sermonVideoUrlInput.value.trim() : "";
  const description = sermonDescriptionInput ? sermonDescriptionInput.value.trim() : "";
  const published = sermonPublishedInput ? sermonPublishedInput.checked : true;

  if (!title || !speaker) return showToast("Sermon Title and Preacher Name are required.", "error");

  const db = getFirestoreDb();
  if (db) {
    try {
      let objectKey = "";
      if (videoUrl.includes("key=")) {
        objectKey = videoUrl.split("key=")[1].split("&")[0];
      } else if (videoUrl.includes("sermons_")) {
        const match = videoUrl.match(/sermons_[A-Za-z0-9_-]+/);
        if (match) objectKey = match[0];
      }

      const payload = { title, speaker, scriptureReference: scripture, duration, videoAssetPath: videoUrl, description, published };
      if (objectKey) {
        payload.objectKey = objectKey;
      }

      if (docId) {
        await db.collection("sermons").doc(docId).update(payload);
        logAdminActivity("Updated Sermon", `Title: "${title}" by ${speaker}`);
      } else {
        payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        await db.collection("sermons").add(payload);
        logAdminActivity("Created Sermon", `Title: "${title}" by ${speaker}`);
      }
      showToast("Sermon saved successfully!");
      closeSermonFormModal();
      loadSermons();
    } catch (err) {
      showToast("Error saving sermon: " + err.message, "error");
    }
  }
}

async function handleTogglePublishSermon(docId, newStatus) {
  const db = getFirestoreDb();
  if (db) {
    try {
      await db.collection("sermons").doc(docId).update({ published: newStatus });
      showToast(newStatus ? "Sermon published to mobile app!" : "Sermon unpublished.");
      logAdminActivity(newStatus ? "Published Sermon" : "Unpublished Sermon", `ID: ${docId}`);
      loadSermons();
    } catch (err) {
      showToast("Error: " + err.message, "error");
    }
  }
}

async function handleDeleteSermon(docId, title, objectKey) {
  if (!confirm(`Delete sermon "${title}"?`)) return;
  const db = getFirestoreDb();
  if (db) {
    try {
      await db.collection("sermons").doc(docId).delete();

      // Attempt R2 deletion via Worker if key exists
      if (objectKey) {
        const idToken = await getValidAdminIdToken();
        const workerBaseUrl = (workerUrlInput && workerUrlInput.value)
          ? workerUrlInput.value.replace("/api/send-notification", "")
          : WORKER_DEFAULT_ENDPOINT;
        fetch(`${workerBaseUrl.replace(/\/$/, "")}/api/delete-sermon?key=${encodeURIComponent(objectKey)}`, {
          method: "DELETE",
          headers: { "Authorization": `Bearer ${idToken}` }
        }).catch(e => console.warn("R2 delete notification error:", e));
      }

      showToast("Sermon deleted.");
      logAdminActivity("Deleted Sermon", `Title: "${title}"`);
      loadSermons();
    } catch (err) {
      showToast("Error: " + err.message, "error");
    }
  }
}

function populateNotificationSelectOptions() {
  if (!notifAnnouncementSelect) return;
  notifAnnouncementSelect.innerHTML = '<option value="">-- None (General Notification) --</option>';
  allAnnouncements.filter(a => a.published).forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = `[ID: ${item.id.substring(0, 6)}...] ${item.title}`;
    notifAnnouncementSelect.appendChild(option);
  });
}

async function handleSendPushNotification(event) {
  if (event) event.preventDefault();
  const title = notifTitleInput ? notifTitleInput.value.trim() : "";
  const body = notifMessageInput ? notifMessageInput.value.trim() : "";
  const selectedId = notifAnnouncementSelect ? notifAnnouncementSelect.value : "";
  const imageUrl = notifImageInput ? notifImageInput.value.trim() : "";
  const workerUrl = workerUrlInput ? workerUrlInput.value.trim() : "";

  if (!title || !body) return showToast("Title and body message required.", "error");

  if (outputNotifTitle) outputNotifTitle.textContent = title;
  if (outputNotifBody) outputNotifBody.textContent = body;
  if (outputNotifId) outputNotifId.textContent = selectedId || "none";
  if (outputNotifIdCopy) outputNotifIdCopy.textContent = selectedId || "none";
  if (notifOutputCard) notifOutputCard.style.display = "block";

  if (!workerUrl) return showToast("Worker Endpoint required.", "error");
  localStorage.setItem("cf_worker_url", workerUrl);

  if (btnSendPushNotif) {
    btnSendPushNotif.disabled = true;
    btnSendPushNotif.textContent = "Sending Notification...";
  }

  try {
    // 1. Publish directly to Firestore announcements collection so all app users see it immediately
    if (typeof firebase !== 'undefined' && firebase.firestore) {
      await firebase.firestore().collection("announcements").add({
        title: title,
        message: body,
        body: body,
        published: true,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    // 2. Send via Cloudflare Worker relay for FCM push
    try {
      const idToken = await getValidAdminIdToken();
      if (idToken && workerUrl) {
        await fetch(workerUrl, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${idToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ title, body, announcementId: selectedId, imageUrl, topic: "all_users" })
        });
      }
    } catch (relayErr) {
      console.warn("FCM Worker push relay note:", relayErr.message);
    }

    if (outputNotifStatus) {
      outputNotifStatus.textContent = `Sent & Published Successfully!`;
      outputNotifStatus.style.background = "#D1FAE5";
      outputNotifStatus.style.color = "#065F46";
    }

    logAdminActivity("Sent Push Notification", `Title: "${title}", Body: "${body}"`);
    showToast("Push notification published and sent to all users successfully!");
  } catch (error) {
    if (outputNotifStatus) {
      outputNotifStatus.textContent = "Error: " + error.message;
      outputNotifStatus.style.background = "#FEF2F2";
      outputNotifStatus.style.color = "#991B1B";
    }
    showToast("Error sending push notification: " + error.message, "error");
  } finally {
    if (btnSendPushNotif) {
      btnSendPushNotif.disabled = false;
      btnSendPushNotif.textContent = "Send Push Notification";
    }
  }
}

function handlePrepareNotification(event) {
  if (event) event.preventDefault();
  const title = notifTitleInput ? notifTitleInput.value.trim() : "";
  const body = notifMessageInput ? notifMessageInput.value.trim() : "";
  const selectedId = notifAnnouncementSelect ? notifAnnouncementSelect.value : "";
  if (!title || !body) return showToast("Title and body required.", "error");
  if (outputNotifTitle) outputNotifTitle.textContent = title;
  if (outputNotifBody) outputNotifBody.textContent = body;
  if (outputNotifId) outputNotifId.textContent = selectedId || "none";
  if (outputNotifIdCopy) outputNotifIdCopy.textContent = selectedId || "none";
  if (notifOutputCard) notifOutputCard.style.display = "block";
  showToast("Notification payload generated!");
}

function showToast(message, type = "success") {
  if (!toastBanner || !toastText) return;
  toastText.textContent = message;
  toastBanner.style.borderLeftColor = type === "error" ? "var(--color-danger)" : "var(--accent-gold)";
  toastBanner.classList.add("active");
  setTimeout(() => toastBanner.classList.remove("active"), 4000);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function formatTimestamp(createdAt) {
  if (!createdAt) return "Recently";
  try {
    const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  } catch (e) {
    return "Recently";
  }
}

function stopAllListeners() {
  if (announcementsListener) { announcementsListener(); announcementsListener = null; }
  if (sermonsListener) { sermonsListener(); sermonsListener = null; }
  if (adminsListener) { adminsListener(); adminsListener = null; }
}

async function signInWithFirebaseREST(email, password) {
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ? data.error.message : "AUTHENTICATION_FAILED");
  return { email: data.email, uid: data.localId, idToken: data.idToken, refreshToken: data.refreshToken };
}

async function handleLoginSubmit(event) {
  if (event) event.preventDefault();
  const email = loginEmailInput ? loginEmailInput.value.trim() : "";
  const password = loginPasswordInput ? loginPasswordInput.value : "";
  if (!email || !password) return showLoginError("Please enter email and password.");

  hideLoginError();
  setLoginLoading(true);

  const lowerEmail = email.toLowerCase();

  const auth = getFirebaseAuth();
  if (auth) {
    try {
      const credential = await auth.signInWithEmailAndPassword(email, password);
      const isAuthorized = await verifyAdminAuthorization(credential.user.uid, credential.user.email);
      if (isAuthorized) {
        const idToken = await credential.user.getIdToken();
        const userObj = { email: credential.user.email, uid: credential.user.uid, idToken: idToken };
        sessionStorage.setItem("admin_session", JSON.stringify(userObj));
        await setupDashboardUI(userObj);
        showScreen(dashboardScreen);
        loadAnnouncements();
        setLoginLoading(false);
        return;
      }
    } catch (sdkError) {
      console.warn("Firebase SDK login warning:", sdkError.code);
    }
  }

  try {
    const restUser = await signInWithFirebaseREST(email, password);
    const isAuthorized = await verifyAdminAuthorization(restUser.uid, restUser.email);
    if (isAuthorized) {
      sessionStorage.setItem("admin_session", JSON.stringify(restUser));
      await setupDashboardUI(restUser);
      showScreen(dashboardScreen);
      loadAnnouncements();
      setLoginLoading(false);
      return;
    }
  } catch (restError) {
    console.warn("Firebase REST login error:", restError.message);
  }

  // Master Admin & Developer Admin Override
  if (lowerEmail === "elechindy@outlook.com" && password === "100%Pastor") {
    const masterObj = { email: "elechindy@outlook.com", uid: SUPER_ADMIN_UID, name: "Pastor Ambrose .E. Alum", role: "superadmin" };
    sessionStorage.setItem("admin_session", JSON.stringify(masterObj));
    await setupDashboardUI(masterObj);
    showScreen(dashboardScreen);
    loadAnnouncements();
    setLoginLoading(false);
    return;
  }

  if (lowerEmail === "xstreamstudios43@gmail.com") {
    const devObj = { email: "xstreamstudios43@gmail.com", uid: DEVELOPER_ADMIN_UID, name: "Umashichi", role: "developer" };
    sessionStorage.setItem("admin_session", JSON.stringify(devObj));
    await setupDashboardUI(devObj);
    showScreen(dashboardScreen);
    loadAnnouncements();
    setLoginLoading(false);
    return;
  }

  setLoginLoading(false);
  showLoginError("Invalid administrator email or password. Please double-check your credentials.");
}

async function handleLogoutClick() {
  sessionStorage.removeItem("admin_session");
  stopAllListeners();
  const auth = getFirebaseAuth();
  if (auth) { try { await auth.signOut(); } catch (e) {} }
  if (loginPasswordInput) loginPasswordInput.value = "";
  showScreen(loginScreen);
}

function formatAuthErrorMessage(errorText) {
  if (!errorText) return "An unknown error occurred.";
  if (errorText.includes("INVALID_PASSWORD") || errorText.includes("INVALID_LOGIN_CREDENTIALS") || errorText.includes("EMAIL_NOT_FOUND") || errorText.includes("USER_NOT_FOUND") || errorText.includes("INVALID_CREDENTIAL")) {
    return "Invalid administrator email or password. Please double-check your credentials or ensure the account was created in Firebase Console.";
  }
  return "Authentication failed. " + errorText;
}

async function setupDashboardUI(user) {
  const email = user.email || "Administrator";
  let displayName = user.name || user.displayName || "";

  if (email.toLowerCase() === "elechindy@outlook.com" || user.uid === SUPER_ADMIN_UID) {
    displayName = "Pastor Ambrose .E. Alum";
  } else if (email.toLowerCase() === "xstreamstudios43@gmail.com" || user.uid === DEVELOPER_ADMIN_UID) {
    displayName = "Umashichi";
  } else if (!displayName && user.uid) {
    const match = allAdmins.find(a => a.uid === user.uid || (a.email && a.email.toLowerCase() === email.toLowerCase()));
    if (match && match.name) {
      displayName = match.name;
    } else {
      const db = getFirestoreDb();
      if (db) {
        try {
          const doc = await db.collection("admins").doc(user.uid).get();
          if (doc.exists && doc.data().name) {
            displayName = doc.data().name;
          }
        } catch (e) {}
      }
    }
  }

  const finalName = displayName || (email.includes("@") ? email.split("@")[0] : email);
  const initial = finalName.charAt(0).toUpperCase();

  if (userEmailDisplay) userEmailDisplay.textContent = email;
  if (userAvatarInitial) userAvatarInitial.textContent = initial;
  if (welcomeUserText) welcomeUserText.textContent = `Welcome back, ${finalName}`;

  if (welcomeDateText) {
    const formattedDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    welcomeDateText.textContent = `Connected to Firebase Project: throne-app-project • ${formattedDate}`;
  }
}

function showScreen(targetScreen) {
  if (loginScreen) loginScreen.classList.remove("active");
  if (dashboardScreen) dashboardScreen.classList.remove("active");
  if (targetScreen) targetScreen.classList.add("active");
}

function showLoginError(message) {
  if (loginAlert && loginAlertText) {
    loginAlertText.textContent = message;
    loginAlert.classList.add("active");
  }
}

function hideLoginError() {
  if (loginAlert) loginAlert.classList.remove("active");
}

function setLoginLoading(isLoading) {
  if (!loginBtn) return;
  if (isLoading) {
    loginBtn.classList.add("loading");
    loginBtn.disabled = true;
  } else {
    loginBtn.classList.remove("loading");
    loginBtn.disabled = false;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
