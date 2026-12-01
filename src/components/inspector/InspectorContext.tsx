'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { projects } from '@/data/projects';
import { vehicles } from '@/data/vehicles';

/**
 * The Inspector is the single detail view for projects and cars.
 *
 * What is open lives in the URL as `?p=<project id>` or `?car=<vehicle id>`,
 * so a detail view can be linked to, opened in a new tab, and closed with
 * the browser's Back button. This file owns that state; Inspector.tsx draws
 * the dialog.
 */
export type InspectorTarget = { kind: 'project' | 'vehicle'; id: string };

type InspectorValue = {
  target: InspectorTarget | null;
  open: (target: InspectorTarget, trigger?: HTMLElement | null) => void;
  /** Swap what is shown without adding a history entry (previous / next). */
  replace: (target: InspectorTarget) => void;
  close: () => void;
  /** The element that opened the dialog, so focus can return to it. */
  triggerRef: React.MutableRefObject<HTMLElement | null>;
};

const InspectorContext = createContext<InspectorValue | null>(null);

const PARAM = { project: 'p', vehicle: 'car' } as const;

/** Relative URL that opens a target, e.g. `?p=canam-brake`. */
export function inspectorHref(target: InspectorTarget): string {
  return `?${PARAM[target.kind]}=${encodeURIComponent(target.id)}`;
}

function readLocation(): InspectorTarget | null {
  const params = new URLSearchParams(window.location.search);
  const project = params.get(PARAM.project);
  if (project && projects.some((p) => p.id === project)) return { kind: 'project', id: project };
  const vehicle = params.get(PARAM.vehicle);
  if (vehicle && vehicles.some((v) => v.id === vehicle)) return { kind: 'vehicle', id: vehicle };
  return null;
}

/** Current URL without the inspector parameters (keeps the hash). */
function closedUrl(): string {
  const url = new URL(window.location.href);
  url.searchParams.delete(PARAM.project);
  url.searchParams.delete(PARAM.vehicle);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function InspectorProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<InspectorTarget | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Open from a shared link, and follow Back / Forward.
  useEffect(() => {
    const sync = () => setTarget(readLocation());
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const open = useCallback((next: InspectorTarget, trigger?: HTMLElement | null) => {
    triggerRef.current = trigger ?? (document.activeElement as HTMLElement | null);
    const state = { inspector: true };
    // Opening from an already-open dialog should not stack history entries.
    if (window.history.state?.inspector) {
      window.history.replaceState(state, '', inspectorHref(next));
    } else {
      window.history.pushState(state, '', inspectorHref(next));
    }
    setTarget(next);
  }, []);

  const replace = useCallback((next: InspectorTarget) => {
    window.history.replaceState(window.history.state, '', inspectorHref(next));
    setTarget(next);
  }, []);

  const close = useCallback(() => {
    if (window.history.state?.inspector) {
      // We pushed the entry, so Back both closes and restores the URL.
      window.history.back();
    } else {
      // Arrived by a direct link: there is nothing of ours to go back to.
      window.history.replaceState(null, '', closedUrl());
      setTarget(null);
    }
  }, []);

  const value = useMemo(
    () => ({ target, open, replace, close, triggerRef }),
    [target, open, replace, close],
  );

  return <InspectorContext.Provider value={value}>{children}</InspectorContext.Provider>;
}

export function useInspector(): InspectorValue {
  const value = useContext(InspectorContext);
  if (!value) throw new Error('useInspector must be used inside <InspectorProvider>');
  return value;
}

/**
 * A real link that opens the Inspector. Plain clicks open the dialog in
 * place; modified clicks (new tab, new window) fall through to the browser.
 */
export function InspectorLink({
  target,
  children,
  className,
  ...rest
}: {
  target: InspectorTarget;
  children: ReactNode;
  className?: string;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target'>) {
  const { open } = useInspector();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    rest.onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    open(target, event.currentTarget);
  };

  return (
    <a {...rest} href={inspectorHref(target)} className={className} onClick={onClick}>
      {children}
    </a>
  );
}
