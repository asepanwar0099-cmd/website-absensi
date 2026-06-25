const STORAGE_KEYS = {
  lecturers: "qr_attendance_lecturers",
  attendance: "qr_attendance_records",
  accounts: "qr_attendance_accounts",
  currentUser: "qr_attendance_current_user",
  loggedIn: "qr_attendance_logged_in",
};

const defaultLecturers = [
  { id: "198701012015041001", name: "Dr. Andi Pratama", course: "Logika Algoritma" },
  { id: "198903122019032004", name: "Siti Rahma, M.Kom", course: "Basis Data" },
  { id: "197911202010011003", name: "Budi Santoso, M.T", course: "Pemrograman Web" },
];

const defaultAccounts = [
  { name: "Administrator", username: "admin", password: "admin123" },
];

let lecturers = readStorage(STORAGE_KEYS.lecturers, defaultLecturers);
let attendanceRecords = readStorage(STORAGE_KEYS.attendance, []);
let accounts = readStorage(STORAGE_KEYS.accounts, defaultAccounts);
let selectedQrPayload = "";
let html5QrCode = null;
let isScanning = false;

const loginPage = document.getElementById("loginPage");
const appPage = document.getElementById("appPage");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const loginError = document.getElementById("loginError");
const registerMessage = document.getElementById("registerMessage");
const logoutBtn = document.getElementById("logoutBtn");
const pageTitle = document.getElementById("pageTitle");
const currentAdminName = document.getElementById("currentAdminName");
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const navButtons = document.querySelectorAll(".sidebar .nav-link");
const sectionTargetButtons = document.querySelectorAll("[data-section-target]");

const lecturerTable = document.getElementById("lecturerTable");
const lecturerForm = document.getElementById("lecturerForm");
const lecturerModalEl = document.getElementById("lecturerModal");
const lecturerModal = new bootstrap.Modal(lecturerModalEl);
const lecturerModalTitle = document.getElementById("lecturerModalTitle");
const lecturerEditId = document.getElementById("lecturerEditId");
const lecturerId = document.getElementById("lecturerId");
const lecturerName = document.getElementById("lecturerName");
const lecturerCourse = document.getElementById("lecturerCourse");
const addLecturerBtn = document.getElementById("addLecturerBtn");

const qrLecturerSelect = document.getElementById("qrLecturerSelect");
const generateQrBtn = document.getElementById("generateQrBtn");
const downloadQrBtn = document.getElementById("downloadQrBtn");
const qrPlaceholder = document.getElementById("qrPlaceholder");
const qrResult = document.getElementById("qrResult");
const qrCodeBox = document.getElementById("qrCodeBox");
const qrLecturerName = document.getElementById("qrLecturerName");
const qrLecturerMeta = document.getElementById("qrLecturerMeta");

const startScanBtn = document.getElementById("startScanBtn");
const stopScanBtn = document.getElementById("stopScanBtn");
const simulateScanBtn = document.getElementById("simulateScanBtn");
const refreshCameraBtn = document.getElementById("refreshCameraBtn");
const cameraSelect = document.getElementById("cameraSelect");
const scanMessage = document.getElementById("scanMessage");

const totalLecturers = document.getElementById("totalLecturers");
const presentToday = document.getElementById("presentToday");
const absentToday = document.getElementById("absentToday");
const todayActivityTable = document.getElementById("todayActivityTable");
const attendanceTable = document.getElementById("attendanceTable");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const printReportBtn = document.getElementById("printReportBtn");
const clearReportBtn = document.getElementById("clearReportBtn");

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  renderAll();

  if (localStorage.getItem(STORAGE_KEYS.loggedIn) === "true") {
    showApp();
  } else {
    showLogin();
  }
});

function bindEvents() {
  loginForm.addEventListener("submit", handleLogin);
  registerForm.addEventListener("submit", handleRegister);
  logoutBtn.addEventListener("click", handleLogout);
  sidebarToggle.addEventListener("click", () => sidebar.classList.toggle("show"));

  navButtons.forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });

  sectionTargetButtons.forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.sectionTarget));
  });

  addLecturerBtn.addEventListener("click", openAddLecturerModal);
  lecturerForm.addEventListener("submit", saveLecturer);
  lecturerTable.addEventListener("click", handleLecturerAction);

  generateQrBtn.addEventListener("click", generateQrCode);
  downloadQrBtn.addEventListener("click", downloadQrCode);

  startScanBtn.addEventListener("click", startScanner);
  stopScanBtn.addEventListener("click", stopScanner);
  simulateScanBtn.addEventListener("click", simulateScan);
  refreshCameraBtn.addEventListener("click", loadCameras);

  exportCsvBtn.addEventListener("click", exportCsv);
  printReportBtn.addEventListener("click", () => window.print());
  clearReportBtn.addEventListener("click", clearAttendance);
}

