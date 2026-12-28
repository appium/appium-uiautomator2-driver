import {AsyncLocalStorage} from 'node:async_hooks';

const startupSignal = new AsyncLocalStorage<AbortSignal>();

/** Runs the startup steps of a session, so all of them can check whether the session was deleted. */
export async function runSessionStartup<T>(signal: AbortSignal, startup: () => Promise<T>): Promise<T> {
  return await startupSignal.run(signal, startup);
}

/** Always `false` outside of `runSessionStartup` */
export function isStartupAborted(): boolean {
  return startupSignal.getStore()?.aborted ?? false;
}

/** Does nothing outside of `runSessionStartup` */
export function throwIfStartupAborted(): void {
  startupSignal.getStore()?.throwIfAborted();
}
