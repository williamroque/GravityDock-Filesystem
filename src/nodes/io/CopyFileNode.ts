import { ExecuteNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';

import type { GravityDockAPI } from '@gravitydock/types';

declare const gravityDock: GravityDockAPI;

import { basename, join, normalizePathInput } from '../../utils/PathUtils';

export class CopyFileNode extends ExecuteNode {
    readonly category = { name: 'Filesystem', accent: 'blue-500' } as any;
    readonly typeId = 'fs-copy-file';
    readonly displayName = 'Copy File';
    readonly description = 'Copies one or more files or directories to a destination path or folder.';
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Source', acceptsType: ['core:path', 'core:string'] },
        { name: 'Destination', acceptsType: ['core:path', 'core:string'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Success', outputType: 'core:boolean' }
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'source',
            label: 'Source',
            type: 'filepath' as const,
            defaultValue: '',
            dialogProperties: ['openFile', 'openDirectory']
        },
        {
            name: 'destination',
            label: 'Destination',
            type: 'filepath' as const,
            defaultValue: '',
            dialogProperties: ['openFile', 'openDirectory']
        }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const srcInput = inputs['Source'] || properties['source'];
        const destInput = inputs['Destination'] || properties['destination'];
        
        if (!srcInput || !destInput) return { 'Success': false };
        
        const sources: string[] = Array.isArray(srcInput)
            ? await Promise.all(srcInput.map((s) => normalizePathInput(s)))
            : [await normalizePathInput(srcInput)];
        const isDestArray = Array.isArray(destInput);
        const destinations: string[] = isDestArray
            ? await Promise.all(destInput.map((d) => normalizePathInput(d)))
            : [];
        const scalarDestDir = !isDestArray ? await normalizePathInput(destInput) : '';

        if (isDestArray && destinations.length !== sources.length) {
            console.error('CopyFile error: Destination array length must match Source array length.');
            return { 'Success': false };
        }

        try {
            for (let i = 0; i < sources.length; i++) {
                const srcPath = String(sources[i]);
                let destPath = '';
                
                if (isDestArray) {
                    destPath = String(destinations[i]);
                } else {
                    let destIsDirectory = false;
                    try {
                        const stat = await gravityDock.fs.stat(scalarDestDir);
                        if (stat.isDirectory) {
                            destIsDirectory = true;
                        }
                    } catch {
                        if (scalarDestDir.endsWith('/') || scalarDestDir.endsWith('\\')) {
                            destIsDirectory = true;
                        }
                    }

                    if (destIsDirectory) {
                        destPath = join(scalarDestDir, basename(srcPath));
                    } else {
                        destPath = scalarDestDir;
                    }
                }

                await gravityDock.fs.copy(srcPath, destPath);
            }
            return { 'Success': true };
        } catch (err) {
            console.error('CopyFile error', err);
            return { 'Success': false };
        }
    }
}