function handleLogin(event) {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const account = accounts.find((item) => item.username === username && item.password === password);

  if (account) {
    localStorage.setItem(STORAGE_KEYS.loggedIn, "true");
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify({
      name: account.name,
      username: account.username,
    }));
    loginError.classList.add("d-none");
    loginForm.reset();
    showApp();
    return;
  }

  loginError.classList.remove("d-none");
}

function handleRegister(event) {
  event.preventDefault();
  const name = document.getElementById("registerName").value.trim();
  const username = document.getElementById("registerUsername").value.trim();
  const password = document.getElementById("registerPassword").value.trim();

  if (!name || !username || !password) {
    setRegisterMessage("Semua field wajib diisi.", "danger");
    return;
  }

  if (username.length < 4) {
    setRegisterMessage("Username minimal 4 karakter.", "warning");
    return;
  }

  if (password.length < 6) {
    setRegisterMessage("Password minimal 6 karakter.", "warning");
    return;
  }

  const duplicate = accounts.some((account) => account.username.toLowerCase() === username.toLowerCase());
  if (duplicate) {
    setRegisterMessage("Username sudah terdaftar. Gunakan username lain.", "danger");
    return;
  }

  accounts.push({ name, username, password });
  localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
  registerForm.reset();
  setRegisterMessage("Akun berhasil dibuat. Silakan masuk menggunakan akun baru.", "success");

  const loginTab = bootstrap.Tab.getOrCreateInstance(document.getElementById("login-tab"));
  setTimeout(() => {
    loginTab.show();
    document.getElementById("username").value = username;
    document.getElementById("password").focus();
  }, 700);
}

function handleLogout() {
  stopScanner();
  localStorage.removeItem(STORAGE_KEYS.loggedIn);
  localStorage.removeItem(STORAGE_KEYS.currentUser);
  showLogin();
}

function showLogin() {
  loginPage.classList.remove("d-none");
  appPage.classList.add("d-none");
  loginError.classList.add("d-none");
}

function showApp() {
  loginPage.classList.add("d-none");
  appPage.classList.remove("d-none");
  renderCurrentAdmin();
  showSection("dashboardSection");
}

function showSection(sectionId) {
  document.querySelectorAll(".page-section").forEach((section) => {
    section.classList.toggle("active-section", section.id === sectionId);
  });

  navButtons.forEach((button) => {
    const isActive = button.dataset.section === sectionId;
    button.classList.toggle("active", isActive);
    if (isActive) pageTitle.textContent = button.textContent.trim();
  });

  sidebar.classList.remove("show");

  if (sectionId === "scanSection") {
    loadCameras();
  }
}

function renderAll() {
  persist();
  persistAccounts();
  renderLecturers();
  renderLecturerOptions();
  renderAttendance();
  renderDashboard();
}

function renderCurrentAdmin() {
  const currentUser = readStorage(STORAGE_KEYS.currentUser, { name: "Admin" });
  currentAdminName.textContent = currentUser.name || "Admin";
}

function renderLecturers() {
  if (!lecturers.length) {
    lecturerTable.innerHTML = `<tr><td colspan="4" class="text-center text-secondary py-4">Belum ada data dosen.</td></tr>`;
    return;
  }

  lecturerTable.innerHTML = lecturers.map((lecturer) => `
    <tr>
      <td class="fw-semibold">${escapeHtml(lecturer.id)}</td>
      <td>${escapeHtml(lecturer.name)}</td>
      <td>${escapeHtml(lecturer.course)}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${escapeHtml(lecturer.id)}">
          <i class="bi bi-pencil-square"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${escapeHtml(lecturer.id)}">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join("");
}

function renderLecturerOptions() {
  const options = lecturers.map((lecturer) => (
    `<option value="${escapeHtml(lecturer.id)}">${escapeHtml(lecturer.name)} - ${escapeHtml(lecturer.course)}</option>`
  )).join("");

  const emptyOption = `<option value="">Pilih dosen</option>`;
  qrLecturerSelect.innerHTML = emptyOption + options;
}

function renderAttendance() {
  if (!attendanceRecords.length) {
    attendanceTable.innerHTML = `<tr><td colspan="5" class="text-center text-secondary py-4">Belum ada riwayat absensi.</td></tr>`;
    return;
  }

  attendanceTable.innerHTML = attendanceRecords.map((record, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(record.name)}</td>
      <td>${escapeHtml(record.date)}</td>
      <td>${escapeHtml(record.time)}</td>
      <td><span class="badge text-bg-success">${escapeHtml(record.status)}</span></td>
    </tr>
  `).join("");
}

