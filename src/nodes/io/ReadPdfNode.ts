import { ExecuteNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import type { GravityDockAPI } from '@gravitydock/types';
import { PDFParse } from 'pdf-parse';
import { workerData } from './workerData';
import { normalizePathInput } from '../../utils/PathUtils';

// Set the worker source using the bundled base64 string provided by pdf-parse
PDFParse.setWorker(workerData);

declare const gravityDock: GravityDockAPI;

export class ReadPdfNode extends ExecuteNode {
    readonly category = { name: 'Filesystem', accent: 'blue-500' } as any;
    readonly typeId = 'fs-read-pdf';
    readonly displayName = 'Read PDF Text';
    readonly description = 'Extracts plain text content from a PDF file on disk.';
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Path', acceptsType: ['core:path', 'core:string'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Content', outputType: 'core:string' }
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'path',
            label: 'Path',
            type: 'filepath' as const,
            defaultValue: '',
            dialogProperties: ['openFile'],
            filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
        }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const p = await normalizePathInput(inputs['Path']) || await normalizePathInput(properties['path']);
        if (!p) return { 'Content': '' };
        
        try {
            const dataBase64 = await gravityDock.fs.readFile(p, 'base64' as any);
            const binary = atob(dataBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i += 1) {
                bytes[i] = binary.charCodeAt(i);
            }
            const parser = new PDFParse({ data: bytes });
            const pdfData = await parser.getText();
            
            return { 'Content': pdfData.text };
        } catch (err) {
            console.error('ReadPdfNode error', err);
            return { 'Content': '' };
        }
    }
}
