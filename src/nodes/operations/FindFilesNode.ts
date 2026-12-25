import { ExecuteNode } from '@gravitydock/types';
import type { GravityDockAPI, InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';

declare const gravityDock: GravityDockAPI;

import { compileGlobPatterns, matchesGlobPatterns } from '../../utils/GlobUtils';
import { join, normalizePathInput } from '../../utils/PathUtils';

type EntryType = 'files' | 'directories' | 'all';

interface FindOptions {
    recursive: boolean;
    entryType: EntryType;
    includeHidden: boolean;
    includeRegexes: RegExp[];
    excludeRegexes: RegExp[];
}

export class FindFilesNode extends ExecuteNode {
    readonly category = { name: 'Filesystem', accent: 'blue-500' } as any;
    readonly typeId = 'fs-find-files';
    readonly displayName = 'Find Files';
    readonly description = 'Searches a directory for files or folders matching include and exclude glob patterns.';
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Path', acceptsType: ['core:path', 'core:string'] },
        { name: 'Pattern', acceptsType: ['core:string'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Files', outputType: 'core:path-array' }
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'path',
            label: 'Path',
            type: 'filepath' as const,
            defaultValue: '',
            dialogProperties: ['openDirectory']
        },
        {
            name: 'pattern',
            label: 'Pattern (glob, comma separated)',
            type: 'text' as const,
            defaultValue: ''
        },
        {
            name: 'entryType',
            label: 'Entry Type',
            type: 'select' as const,
            defaultValue: 'files',
            options: [
                { label: 'Files', value: 'files' },
                { label: 'Directories', value: 'directories' },
                { label: 'All', value: 'all' }
            ]
        },
        {
            name: 'recursive',
            label: 'Recursive',
            type: 'boolean' as const,
            defaultValue: true
        },
        {
            name: 'includeHidden',
            label: 'Include Hidden',
            type: 'boolean' as const,
            defaultValue: false
        },
        {
            name: 'exclude',
            label: 'Exclude (glob, comma separated)',
            type: 'text' as const,
            defaultValue: ''
        }
    ];

    private async findInDir(
        dir: string,
        options: FindOptions,
        onTopProgress?: (done: number, total: number) => void
    ): Promise<string[]> {
        const entries = await gravityDock.fs.listDir(dir);
        const results: string[] = [];
        const needsStat = options.recursive || options.entryType !== 'all';

        for (let i = 0; i < entries.length; i++) {
            const name = String(entries[i]);

            if (!options.includeHidden && name.startsWith('.')) {
                if (onTopProgress) onTopProgress(i + 1, entries.length);
                continue;
            }

            const fullPath = join(dir, name);

            if (options.excludeRegexes.length > 0 && matchesGlobPatterns(fullPath, options.excludeRegexes)) {
                if (onTopProgress) onTopProgress(i + 1, entries.length);
                continue;
            }

            let isDir = false;
            if (needsStat) {
                try {
                    const stat = await gravityDock.fs.stat(fullPath);
                    isDir = typeof stat?.isDirectory === 'function'
                        ? stat.isDirectory()
                        : Boolean(stat?.isDirectory);
                } catch {
                    if (onTopProgress) onTopProgress(i + 1, entries.length);
                    continue;
                }
            }

            const matchesType =
                options.entryType === 'all' ||
                (options.entryType === 'files' && !isDir) ||
                (options.entryType === 'directories' && isDir);

            if (matchesType && matchesGlobPatterns(fullPath, options.includeRegexes)) {
                results.push(fullPath);
            }

            if (options.recursive && isDir) {
                const nested = await this.findInDir(fullPath, options);
                results.push(...nested);
            }

            if (onTopProgress) {
                onTopProgress(i + 1, entries.length);
            }
        }

        return results;
    }

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const p = await normalizePathInput(inputs['Path']) || await normalizePathInput(properties['path']);
        if (!p) return { 'Files': [] };

        const rawPattern = typeof inputs['Pattern'] === 'string' && inputs['Pattern'].trim() !== ''
            ? inputs['Pattern']
            : String(properties['pattern'] || '');
        const exclude = String(properties['exclude'] || '');
        const rawEntryType = properties['entryType'];
        const entryType: EntryType =
            rawEntryType === 'directories' || rawEntryType === 'all' ? rawEntryType : 'files';

        const options: FindOptions = {
            recursive: properties['recursive'] !== false,
            entryType,
            includeHidden: Boolean(properties['includeHidden']),
            includeRegexes: compileGlobPatterns(rawPattern),
            excludeRegexes: compileGlobPatterns(exclude)
        };

        try {
            const progressFn = (gravityDock as any).progress;
            const files = await this.findInDir(
                p,
                options,
                typeof progressFn === 'function'
                    ? (done, total) => { if (total > 10) progressFn(done, total); }
                    : undefined
            );
            return { 'Files': files };
        } catch (err: any) {
            const msg = err && err.message ? err.message : String(err);
            const wrapped = new Error(`Find Files failed for '${p}': ${msg}`) as Error & { hint?: string };
            wrapped.hint = 'Verify the directory path exists and is readable';
            throw wrapped;
        }
    }
}
