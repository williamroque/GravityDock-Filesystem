import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';

import type { GravityDockAPI } from '@gravitydock/types';
import { compileGlobPatterns, matchesGlobPatterns } from '../../utils/GlobUtils';
import { normalizePathInput } from '../../utils/PathUtils';

declare const gravityDock: GravityDockAPI;

export class FilterFilesNode extends BaseNode {
    readonly typeId = 'fs-filter-files';
    readonly displayName = 'Filter Files';
    readonly description = 'Filters an array of file paths by glob patterns and an optional directories-only flag.';
    readonly category = { name: 'Operations', accent: 'sky-500' as any };
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Files', acceptsType: ['core:path-array', 'core:string-array'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Filtered Files', outputType: 'core:path-array' }
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'pattern', label: 'Pattern (glob, comma separated)', type: 'text' as const, defaultValue: '' },
        { name: 'onlyDirectories', label: 'Only Directories', type: 'boolean' as const, defaultValue: false }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const files = inputs['Files'];
        const pattern = properties['pattern'] as string;
        const onlyDirectories = properties['onlyDirectories'] as boolean;

        if (!Array.isArray(files)) return { 'Filtered Files': [] };
        const normalizedFiles = await Promise.all(files.map((f: unknown) => normalizePathInput(f)));
        if (!pattern && !onlyDirectories) return { 'Filtered Files': normalizedFiles };

        const regexes = compileGlobPatterns(pattern);

        const results = await Promise.all(normalizedFiles.map(async (f: string) => {
            if (!f) return false;
            if (regexes.length > 0 && !matchesGlobPatterns(f, regexes)) {
                return false;
            }
            if (onlyDirectories) {
                try {
                    const stat = await gravityDock.fs.stat(f);
                    return stat.isDirectory;
                } catch {
                    return false;
                }
            }
            return true;
        }));

        const filtered = normalizedFiles.filter((_, index) => results[index]);

        return { 'Filtered Files': filtered };
    }
}
