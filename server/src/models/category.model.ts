import { model, models, Schema, type Model, type Types } from 'mongoose';
import { integerField, restaurantIdField } from './common';

export interface CategoryDoc {
  restaurantId: Types.ObjectId;
  name: string;
  description?: string;
  sortOrder: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<CategoryDoc>(
  {
    restaurantId: restaurantIdField(),
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    sortOrder: integerField({ defaultValue: 0, min: 0 }),
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

categorySchema.index({ restaurantId: 1, sortOrder: 1 });

export const Category: Model<CategoryDoc> =
  (models.Category as Model<CategoryDoc> | undefined) ??
  model<CategoryDoc>('Category', categorySchema);
