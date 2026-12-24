import { AlertCircle } from 'lucide-react';
import { useApiKey } from '@/api/apiKey';
import { ApiError } from '@/api/client';

export function LoadError({ what, error }: { what: string; error: Error }) {
  const { key } = useApiKey();
  let reason = `the API did not answer (${error.message}).`;
  if (error instanceof ApiError) {
    // The API's own text for a missing key explains the header, which is for programs.
    reason = error.status === 401 && !key ? 'the API needs a key. Enter it with "API key" above.' : error.message;
  }

  return (
    <div
      role="alert"
      className="flex items-center gap-2 p-4 text-red-500 bg-red-500/10 rounded-md border border-red-500/20"
    >
      <AlertCircle className="h-5 w-5 shrink-0" />
      <p>
        Could not load {what}: {reason}
      </p>
    </div>
  );
}
