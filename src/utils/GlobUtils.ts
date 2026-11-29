export function compileGlobPatterns(pattern: string): RegExp[] {
    if (!pattern) return [];

    const patterns = pattern.split(',').map(p => p.trim()).filter(Boolean);
    return patterns.map(p => {
        let regexStr = '^';
        for (let i = 0; i < p.length; i++) {
            const c = p[i];
            if (c === '*') regexStr += '.*';
            else if (c === '?') regexStr += '.';
            else if (/[.+^${}()|[\]\\]/.test(c)) regexStr += '\\' + c;
            else regexStr += c;
        }
        regexStr += '$';
        return new RegExp(regexStr, 'i');
    });
}

export function matchesGlobPatterns(filePath: string, regexes: RegExp[]): boolean {
    if (regexes.length === 0) return true;
    const posixBase = filePath.split('/').pop() || '';
    const winBase = filePath.split('\\').pop() || '';
    return regexes.some(r => r.test(filePath) || r.test(posixBase) || r.test(winBase));
}
