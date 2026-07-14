import { RoleName } from '../../domain';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
  roles: RoleName[];
}

export interface TokenService {
  issueTokenPair(payload: AccessTokenPayload): Promise<TokenPair>;
  verifyAccessToken(token: string): Promise<AccessTokenPayload>;
  rotateRefreshToken(refreshToken: string): Promise<TokenPair>;
  revokeRefreshToken(refreshToken: string): Promise<void>;
}