function renderDashboard() {
  const today = getTodayDate();
  const presentIds = new Set(attendanceRecords.filter((record) => record.date === today).map((record) => record.lecturerId));
  const todayRecords = attendanceRecords.filter((record) => record.date === today);

  totalLecturers.textContent = lecturers.length;
  presentToday.textContent = presentIds.size;
  absentToday.textContent = Math.max(lecturers.length - presentIds.size, 0);

  if (!todayRecords.length) {
    todayActivityTable.innerHTML = `<tr><td colspan="4" class="text-center text-secondary py-4">Belum ada absensi hari ini.</td></tr>`;
    return;
  }

  todayActivityTable.innerHTML = todayRecords.map((record) => `
    <tr>
      <td>${escapeHtml(record.name)}</td>
      <td>${escapeHtml(record.course)}</td>
      <td>${escapeHtml(record.time)}</td>
      <td><span class="badge text-bg-success">${escapeHtml(record.status)}</span></td>
    </tr>
  `).join("");
}

function openAddLecturerModal() {
  lecturerModalTitle.textContent = "Tambah Dosen";
  lecturerEditId.value = "";
  lecturerForm.reset();
  lecturerModal.show();
}

function saveLecturer(event) {
  event.preventDefault();
  const oldId = lecturerEditId.value;
  const nextLecturer = {
    id: lecturerId.value.trim(),
    name: lecturerName.value.trim(),
    course: lecturerCourse.value.trim(),
  };

  if (!nextLecturer.id || !nextLecturer.name || !nextLecturer.course) {
    showToast("Semua field wajib diisi.", "danger");
    return;
  }

  const duplicate = lecturers.some((lecturer) => lecturer.id === nextLecturer.id && lecturer.id !== oldId);
  if (duplicate) {
    showToast("NIDN/ID sudah digunakan.", "danger");
    return;
  }

  if (oldId) {
    lecturers = lecturers.map((lecturer) => lecturer.id === oldId ? nextLecturer : lecturer);
    attendanceRecords = attendanceRecords.map((record) => {
      if (record.lecturerId !== oldId) return record;
      return { ...record, lecturerId: nextLecturer.id, name: nextLecturer.name, course: nextLecturer.course };
    });
    showToast("Data dosen berhasil diperbarui.", "success");
  } else {
    lecturers.push(nextLecturer);
    showToast("Data dosen berhasil ditambahkan.", "success");
  }

  lecturerModal.hide();
  renderAll();
}

function handleLecturerAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const lecturer = lecturers.find((item) => item.id === id);
  if (!lecturer) return;

  if (button.dataset.action === "edit") {
    lecturerModalTitle.textContent = "Edit Dosen";
    lecturerEditId.value = lecturer.id;
    lecturerId.value = lecturer.id;
    lecturerName.value = lecturer.name;
    lecturerCourse.value = lecturer.course;
    lecturerModal.show();
    return;
  }

  if (confirm(`Hapus data ${lecturer.name}?`)) {
    lecturers = lecturers.filter((item) => item.id !== id);
    attendanceRecords = attendanceRecords.filter((record) => record.lecturerId !== id);
    resetQrPreview();
    renderAll();
    showToast("Data dosen berhasil dihapus.", "success");
  }
}

