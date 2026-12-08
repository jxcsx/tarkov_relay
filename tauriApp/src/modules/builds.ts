// Saved weapon builds, stored as builds.json in the app data folder
// (separate from localStorage, so "Hard Reset" in the settings does not wipe them).

import { readTextFile, writeTextFile, exists, mkdir } from '@tauri-apps/plugin-fs';
import { appDataDir, join } from '@tauri-apps/api/path';
import type { BuildNode } from './weaponData';

export interface SavedBuild {
    id: string;
    name: string;
    weaponId: string;
    root: BuildNode;
    gameMode: 'regular' | 'pve';
    createdAt: number;
    updatedAt: number;
}

const FILE_NAME = 'builds.json';

async function buildsPath() {
    const dir = await appDataDir();
    if (!(await exists(dir))) await mkdir(dir, { recursive: true });
    return join(dir, FILE_NAME);
}

export async function loadBuilds(): Promise<SavedBuild[]> {
    try {
        const path = await buildsPath();
        if (!(await exists(path))) return [];
        const parsed = JSON.parse(await readTextFile(path));
        return Array.isArray(parsed?.builds) ? parsed.builds : [];
    } catch (err) {
        console.error('[Builds] Failed to load:', err);
        return [];
    }
}

export async function saveBuilds(builds: SavedBuild[]): Promise<void> {
    const path = await buildsPath();
    await writeTextFile(path, JSON.stringify({ version: 1, builds }, null, 2));
}

export const newBuildId = () =>
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

//#region share codes (copy/paste a build to friends)
const CODE_PREFIX = 'TRB1:';

const compact = (n: BuildNode): any =>
    Object.keys(n.children).length
        ? [n.id, Object.fromEntries(Object.entries(n.children).map(([k, v]) => [k, compact(v)]))]
        : [n.id];

const expand = (c: any): BuildNode => {
    if (!Array.isArray(c) || typeof c[0] !== 'string') throw new Error('invalid node');
    const children: Record<string, BuildNode> = {};
    for (const [k, v] of Object.entries(c[1] ?? {})) children[k] = expand(v);
    return { id: c[0], children };
};

export function exportBuildCode(build: Pick<SavedBuild, 'name' | 'root'>): string {
    const json = JSON.stringify({ n: build.name, r: compact(build.root) });
    return CODE_PREFIX + btoa(unescape(encodeURIComponent(json)));
}

export function importBuildCode(code: string): { name: string; root: BuildNode } {
    const trimmed = code.trim();
    if (!trimmed.startsWith(CODE_PREFIX)) throw new Error('Not a Tarkov Relay build code');
    const json = decodeURIComponent(escape(atob(trimmed.slice(CODE_PREFIX.length))));
    const parsed = JSON.parse(json);
    return { name: String(parsed.n ?? 'Imported build').slice(0, 60), root: expand(parsed.r) };
}
//#endregion
