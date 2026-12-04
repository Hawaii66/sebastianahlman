import { z } from "zod";

export const authorizeQuerySchema = z.object({
  response_type: z.literal("code"),
  client_id: z.string().min(1),
  redirect_uri: z.string().url(),
  state: z.string().min(1),
  code_challenge: z.string().min(43).max(128),
  code_challenge_method: z.literal("S256"),
});

export type AuthorizeQuery = z.infer<typeof authorizeQuerySchema>;

export const tokenRequestSchema = z.object({
  grant_type: z.literal("authorization_code"),
  code: z.string().min(1),
  redirect_uri: z.string().url(),
  client_id: z.string().min(1),
  code_verifier: z.string().min(43).max(128),
});

export type TokenRequest = z.infer<typeof tokenRequestSchema>;

export const tokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.literal("Bearer"),
  expires_in: z.number().int().positive(),
});

export type TokenResponse = z.infer<typeof tokenResponseSchema>;

export const jwtClaimsSchema = z.object({
  iss: z.string().url(),
  sub: z.string().min(1),
  aud: z.string().min(1),
  exp: z.number().int(),
  iat: z.number().int(),
});

export type JwtClaims = z.infer<typeof jwtClaimsSchema>;

export const createClientSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(128),
  redirectUris: z.array(z.string().url()).min(1),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;

export const updateClientSchema = z.object({
  name: z.string().min(1).max(128).optional(),
  redirectUris: z.array(z.string().url()).min(1).optional(),
});

export type UpdateClientInput = z.infer<typeof updateClientSchema>;

export const clientSchema = z.object({
  id: z.string(),
  name: z.string(),
  redirectUris: z.array(z.string()),
  createdAt: z.string().datetime(),
});

export type Client = z.infer<typeof clientSchema>;

export const jwkSchema = z.object({
  kid: z.string(),
  kty: z.string(),
  crv: z.string().optional(),
  x: z.string().optional(),
  y: z.string().optional(),
  alg: z.string().optional(),
  use: z.string().optional(),
});

export const jwksSchema = z.object({
  keys: z.array(jwkSchema),
});

export type Jwks = z.infer<typeof jwksSchema>;

export const ADMIN_CLIENT_ID = "admin" as const;
