import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

// The API client keeps the fetch it finds when it is first imported.
const api = vi.hoisted(() => {
  const answer = vi.fn<(request: Request) => Response>();
  globalThis.fetch = (async (request: Request) => answer(request)) as typeof fetch;
  return answer;
});

import App from './App';
import { apiKey } from './api/apiKey';
import { load } from './api/client';
import { queryClient } from './api/queryClient';

const flows = [{ flow: { src_ip: '10.0.0.5', src_port: 50000, dst_ip: '10.0.0.1', dst_port: 53, protocol: 'UDP' } }];
const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
const refuse = (status: number, reason: string) => new Response(reason, { status });
const sentKeys = () => api.mock.calls.map(([request]) => request.headers.get('Authorization'));

function open(path: string) {
  window.history.pushState(null, '', path);
  render(<App />);
}

function enterKey(key: string) {
  fireEvent.change(screen.getByLabelText('Key'), { target: { value: key } });
  fireEvent.click(screen.getByRole('button', { name: 'Use key' }));
}

beforeEach(() => {
  api.mockReset();
});
afterEach(() => {
  cleanup();
  apiKey.forget();
  apiKey.dismiss();
  queryClient.clear();
});

describe('API key', () => {
  it('is not asked for while the API works without one', async () => {
    api.mockImplementation(() => json(flows));
    open('/flows');
    await screen.findByText('10.0.0.5:50000');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sentKeys()).toEqual([null]);
  });

  it('is asked for after a 401 and then sent with each request', async () => {
    api.mockImplementation((request) =>
      request.headers.get('Authorization') === 'Bearer wm_good' ? json(flows) : refuse(401, 'an API key is required'),
    );
    open('/flows');
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('alert')).toHaveTextContent('the API needs a key. Enter it with "API key" above.');
    fireEvent.click(screen.getByRole('button', { name: 'API key' }));
    enterKey('  wm_good\n');
    await screen.findByText('10.0.0.5:50000');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Threats' }));
    await screen.findByText('10.0.0.5:50000');
    expect(sentKeys()).toEqual([null, 'Bearer wm_good', 'Bearer wm_good']);

    // It stays in this tab. URLs end up in logs and in the browser's history.
    expect(sessionStorage.getItem('wiremind.apiKey')).toBe('wm_good');
    expect(JSON.stringify({ ...localStorage })).not.toContain('wm_good');
    expect(window.location.href + api.mock.calls.map(([request]) => request.url).join()).not.toContain('wm_good');
  });

  it('is asked for again, with the reason, when the API refuses it', async () => {
    apiKey.set('wm_old');
    api.mockImplementation(() => refuse(401, 'API key refused: this key is expired\n'));
    open('/flows');
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('API key refused: this key is expired');
    expect(sentKeys()).toEqual(['Bearer wm_old']); // no retries

    // Coming back from the terminal makes the page load again. That must not undo the typing.
    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'wm_half' } });
    await queryClient.refetchQueries();
    expect(screen.getByLabelText('Key')).toHaveValue('wm_half');
  });

  it('shows no evidence loaded with an earlier key', async () => {
    apiKey.set('wm_reader');
    api.mockImplementation((request) =>
      request.headers.get('Authorization') === 'Bearer wm_reader'
        ? json(flows)
        : refuse(403, 'this key does not have the "read" permission'),
    );
    open('/flows');
    await screen.findByText('10.0.0.5:50000');
    fireEvent.click(screen.getByRole('button', { name: 'API key' }));
    enterKey('wm_masked');
    await screen.findByText(/does not have the "read" permission/);
    expect(screen.queryByText('10.0.0.5:50000')).toBeNull();
    expect(queryClient.getQueryCache().getAll().some((query) => query.state.data)).toBe(false);
  });

  it('can be removed', async () => {
    apiKey.set('wm_old');
    api.mockImplementation((request) => (request.headers.has('Authorization') ? refuse(401, 'unknown key') : json(flows)));
    open('/flows');
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Remove key' }));
    await screen.findByText('10.0.0.5:50000');
    expect(sessionStorage.getItem('wiremind.apiKey')).toBeNull();
  });

  it('is checked for characters that a header cannot carry', async () => {
    api.mockImplementation(() => refuse(401, 'an API key is required'));
    open('/flows');
    const dialog = await screen.findByRole('dialog');
    enterKey('wm_é two');
    expect(within(dialog).getByRole('alert')).toHaveTextContent('not a key');
    expect(sessionStorage.getItem('wiremind.apiKey')).toBeNull();
  });
});

