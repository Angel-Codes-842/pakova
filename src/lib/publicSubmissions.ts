export type PublicSubmissionKind = 'carwash' | 'barberia' | 'tienda';

export async function submitPublicForm<T = unknown>(
  kind: PublicSubmissionKind,
  data: unknown,
  turnstileToken: string
): Promise<T | undefined> {
  const response = await fetch('/api/public-submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, data, turnstileToken }),
  });
  const result = (await response.json()) as { data?: T; error?: string };

  if (!response.ok) {
    throw new Error(result.error || 'No se pudo completar el envío.');
  }
  return result.data;
}
