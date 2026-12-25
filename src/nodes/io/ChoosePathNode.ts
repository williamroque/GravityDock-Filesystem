import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { normalizePathInput } from '../../utils/PathUtils';

export class ChoosePathNode extends BaseNode {
    readonly typeId = 'fs-choose-path';
    readonly displayName = 'Choose Path';
    readonly description = 'Outputs a selected file or directory path from a picker property.';
    readonly category = { name: 'I/O', accent: 'fuchsia-500' as any };
    readonly visible = true;

    readonly inputs: InputDefinition[] = [];

    readonly outputs: OutputDefinition[] = [
        { name: 'Path', outputType: 'core:path' }
    ];

    readonly properties: PropertyDefinition[] = [
        { 
            name: 'path', 
            label: 'Path', 
            type: 'filepath' as const, 
            defaultValue: '',
            dialogProperties: ['openFile', 'openDirectory'] 
        }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const path = await normalizePathInput(properties['path']);
        return {
            'Path': path
        };
    }
}
