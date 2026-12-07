import {
    addAttributeDefinitionService,
    deleteAttributeDefinitionService,
    editAttributeDefinitionService,
    getAllAttributeDefinitionsService,
    getAttributeDefinitionService,
    toggleAttributeDefinitionService,
} from "../../services/admin/attribute-management.service.js";
import { attributeDefinitionValidator } from "../../validators/admin/attributeValidator.js";

export const addAttributeDefinition = async (req, res, next) => {
    try {
        const { error, value } = attributeDefinitionValidator(req.body);
        if (error) {
            res.status(400);
            throw error;
        }
        const attr = await addAttributeDefinitionService(value);
        res.status(201).json({
            message: "Attribute created successfully",
            data:    attr,
            status:  "success",
        });
    } catch (error) {
        next(error);
    }
};

export const getAllAttributeDefinitions = async (req, res, next) => {
    try {
        const result = await getAllAttributeDefinitionsService(req.query);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

export const getAttributeDefinition = async (req, res, next) => {
    try {
        const attr = await getAttributeDefinitionService(req.params.id);
        res.status(200).json({
            message: "Attribute found successfully",
            data:    attr,
            status:  "success",
        });
    } catch (error) {
        next(error);
    }
};

export const editAttributeDefinition = async (req, res, next) => {
    try {
        const { error, value } = attributeDefinitionValidator(req.body);
        if (error) {
            res.status(400);
            throw error;
        }
        const attr = await editAttributeDefinitionService(req.params.id, value);
        res.status(200).json({
            message: "Attribute updated successfully",
            data:    attr,
            status:  "success",
        });
    } catch (error) {
        next(error);
    }
};

export const toggleAttributeDefinition = async (req, res, next) => {
    try {
        const attr = await toggleAttributeDefinitionService(req.params.id);
        res.status(200).json({
            message: "Attribute toggled successfully",
            data:    attr,
            status:  "success",
        });
    } catch (error) {
        next(error);
    }
};

export const deleteAttributeDefinition = async (req, res, next) => {
    try {
        const attr = await deleteAttributeDefinitionService(req.params.id);
        res.status(200).json({
            message: "Attribute deleted successfully",
            data:    attr,
            status:  "success",
        });
    } catch (error) {
        next(error);
    }
};
