import { Schema, type SchemaDefinitionProperty } from 'mongoose';

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function restaurantIdField(): SchemaDefinitionProperty {
  return { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true };
}

export function objectIdRef(ref: string, required = true): SchemaDefinitionProperty {
  return { type: Schema.Types.ObjectId, ref, required, index: true };
}

export function paiseField(
  options: { required?: boolean; defaultValue?: number } = {},
): SchemaDefinitionProperty {
  return {
    type: Number,
    required: options.required ?? true,
    ...(options.defaultValue !== undefined ? { default: options.defaultValue } : {}),
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Amount must be an integer number of paise',
    },
  };
}

export function integerField(
  options: { required?: boolean; defaultValue?: number; min?: number } = {},
): SchemaDefinitionProperty {
  return {
    type: Number,
    required: options.required ?? true,
    ...(options.defaultValue !== undefined ? { default: options.defaultValue } : {}),
    ...(options.min !== undefined ? { min: options.min } : {}),
    validate: {
      validator: Number.isInteger,
      message: 'Value must be an integer',
    },
  };
}
