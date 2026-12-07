import Joi from "joi";
import { validator } from "../validator.js";

const attributeDefinitionSchema = Joi.object({
    name:        Joi.string().min(2).max(80).required(),
    placeholder: Joi.string().max(120).allow("", null).optional(),
    hint:        Joi.string().max(200).allow("", null).optional(),
});

export const attributeDefinitionValidator = validator(attributeDefinitionSchema);
