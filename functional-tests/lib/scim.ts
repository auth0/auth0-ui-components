import { env } from '../env';

export function scimBaseUrl(connectionId: string): string {
  return `https://${env.FT_AUTH0_DOMAIN}/scim/v2/connections/${connectionId}`;
}

// Returns the status only, so a SCIM bearer token can never end up in a log or assertion message.
export async function scimStatus(
  connectionId: string,
  token: string,
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
): Promise<number> {
  const response = await fetch(`${scimBaseUrl(connectionId)}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/scim+json',
      ...(body === undefined ? {} : { 'content-type': 'application/scim+json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  await response.body?.cancel();
  return response.status;
}
