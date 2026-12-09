const express = require("express");
const prisma = require("../config/prisma");

const router = express.Router();

// GET /api/dashboard/summary
router.get("/summary", async (req, res) => {
  try {
    const [
      totalCertificates,
      totalEvents,
      totalParticipants,
      totalTemplates,
      recentCertificates,
    ] = await prisma.$transaction([
      prisma.certificate.count(),
      prisma.event.count(),
      prisma.participant.count(),
      prisma.certificateTemplate.count(),
      prisma.certificate.findMany({
        take: 8,
        orderBy: {
          issuedAt: "desc",
        },
        select: {
          id: true,
          certificateId: true,
          status: true,
          issuedAt: true,
          participant: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          event: {
            select: {
              name: true,
            },
          },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        statistics: {
          totalCertificates,
          totalEvents,
          totalParticipants,
          totalTemplates,
        },
        recentCertificates,
      },
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load dashboard information.",
    });
  }
});

module.exports = router;
