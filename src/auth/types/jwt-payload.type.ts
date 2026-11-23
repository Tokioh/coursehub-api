import type { UserRole } from '../../users/enums/user-role.enum.js';

export type JwtPayload = {
  sub: number;
  email: string;
  role: UserRole;
};

export type AuthenticatedUser = {
  id: number;
  email: string;
  role: UserRole;
};
