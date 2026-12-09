const prisma = require("../config/prisma");
const bcrypt = require("bcryptjs");

// System-wide setup configuration key
const SETUP_CONFIG_KEY = "installation_setup";

// Default application roles
const DEFAULT_ROLES = [
  {
    name: "Administrator",
    description: "Full access to all application features.",
  },
  {
    name: "Manager",
    description: "Manages events, participants and certificate generation.",
  },
  {
    name: "User",
    description: "Standard application access.",
  },
];

// Initial permission catalogue
const DEFAULT_PERMISSIONS = [
  {
    key: "dashboard.view",
    description: "View the dashboard.",
  },
  {
    key: "certificates.view",
    description: "View certificates.",
  },
  {
    key: "certificates.create",
    description: "Generate certificates.",
  },
  {
    key: "certificates.revoke",
    description: "Revoke certificates.",
  },
  {
    key: "templates.view",
    description: "View certificate templates.",
  },
  {
    key: "templates.create",
    description: "Create certificate templates.",
  },
  {
    key: "templates.edit",
    description: "Edit certificate templates.",
  },
  {
    key: "templates.delete",
    description: "Delete certificate templates.",
  },
  {
    key: "events.view",
    description: "View events.",
  },
  {
    key: "events.create",
    description: "Create events.",
  },
  {
    key: "events.edit",
    description: "Edit events.",
  },
  {
    key: "events.delete",
    description: "Delete events.",
  },
  {
    key: "participants.view",
    description: "View participants.",
  },
  {
    key: "participants.create",
    description: "Create and import participants.",
  },
  {
    key: "participants.edit",
    description: "Edit participant information.",
  },
  {
    key: "participants.delete",
    description: "Delete participants.",
  },
  {
    key: "users.view",
    description: "View application users.",
  },
  {
    key: "users.create",
    description: "Create application users.",
  },
  {
    key: "users.edit",
    description: "Edit application users.",
  },
  {
    key: "users.delete",
    description: "Delete application users.",
  },
  {
    key: "settings.manage",
    description: "Manage organisation settings.",
  },
  {
    key: "activity.view",
    description: "View activity logs.",
  },
];

// Convert organisation name into a URL-safe slug
function createSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Check whether initial setup has been completed
async function isSetupComplete() {
  const config = await prisma.systemConfig.findUnique({
    where: {
      key: SETUP_CONFIG_KEY,
    },
  });

  return config?.value === "COMPLETED";
}

// Create the initial organisation and Super Administrator
async function initializeInstallation({
  organizationName,
  adminFirstName,
  adminLastName,
  adminEmail,
  adminPassword,
}) {
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const organizationSlug = createSlug(organizationName);

  if (!organizationSlug) {
    throw new Error("INVALID_ORGANIZATION_NAME");
  }

  return prisma.$transaction(async (tx) => {
    // Unique configuration key prevents setup from running twice.
    // The transaction rolls back this record if initialization fails.
    await tx.systemConfig.create({
      data: {
        key: SETUP_CONFIG_KEY,
        value: "IN_PROGRESS",
      },
    });

    // Create the organisation
    const organization = await tx.organization.create({
      data: {
        name: organizationName.trim(),
        slug: organizationSlug,
      },
    });

    // Create default roles
    const roles = {};

    for (const roleData of DEFAULT_ROLES) {
      const role = await tx.role.create({
        data: roleData,
      });

      roles[role.name] = role;
    }

    // Create the permission catalogue
    const permissions = [];

    for (const permissionData of DEFAULT_PERMISSIONS) {
      const permission = await tx.permission.create({
        data: permissionData,
      });

      permissions.push(permission);
    }

    // Give the Administrator role every permission.
    for (const permission of permissions) {
      await tx.rolePermission.create({
        data: {
          roleId: roles.Administrator.id,
          permissionId: permission.id,
        },
      });
    }

    // Create the initial Super Administrator account
    const administrator = await tx.user.create({
      data: {
        email: adminEmail.trim().toLowerCase(),
        passwordHash,
        firstName: adminFirstName.trim(),
        lastName: adminLastName?.trim() || null,
        roleId: roles.Administrator.id,
        organizationId: organization.id,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        roleId: true,
        organizationId: true,
      },
    });

    // Mark installation setup as completed
    await tx.systemConfig.update({
      where: {
        key: SETUP_CONFIG_KEY,
      },
      data: {
        value: "COMPLETED",
      },
    });

    return {
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
      administrator,
    };
  });
}

module.exports = {
  isSetupComplete,
  initializeInstallation,
};
