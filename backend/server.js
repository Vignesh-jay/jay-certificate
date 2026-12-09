require("dotenv").config();

const path = require("path");

const dashboardRoutes = require("./routes/dashboard.routes");

const setupRoutes = require("./routes/setup.routes");

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const prisma = require("./config/prisma");
const healthRoutes = require("./routes/health.routes");

const app = express();

const PORT = process.env.PORT || 3000;

// Security and middleware
app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5500",
  }),
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(morgan("dev"));

// Serve frontend static files
app.use(express.static(path.join(__dirname, "../frontend")));

// API routes
app.use("/api/health", healthRoutes);

app.use("/api/setup", setupRoutes);

app.use("/api/dashboard", dashboardRoutes);

// API 404 handler
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Application error:", err);

  res.status(err.status || 500).json({
    success: false,
    message: "Internal server error.",
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log("======================================");
  console.log("       JAY CERTIFICATES API");
  console.log("======================================");
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log("======================================");
});

// Graceful shutdown
async function shutdown() {
  console.log("\nShutting down server...");

  server.close(async () => {
    await prisma.$disconnect();
    console.log("Database disconnected.");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
