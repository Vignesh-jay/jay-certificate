document.addEventListener("DOMContentLoaded", () => {
  const setupForm = document.getElementById("setupForm");
  const setupMessage = document.getElementById("setupMessage");
  const setupSubmit = document.getElementById("setupSubmit");

  function showMessage(message, type = "danger") {
    setupMessage.className = `alert alert-${type} setup-message visible`;
    setupMessage.textContent = message;
  }

  function setSubmitting(isSubmitting) {
    setupSubmit.disabled = isSubmitting;

    setupSubmit.innerHTML = isSubmitting
      ? '<span class="spinner-border spinner-border-sm me-2"></span>Initializing...'
      : '<i class="bi bi-rocket-takeoff me-2"></i>Initialize Installation';
  }

  // Check installation status
  async function checkSetupStatus() {
    try {
      const response = await fetch("/api/setup/status");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error("Unable to check installation status.");
      }

      if (!result.data.setupRequired) {
        setupForm.hidden = true;

        showMessage(
          "This installation has already been initialized. Initial registration is disabled.",
          "success",
        );

        return false;
      }

      return true;
    } catch (error) {
      setupForm.hidden = true;

      showMessage(
        "Unable to connect to the server. Please refresh the page or contact your administrator.",
      );

      return false;
    }
  }

  // Password visibility controls
  document.querySelectorAll(".password-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.passwordTarget);

      const isPassword = target.type === "password";

      target.type = isPassword ? "text" : "password";

      button.innerHTML = isPassword
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';

      button.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password",
      );
    });
  });

  // Submit initial registration
  setupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    setupMessage.className = "alert setup-message";
    setupMessage.textContent = "";

    if (!setupForm.reportValidity()) {
      return;
    }

    const formData = new FormData(setupForm);

    const adminPassword = formData.get("adminPassword");
    const confirmPassword = formData.get("confirmPassword");

    if (adminPassword !== confirmPassword) {
      showMessage("Passwords do not match.");
      return;
    }

    const payload = {
      organizationName: formData.get("organizationName"),
      adminFirstName: formData.get("adminFirstName"),
      adminLastName: formData.get("adminLastName"),
      adminEmail: formData.get("adminEmail"),
      adminPassword,
    };

    setSubmitting(true);

    try {
      const response = await fetch("/api/setup/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        const message =
          result.errors?.map((error) => error.message).join(" ") ||
          result.message ||
          "Unable to initialize installation.";

        throw new Error(message);
      }

      setupForm.reset();

      setupForm.hidden = true;

      showMessage(
        "Your organisation has been initialized successfully. You can now proceed to login.",
        "success",
      );
    } catch (error) {
      showMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  });

  checkSetupStatus();
});
