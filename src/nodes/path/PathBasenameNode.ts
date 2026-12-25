import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { basename, normalizePathInput } from '../../utils/PathUtils';

export class PathBasenameNode extends BaseNode {
    readonly typeId = 'fs-path-basename';
    readonly displayName = 'Path Basename';
    readonly description = 'Extracts the final filename segment of a path, optionally stripping an extension.';
    readonly category = { name: 'Path', accent: 'indigo-500' as any };
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Path', acceptsType: ['core:path', 'core:string'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Basename', outputType: 'core:string' }
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'path', label: 'Path', type: 'filepath' as const, defaultValue: '' },
        { name: 'removeExtension', label: 'Remove Extension', type: 'string' as const, defaultValue: '' }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const p = await normalizePathInput(inputs['Path']) || await normalizePathInput(properties['path']);
        const extension = properties['removeExtension'] as string;
        return { 'Basename': basename(p, extension || undefined) };
    }
}
