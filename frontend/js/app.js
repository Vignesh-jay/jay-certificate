document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();
  loadDashboard();
});

// ------------------------------------
// Theme management
// ------------------------------------

function initializeTheme() {
  const toggle = document.getElementById("themeToggle");

  if (!toggle) return;

  applyTheme(document.documentElement.getAttribute("data-theme") || "light");

  toggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");

    const nextTheme = currentTheme === "dark" ? "light" : "dark";

    localStorage.setItem("jay-certificates-theme", nextTheme);
    applyTheme(nextTheme);
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);

  const icon = document.getElementById("themeIcon");
  const toggle = document.getElementById("themeToggle");

  if (icon) {
    icon.className = theme === "dark" ? "bi bi-sun" : "bi bi-moon-stars";
  }

  if (toggle) {
    toggle.title =
      theme === "dark" ? "Switch to light theme" : "Switch to dark theme";

    toggle.setAttribute("aria-label", toggle.title);
  }
}

// ------------------------------------
// Dashboard data
// ------------------------------------

async function loadDashboard() {
  try {
    const response = await fetch("/api/dashboard/summary");

    if (!response.ok) {
      throw new Error(`Dashboard API returned ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.message || "Dashboard loading failed");
    }

    updateStatistics(result.data.statistics);
    renderRecentCertificates(result.data.recentCertificates);

    console.log("Dashboard data loaded successfully.");
  } catch (error) {
    console.error("Dashboard loading error:", error);
  }
}

// ------------------------------------
// Statistics
// ------------------------------------

function updateStatistics(statistics) {
  document.getElementById("totalCertificates").textContent =
    statistics.totalCertificates;

  document.getElementById("totalEvents").textContent = statistics.totalEvents;

  document.getElementById("totalParticipants").textContent =
    statistics.totalParticipants;

  document.getElementById("totalTemplates").textContent =
    statistics.totalTemplates;
}

// ------------------------------------
// Recent certificates
// ------------------------------------

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character],
  );
}

function renderRecentCertificates(certificates) {
  const container = document.getElementById("recentCertificatesContainer");

  if (!container) return;

  if (!certificates || certificates.length === 0) {
    container.innerHTML = `
            <i class="bi bi-file-earmark-medical"></i>
            <h6>No certificates yet</h6>
            <p>Your generated certificates will appear here.</p>
            <button class="btn btn-outline-primary btn-sm" type="button">
                Create your first certificate
            </button>
        `;
    return;
  }

  container.className = "recent-certificates-list";

  container.innerHTML = certificates
    .map((certificate) => {
      const participant = [
        certificate.participant.firstName,
        certificate.participant.lastName,
      ]
        .filter(Boolean)
        .join(" ");

      const date = new Date(certificate.issuedAt);

      const formattedDate = date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      const status = certificate.status || "UNKNOWN";

      return `
            <div class="certificate-row">
                <div class="certificate-row-icon">
                    <i class="bi bi-award"></i>
                </div>

                <div class="certificate-row-details">
                    <strong>${escapeHTML(participant)}</strong>
                    <small>${escapeHTML(certificate.event.name)}</small>
                </div>

                <div class="certificate-row-id">
                    ${escapeHTML(certificate.certificateId)}
                </div>

                <span class="certificate-status ${escapeHTML(status.toLowerCase())}">
                    ${escapeHTML(status)}
                </span>

                <small class="certificate-date">${escapeHTML(formattedDate)}</small>
            </div>
        `;
    })
    .join("");
}
