import { useSyncExternalStore } from 'react';

/*
 * Minimal hash router. Hash URLs (#/reports) work on any static host and from
 * the service worker without server rewrites, which suits an offline app.
 */

export type RoutePath = '/' | '/add' | '/transactions' | '/budgets' | '/reports' | '/settings' | '/privacy';

const ROUTES: readonly RoutePath[] = ['/', '/add', '/transactions', '/budgets', '/reports', '/settings', '/privacy'];

export interface Route {
  path: RoutePath;
  params: URLSearchParams;
}

function readHash(): string {
  return window.location.hash.replace(/^#/, '') || '/';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function parseRoute(hash: string): Route {
  const [rawPath = '/', query = ''] = hash.split('?');
  const path = (ROUTES as readonly string[]).includes(rawPath) ? (rawPath as RoutePath) : '/';
  return { path, params: new URLSearchParams(query) };
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, readHash, () => '/');
  return parseRoute(hash);
}

export function navigate(path: RoutePath, params?: Record<string, string>): void {
  const query = params ? `?${new URLSearchParams(params).toString()}` : '';
  const next = `#${path}${query}`;
  if (window.location.hash !== next) window.location.hash = next;
}

export function href(path: RoutePath): string {
  return `#${path}`;
}
