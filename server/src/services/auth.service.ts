import { compare } from 'bcryptjs';
import type { UserRole } from '../models/constants';
import type { AuthUser } from '../types/auth';
import { userRepository, type UserDTO } from '../repositories/user.repository';
import { HttpError } from '../utils/httpError';
import { signAuthToken } from '../utils/jwt';

export interface LoginResult {
  token: string;
  user: UserDTO;
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const user = await userRepository.findByEmailAnyRestaurant(email);

  if (!user || !user.active) {
    throw new HttpError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  const passwordMatches = await compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new HttpError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  const authUser: AuthUser = {
    id: user.id,
    role: user.role as UserRole,
    restaurantId: String(user.restaurantId),
  };

  const { passwordHash: _passwordHash, ...safeUser } = user;

  return {
    token: signAuthToken(authUser),
    user: safeUser,
  };
}

export async function getCurrentUser(id: string): Promise<UserDTO> {
  const user = await userRepository.findById(id);

  if (!user || !user.active) {
    throw new HttpError(401, 'Authentication required', 'UNAUTHENTICATED');
  }

  return user;
}
