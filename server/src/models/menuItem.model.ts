import { model, models, Schema, type Model, type Types } from 'mongoose';
import { integerField, objectIdRef, paiseField, restaurantIdField } from './common';

export interface MenuItemDoc {
  restaurantId: Types.ObjectId;
  categoryId: Types.ObjectId;
  name: string;
  description?: string;
  pricePaise: number;
  isVeg: boolean;
  available: boolean;
  prepTimeMin: number;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const menuItemSchema = new Schema<MenuItemDoc>(
  {
    restaurantId: restaurantIdField(),
    categoryId: objectIdRef('Category'),
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    pricePaise: paiseField(),
    isVeg: { type: Boolean, default: true },
    available: { type: Boolean, default: true },
    prepTimeMin: integerField({ defaultValue: 15, min: 0 }),
    imageUrl: { type: String, trim: true },
  },
  { timestamps: true },
);

menuItemSchema.index({ restaurantId: 1, categoryId: 1 });
menuItemSchema.index({ restaurantId: 1, available: 1 });

export const MenuItem: Model<MenuItemDoc> =
  (models.MenuItem as Model<MenuItemDoc> | undefined) ??
  model<MenuItemDoc>('MenuItem', menuItemSchema);