function generateQrCode() {
  const id = qrLecturerSelect.value;
  const lecturer = lecturers.find((item) => item.id === id);

  if (!lecturer) {
    showToast("Pilih dosen terlebih dahulu.", "warning");
    return;
  }

  selectedQrPayload = JSON.stringify({
    type: "DOSEN_ATTENDANCE_QR",
    lecturerId: lecturer.id,
    name: lecturer.name,
    course: lecturer.course,
  });

  qrCodeBox.innerHTML = "";
  new QRCode(qrCodeBox, {
    text: selectedQrPayload,
    width: 220,
    height: 220,
    colorDark: "#0f172a",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });

  qrLecturerName.textContent = lecturer.name;
  qrLecturerMeta.textContent = `${lecturer.id} - ${lecturer.course}`;
  qrPlaceholder.classList.add("d-none");
  qrResult.classList.remove("d-none");
  downloadQrBtn.disabled = false;
}

function resetQrPreview() {
  selectedQrPayload = "";
  qrCodeBox.innerHTML = "";
  qrPlaceholder.classList.remove("d-none");
  qrResult.classList.add("d-none");
  downloadQrBtn.disabled = true;
}

function downloadQrCode() {
  const canvas = qrCodeBox.querySelector("canvas");
  const image = qrCodeBox.querySelector("img");
  const lecturer = lecturers.find((item) => item.id === qrLecturerSelect.value);
  const filename = `qr-${lecturer ? lecturer.id : "dosen"}.png`;

  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas ? canvas.toDataURL("image/png") : image.src;
  link.click();
}

async function startScanner() {
  if (isScanning) return;

  if (!window.Html5Qrcode) {
    setScanMessage("Library scanner belum termuat. Periksa koneksi internet untuk CDN html5-qrcode.", "danger");
    return;
  }

  try {
    clearReaderBox();
    html5QrCode = new Html5Qrcode("reader");
    const cameraId = cameraSelect.value;
    const cameraConfig = cameraId ? { deviceId: { exact: cameraId } } : { facingMode: "environment" };
    await startQrCamera(cameraConfig);
    isScanning = true;
    startScanBtn.disabled = true;
    stopScanBtn.disabled = false;
    setScanMessage("Scanner aktif. Arahkan kamera ke QR Code dosen.", "success");
  } catch (error) {
    try {
      await startQrCamera({ facingMode: "user" });
      isScanning = true;
      startScanBtn.disabled = true;
      stopScanBtn.disabled = false;
      setScanMessage("Scanner aktif memakai kamera depan. Arahkan kamera ke QR Code dosen.", "success");
    } catch (fallbackError) {
      renderScannerPlaceholder();
      setScanMessage(`Kamera tidak dapat dibuka. Pastikan izin kamera diberikan dan halaman dibuka lewat localhost/HTTPS. Detail: ${fallbackError}`, "danger");
    }
  }
}

function startQrCamera(cameraConfig) {
  return html5QrCode.start(
    cameraConfig,
    { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.333 },
    handleQrSuccess,
    () => {}
  );
}

async function stopScanner() {
  if (!html5QrCode || !isScanning) return;

  try {
    await html5QrCode.stop();
    html5QrCode.clear();
  } catch (error) {
    console.warn(error);
  } finally {
    isScanning = false;
    startScanBtn.disabled = false;
    stopScanBtn.disabled = true;
    renderScannerPlaceholder();
  }
}

async function loadCameras() {
  if (!window.Html5Qrcode) {
    setScanMessage("Library scanner belum termuat. Periksa koneksi internet untuk CDN html5-qrcode.", "danger");
    return;
  }

  try {
    const cameras = await Html5Qrcode.getCameras();
    const previousValue = cameraSelect.value;
    cameraSelect.innerHTML = `<option value="">Kamera otomatis</option>`;

    cameras.forEach((camera, index) => {
      const option = document.createElement("option");
      option.value = camera.id;
      option.textContent = camera.label || `Kamera ${index + 1}`;
      cameraSelect.appendChild(option);
    });

    if (previousValue && cameras.some((camera) => camera.id === previousValue)) {
      cameraSelect.value = previousValue;
    }

    if (!cameras.length) {
      setScanMessage("Kamera belum terdeteksi. Berikan izin kamera lalu tekan Refresh Kamera.", "warning");
      return;
    }

    setScanMessage(`${cameras.length} kamera terdeteksi. Pilih kamera lalu tekan Mulai.`, "success");
  } catch (error) {
    setScanMessage("Daftar kamera belum bisa dibaca. Tekan Mulai dan izinkan akses kamera pada browser.", "warning");
  }
}

function clearReaderBox() {
  const reader = document.getElementById("reader");
  reader.innerHTML = "";
}

