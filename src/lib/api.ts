import { auth } from './firebase';

// In-memory session token (never persisted in localStorage or sessionStorage)
let memorySessionToken: string | null = null;

export function setMemoryToken(token: string | null): void {
  memorySessionToken = token;
}

export function getMemoryToken(): string | null {
  return memorySessionToken;
}

export async function getActiveBearerToken(): Promise<string | null> {
  if (memorySessionToken) {
    return memorySessionToken;
  }
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user) {
    return user.getIdToken();
  }
  return null;
}

export class ApiError extends Error {
  status: number;
  existingRegistrationNumber?: string;
  constructor(message: string, status: number, existingRegistrationNumber?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.existingRegistrationNumber = existingRegistrationNumber;
  }
}

export async function apiFetch<T = unknown>(
  url: string,
  options: RequestInit = {},
  requireToken = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = await getActiveBearerToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (requireToken) {
    throw new Error('Authentication required');
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let existingRegistrationNumber: string | undefined;
    try {
      const errData = (await response.json()) as {
        error?: string;
        existingRegistrationNumber?: string;
      };
      if (errData?.error) message = errData.error;
      if (errData?.existingRegistrationNumber) {
        existingRegistrationNumber = errData.existingRegistrationNumber;
      }
    } catch {
      // ignore parse error
    }
    throw new ApiError(message, response.status, existingRegistrationNumber);
  }

  return response.json() as Promise<T>;
}

export async function downloadProtectedFile(url: string, fileName: string): Promise<void> {
  const token = await getActiveBearerToken();
  if (!token) throw new Error('Authentication required');
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error('Download failed');
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
