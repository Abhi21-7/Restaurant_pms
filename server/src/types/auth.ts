import type { UserRole } from '../models/constants';

export interface AuthUser {
  id: string;
  role: UserRole;
  restaurantId: string;
}
