const express = require("express");
const prisma = require("../config/prisma");

const router = express.Router();

// GET /api/health
router.get("/", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "JAY Certificates API is running.",
      services: {
        api: "operational",
        database: "connected",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Application health check failed.",
      services: {
        api: "operational",
        database: "unavailable",
      },
    });
  }
});

module.exports = router;
