import { prisma } from "../../config/prisma.js";

export const addAttributeDefinitionService = async (value) => {
    const existing = await prisma.attributeDefinition.findFirst({
        where: { name: { equals: value.name }, deletedAt: null },
    });
    if (existing) {
        const err = new Error("Attribute name already exists");
        err.status = 409;
        throw err;
    }

    return prisma.attributeDefinition.create({
        data: {
            name:        value.name.trim(),
            placeholder: value.placeholder?.trim() || null,
            hint:        value.hint?.trim() || null,
            is_active:   true,
        },
    });
};

export const getAllAttributeDefinitionsService = async (query) => {
    const limit  = Number(query.limit) || 50;
    const page   = Number(query.page) || 1;
    const search = query.search || "";
    const activeOnly = query.active === "true" || query.active === "1";

    const where = { deletedAt: null };
    if (search) {
        where.name = { contains: search };
    }
    if (activeOnly) {
        where.is_active = true;
    }

    const [data, total] = await Promise.all([
        prisma.attributeDefinition.findMany({
            where,
            orderBy: { name: "asc" },
            skip:    limit * (page - 1),
            take:    limit,
        }),
        prisma.attributeDefinition.count({ where }),
    ]);

    return {
        data,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
        total,
    };
};

export const getAttributeDefinitionService = async (id) => {
    const attr = await prisma.attributeDefinition.findFirst({
        where: { id, deletedAt: null },
    });
    if (!attr) {
        const err = new Error("Attribute not found");
        err.status = 404;
        throw err;
    }
    return attr;
};

export const editAttributeDefinitionService = async (id, data) => {
    const attr = await prisma.attributeDefinition.findFirst({
        where: { id, deletedAt: null },
    });
    if (!attr) {
        const err = new Error("Attribute not found");
        err.status = 404;
        throw err;
    }

    const existingWithName = await prisma.attributeDefinition.findFirst({
        where: {
            name: { equals: data.name },
            deletedAt: null,
            NOT: { id },
        },
    });
    if (existingWithName) {
        const err = new Error("Attribute name already exists");
        err.status = 409;
        throw err;
    }

    return prisma.attributeDefinition.update({
        where: { id },
        data: {
            name:        data.name.trim(),
            placeholder: data.placeholder?.trim() || null,
            hint:        data.hint?.trim() || null,
        },
    });
};

export const toggleAttributeDefinitionService = async (id) => {
    const attr = await prisma.attributeDefinition.findFirst({
        where: { id, deletedAt: null },
    });
    if (!attr) {
        const err = new Error("Attribute not found");
        err.status = 404;
        throw err;
    }

    return prisma.attributeDefinition.update({
        where: { id },
        data: { is_active: !attr.is_active },
    });
};

export const deleteAttributeDefinitionService = async (id) => {
    const attr = await prisma.attributeDefinition.findFirst({
        where: { id, deletedAt: null },
    });
    if (!attr) {
        const err = new Error("Attribute not found");
        err.status = 404;
        throw err;
    }

    return prisma.attributeDefinition.update({
        where: { id },
        data: { deletedAt: new Date(), is_active: false },
    });
};
