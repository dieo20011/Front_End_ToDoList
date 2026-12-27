export interface DecodedToken {
  unique_name: string;
  nameid: string;
  nbf: number;
  exp: number;
  iat: number;
}

export interface TokenDetails {
  username: string;
  userId: string;
  issuedAt: Date;
  expiresAt: Date;
  remainingTime: number;
}
