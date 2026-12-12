import { model, models, Schema, type Model, type Types } from 'mongoose';
import { restaurantIdField } from './common';
import { USER_ROLES, type UserRole } from './constants';

export interface UserDoc {
  restaurantId: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    restaurantId: restaurantIdField(),
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'WAITER', required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userSchema.index({ restaurantId: 1, email: 1 }, { unique: true });

export const User: Model<UserDoc> =
  (models.User as Model<UserDoc> | undefined) ?? model<UserDoc>('User', userSchema);
