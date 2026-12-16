import { HttpErrorResponse } from '@angular/common/http';

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as { error?: unknown } | null;
    if (body && typeof body === 'object' && typeof body.error === 'string') {
      return body.error;
    }
    return error.status === 0
      ? 'Le backend ne répond pas. Vérifiez que le serveur API est démarré.'
      : error.message;
  }
  return fallback;
}
