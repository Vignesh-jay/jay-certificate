const express = require("express");
const { z } = require("zod");

const {
  isSetupComplete,
  initializeInstallation,
} = require("../services/setup.service");

const router = express.Router();

// Registration input validation
const setupSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  adminFirstName: z.string().trim().min(1).max(80),
  adminLastName: z.string().trim().max(80).optional(),
  adminEmail: z.string().trim().email().max(254),
  adminPassword: z.string().min(12).max(128),
});

// Validate that browser initialization requests are same-origin.
function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");

  const expectedOrigin =
    process.env.APP_ORIGIN || `${req.protocol}://${req.get("host")}`;

  if (!origin || origin !== expectedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Cross-origin setup requests are not allowed.",
    });
  }

  const fetchSite = req.get("sec-fetch-site");

  if (fetchSite && fetchSite !== "same-origin") {
    return res.status(403).json({
      success: false,
      message: "Cross-origin setup requests are not allowed.",
    });
  }

  next();
}

// GET /api/setup/status
router.get("/status", async (req, res) => {
  try {
    const setupComplete = await isSetupComplete();

    return res.json({
      success: true,
      data: {
        setupRequired: !setupComplete,
        setupComplete,
      },
    });
  } catch (error) {
    console.error("Setup status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check installation status.",
    });
  }
});

// POST /api/setup/initialize
router.post("/initialize", requireSameOrigin, async (req, res) => {
  try {
    // IMPORTANT: Check installation state BEFORE validating the body.
    const setupComplete = await isSetupComplete();

    if (setupComplete) {
      return res.status(409).json({
        success: false,
        message: "Initial setup has already been completed.",
      });
    }

    // Validate registration details only when setup is still required.
    const validation = setupSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Please check the registration details.",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // Initialize installation.
    const result = await initializeInstallation(validation.data);

    // Return only non-sensitive information.
    return res.status(201).json({
      success: true,
      message: "Installation initialized successfully.",
      data: {
        organizationName: result.organization.name,
        administratorEmail: result.administrator.email,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message:
          "Installation has already been initialized or a unique value conflicts.",
      });
    }

    if (error.message === "INVALID_ORGANIZATION_NAME") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid organisation name.",
      });
    }

    console.error("Installation initialization error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to initialize the installation.",
    });
  }
});

module.exports = router;