function renderScannerPlaceholder() {
  const reader = document.getElementById("reader");
  reader.innerHTML = `
    <div class="scanner-placeholder">
      <i class="bi bi-camera-video"></i>
      <span>Kamera scanner belum aktif</span>
    </div>
  `;
}

function handleQrSuccess(decodedText) {
  const result = recordAttendanceFromPayload(decodedText);
  if (result.ok) {
    setScanMessage(`${result.message}`, "success");
    showToast(result.message, "success");
  } else {
    setScanMessage(result.message, "warning");
    showToast(result.message, "warning");
  }
}

function simulateScan() {
  const selectedId = qrLecturerSelect.value || lecturers[0]?.id;
  const lecturer = lecturers.find((item) => item.id === selectedId);

  if (!lecturer) {
    setScanMessage("Tidak ada data dosen untuk simulasi.", "warning");
    return;
  }

  const payload = JSON.stringify({
    type: "DOSEN_ATTENDANCE_QR",
    lecturerId: lecturer.id,
    name: lecturer.name,
    course: lecturer.course,
  });

  const result = recordAttendanceFromPayload(payload);
  setScanMessage(result.message, result.ok ? "success" : "warning");
  showToast(result.message, result.ok ? "success" : "warning");
}

function recordAttendanceFromPayload(payload) {
  let data;
  try {
    data = JSON.parse(payload);
  } catch (error) {
    return { ok: false, message: "QR Code tidak valid untuk sistem absensi ini." };
  }

  if (data.type !== "DOSEN_ATTENDANCE_QR" || !data.lecturerId) {
    return { ok: false, message: "Format QR Code tidak dikenali." };
  }

  const lecturer = lecturers.find((item) => item.id === data.lecturerId);
  if (!lecturer) {
    return { ok: false, message: "Data dosen tidak ditemukan." };
  }

  const today = getTodayDate();
  const alreadyPresent = attendanceRecords.some((record) => record.lecturerId === lecturer.id && record.date === today);
  if (alreadyPresent) {
    return { ok: false, message: `${lecturer.name} sudah tercatat hadir hari ini.` };
  }

  const now = new Date();
  attendanceRecords.unshift({
    lecturerId: lecturer.id,
    name: lecturer.name,
    course: lecturer.course,
    date: today,
    time: now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    status: "Hadir",
  });

  renderAll();
  return { ok: true, message: `Absensi ${lecturer.name} berhasil dicatat.` };
}

function setScanMessage(message, type = "") {
  scanMessage.className = `scan-message ${type}`;
  const icon = type === "success" ? "check-circle" : type === "danger" ? "x-circle" : type === "warning" ? "exclamation-triangle" : "info-circle";
  scanMessage.innerHTML = `<i class="bi bi-${icon}"></i><span>${escapeHtml(message)}</span>`;
}

function exportCsv() {
  if (!attendanceRecords.length) {
    showToast("Tidak ada data laporan untuk diekspor.", "warning");
    return;
  }

  const header = ["No", "Nama Dosen", "Tanggal", "Jam Masuk", "Status"];
  const rows = attendanceRecords.map((record, index) => [
    index + 1,
    record.name,
    record.date,
    record.time,
    record.status,
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `laporan-absensi-${getFileDate()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function clearAttendance() {
  if (!attendanceRecords.length) return;

  if (confirm("Bersihkan semua riwayat absensi?")) {
    attendanceRecords = [];
    renderAll();
    showToast("Riwayat absensi dibersihkan.", "success");
  }
}

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEYS.lecturers, JSON.stringify(lecturers));
  localStorage.setItem(STORAGE_KEYS.attendance, JSON.stringify(attendanceRecords));
}

function persistAccounts() {
  localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
}

function getTodayDate() {
  return new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getFileDate() {
  return new Date().toISOString().slice(0, 10);
}

function showToast(message, variant = "primary") {
  const container = document.getElementById("toastContainer");
  const toastEl = document.createElement("div");
  toastEl.className = `toast align-items-center text-bg-${variant} border-0`;
  toastEl.role = "alert";
  toastEl.ariaLive = "assertive";
  toastEl.ariaAtomic = "true";
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Tutup"></button>
    </div>
  `;
  container.appendChild(toastEl);
  const toast = new bootstrap.Toast(toastEl, { delay: 2600 });
  toast.show();
  toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
}

function setRegisterMessage(message, variant) {
  registerMessage.className = `alert alert-${variant}`;
  registerMessage.textContent = message;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
