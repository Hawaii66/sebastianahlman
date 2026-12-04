export type ContextInterface<T extends string, U> = [T, U];

export type Context<T extends ContextInterface<string, unknown>[]> = {
  [E in T[number] as E[0]]: E[1];
};

export type IRequest = ContextInterface<
  "request",
  {
    id: string;
    method: string;
    path: string;
  }
>;

export type IAuth = ContextInterface<"auth", { id: string } | null>;

export function withAuth<T extends object>(
  ctx: T,
  auth: Exclude<IAuth[1], null>,
): Omit<T, "auth"> & { auth: Exclude<IAuth[1], null> } {
  return { ...ctx, auth };
}