describe('a failed request', () => {
  // "No results." would look like a clean capture.
  it.each(['/flows', '/threats', '/dns', '/tls', '/http', '/icmp'])('is shown on %s', async (path) => {
    api.mockImplementation(() => refuse(403, 'this key does not have the "read" permission'));
    open(path);
    expect(await screen.findByRole('alert')).toHaveTextContent('this key does not have the "read" permission');
    expect(screen.queryByText('No results.')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull(); // another key may help, but this one works
    expect(api).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no text', ''],
    ['a web page', '<html><h1>400 Bad Request</h1></html>'],
  ])('names the status when the answer is %s', async (_, body) => {
    api.mockImplementation(() => refuse(400, body));
    open('/flows');
    expect(await screen.findByRole('alert')).toHaveTextContent('the API refused or failed (status 400).');
  });

  it('names the API when the proxy in front of it answers instead', async () => {
    const response = refuse(502, '<html><h1>502 Bad Gateway</h1></html>');
    await expect(load(Promise.resolve({ error: '<html>', response }))).rejects.toThrow('the API did not answer (status 502).');
  });

  it('is retried when the fault is on the server', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api.mockImplementationOnce(() => refuse(503, 'the API key could not be checked')).mockImplementation(() => json(flows));
    open('/flows');
    await vi.advanceTimersByTimeAsync(1500);
    vi.useRealTimers();
    await waitFor(() => expect(screen.getByText('10.0.0.5:50000')).toBeInTheDocument());
    expect(api).toHaveBeenCalledTimes(2);
  });
});

describe('event pages', () => {
  // Records as the API sends them: lists can be null, and fields of the other direction are empty.
  const at = '2024-11-26T04:50:00Z';
  const cells = (text: string) =>
    within(screen.getByText(text).closest('tr')!).getAllByRole('cell').slice(1).map((cell) => cell.textContent);

  it('show what a DNS lookup asked and what came back', async () => {
    const event = (questions: unknown, answers: unknown, rcode = 'NOERROR', is_response = true) =>
      ({ event: { timestamp: at, is_response, rcode, questions, answers } });
    api.mockImplementation(() => json([
      event([{ name: 'asked.example', type: 'A' }], null, 'NOERROR', false),
      event([{ name: 'found.example', type: 'AAAA' }], [
        { name: 'found.example', type: 'CNAME', ttl: 60, data: 'cdn.example' },
        { name: 'cdn.example', type: 'AAAA', ttl: 60, data: '2001:db8::1' },
      ]),
      event([{ name: 'missing.example', type: 'A' }], null, 'NXDOMAIN'),
      event([{ name: 'empty.example', type: 'MX' }], null),
      event(null, null, 'FORMERR'),
    ]));
    open('/dns');
    await screen.findByText('found.example');
    expect(cells('asked.example')).toEqual(['asked.example', 'A', 'Query', '-']);
    expect(cells('found.example')).toEqual(['found.example', 'AAAA', 'NOERROR', 'cdn.example, 2001:db8::1']);
    expect(cells('missing.example')).toEqual(['missing.example', 'A', 'NXDOMAIN', '-']);
    expect(cells('empty.example')).toEqual(['empty.example', 'MX', 'NOERROR', '-']);
    expect(cells('FORMERR')).toEqual(['-', '-', 'FORMERR', '-']);
  });

  it('show the ciphers a TLS client offered', async () => {
    api.mockImplementation(() => json([
      { event: { timestamp: at, sni: 'site.example', version: 'TLS 1.3', cipher_suites: ['TLS_AES_128_GCM_SHA256', 'TLS_RSA_WITH_RC4_128_SHA'] } },
      { event: { timestamp: at, sni: 'cut.example', version: 'TLS 1.2', cipher_suites: null } },
    ]));
    open('/tls');
    await screen.findByText('site.example');
    // The capture holds the client's list, not the server's choice.
    expect(screen.getByRole('columnheader', { name: 'Offered Ciphers' })).toBeInTheDocument();
    expect(cells('site.example')).toEqual(['site.example', 'TLS 1.3', 'TLS_AES_128_GCM_SHA256, TLS_RSA_WITH_RC4_128_SHA']);
    expect(cells('cut.example')).toEqual(['cut.example', 'TLS 1.2', '-']);
  });

  it('show HTTP requests and responses', async () => {
    api.mockImplementation(() => json([
      { event: { timestamp: at, direction: 'request', method: 'GET', url: '/a?b=1', host: 'site.example', user_agent: 'curl/8', status_code: 0, content_type: '' } },
      { event: { timestamp: at, direction: 'response', method: '', url: '', host: '', user_agent: '', status_code: 404, content_type: 'text/html' } },
    ]));
    open('/http');
    await screen.findByText('/a?b=1');
    expect(cells('/a?b=1')).toEqual(['Request', 'GET', 'site.example', '/a?b=1', '-', 'curl/8']);
    expect(cells('404')).toEqual(['Response', '-', '-', '-', '404', '-']);
  });
});
