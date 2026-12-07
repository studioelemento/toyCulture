import express from "express";
import {
    addAttributeDefinition,
    deleteAttributeDefinition,
    editAttributeDefinition,
    getAllAttributeDefinitions,
    getAttributeDefinition,
    toggleAttributeDefinition,
} from "../../controllers/admin/attribute-management.controller.js";

const router = express.Router();

router.post("", addAttributeDefinition);
router.get("", getAllAttributeDefinitions);
router.get("/:id", getAttributeDefinition);
router.put("/:id", editAttributeDefinition);
router.patch("/toggle/:id", toggleAttributeDefinition);
router.delete("/:id", deleteAttributeDefinition);

export default router;
