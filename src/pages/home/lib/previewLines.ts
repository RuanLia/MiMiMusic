import type { LyricLine } from '@/types';

const credit =
    /^\s*(?:作\s*[词詞曲]|[词詞曲](?:\s*[/、&和]?\s*曲)?|lyrics(?:\s+by)?|composed\s+by|music\s+by)\s*[:：]/i;

function previewLines(lines: readonly LyricLine[], index: number) {
    const result: string[] = [];
    for (
        let i = Math.max(0, index);
        i < lines.length && result.length < 2;
        i++
    ) {
        const line = lines[i]!;
        if (isLyricText(line)) result.push(line.text.trim());
    }
    return result;
}

function isLyricText(line: LyricLine) {
    return !!line.text.trim() && !credit.test(line.text);
}

export { isLyricText, previewLines };
