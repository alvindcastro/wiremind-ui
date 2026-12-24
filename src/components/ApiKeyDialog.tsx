import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiKey, useApiKey } from '@/api/apiKey';

const button = 'px-3 py-2 rounded-md text-sm font-medium';

export function ApiKeyDialog() {
  const { key, asking, reason } = useApiKey();
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (asking && !dialog.current?.open) dialog.current?.showModal();
    if (!asking && dialog.current?.open) dialog.current.close();
  }, [asking]);

  const use = (event: FormEvent) => {
    event.preventDefault();
    const entered = typed.trim();
    if (!/^[\x21-\x7e]+$/.test(entered)) {
      setProblem('That is not a key. It starts with wm_ and has no spaces.');
      return;
    }
    apiKey.set(entered);
    void queryClient.resetQueries();
  };

  const remove = () => {
    apiKey.forget();
    void queryClient.resetQueries();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="api-key-title"
      onClose={() => {
        setTyped('');
        setProblem('');
        apiKey.dismiss();
      }}
      className="m-auto w-full max-w-md rounded-lg border border-zinc-800 bg-zinc-950 p-6 text-zinc-50 backdrop:bg-black/70"
    >
      <form onSubmit={use} className="space-y-4">
        <h2 id="api-key-title" className="text-lg font-semibold">API key</h2>
        <p className="text-sm text-zinc-400">
          Create one with <code>forensics keys create</code>. It stays in this tab until you close it.
        </p>
        {(problem || reason) && (
          <p role="alert" className="text-sm text-red-400">{problem || reason}</p>
        )}
        {/* No name, so the key cannot end up in the address if the form is sent the normal way. */}
        <label className="block text-sm">
          Key
          <input
            type="password"
            autoComplete="off"
            autoFocus
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono"
          />
        </label>
        <div className="flex justify-end gap-2">
          {key && (
            <button type="button" onClick={remove} className={`${button} mr-auto text-red-400 hover:bg-zinc-900`}>
              Remove key
            </button>
          )}
          <button type="button" onClick={apiKey.dismiss} className={`${button} text-zinc-400 hover:bg-zinc-900`}>
            Cancel
          </button>
          <button type="submit" className={`${button} bg-zinc-50 text-zinc-950 hover:bg-zinc-200`}>
            Use key
          </button>
        </div>
      </form>
    </dialog>
  );
}
