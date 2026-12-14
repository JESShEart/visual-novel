import deploy from '../deploy.json' with {type: 'json'};
import {checkDeploy, movedPage, movedServiceWorker} from './moved.mjs';

describe('deploy.json', () => {
  it('names a folder, an id and moves that make sense', () => {
    expect(() => checkDeploy(deploy)).not.toThrow();
  });

  it('keeps the id the game was first installed with', () => {
    // changing it makes a new app for everyone who installed the game; see README.md
    expect(deploy.appId).toBe('visual-novel');
  });

  it('rejects a folder that is also one it moved from', () => {
    expect(() => checkDeploy({appId: 'a', folder: 'b', movedFrom: ['b']})).toThrow(/also in movedFrom/);
  });

  it('rejects a path or an id with slashes or dots', () => {
    expect(() => checkDeploy({appId: './', folder: 'b', movedFrom: []})).toThrow(/appId/);
    expect(() => checkDeploy({appId: 'a', folder: 'demos/b', movedFrom: []})).toThrow(/folder/);
    expect(() => checkDeploy({appId: 'a', folder: 'b', movedFrom: ['../c']})).toThrow(/movedFrom/);
  });
});

describe('a folder the game moved from', () => {
  it('sends a visitor on to the new folder, keeping the query and hash', () => {
    const page = movedPage('new-name');
    expect(page).toContain('url=../new-name/');
    expect(page).toContain('location.replace("../new-name/" + location.search + location.hash)');
  });

  it('has a service worker that clears only its own caches, unregisters and moves open windows on', async () => {
    const scope = 'https://example.com/demos/visual-novel/';
    const listeners: Record<string, (event: any) => void> = {};
    const cacheNames = [`workbox-precache-v2-${scope}`, 'workbox-precache-v2-https://example.com/demos/dawnward/'];
    const deleted: string[] = [];
    const navigated: string[] = [];
    const unregister = vi.fn(async () => true);
    const skipWaiting = vi.fn();
    const self = {
      registration: {scope, unregister},
      skipWaiting,
      addEventListener: (type: string, listener: (event: any) => void) => { listeners[type] = listener; },
      clients: {matchAll: async () => [{navigate: async (url: string) => { navigated.push(url); }}]},
    };
    const caches = {
      keys: async () => cacheNames,
      delete: async (name: string) => { deleted.push(name); return true; },
    };
    new Function('self', 'caches', movedServiceWorker('new-name'))(self, caches);

    listeners.install({});
    expect(skipWaiting).toHaveBeenCalled();
    let done: Promise<unknown> = Promise.resolve();
    listeners.activate({waitUntil: (promise: Promise<unknown>) => { done = promise; }});
    await done;

    expect(deleted).toEqual([`workbox-precache-v2-${scope}`]);
    expect(unregister).toHaveBeenCalled();
    expect(navigated).toEqual(['https://example.com/demos/new-name/']);
  });
});
