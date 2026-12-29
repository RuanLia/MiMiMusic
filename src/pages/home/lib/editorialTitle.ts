import { editorial } from '@/design';

function editorialTitle(title: string, compact: boolean) {
    const chars = Array.from(title.trim());
    const headline =
        !compact &&
        chars.length > 0 &&
        chars.length <= 4 &&
        chars.every(char => /^[\u3400-\u9fff]$/.test(char));
    // 短中文标题首行最多两字，余字在封面左侧续排。
    if (headline) {
        return {
            lead: chars.slice(0, 2),
            tail: chars.slice(2).join(''),
            size: 'editorialTitle',
            minScale: editorial.titleMinScale,
        } as const;
    }
    const units = chars.reduce(
        (sum, char) => sum + (char.charCodeAt(0) < 0x80 ? 0.55 : 1),
        0,
    );
    return {
        lead: [],
        tail: '',
        size: compact
            ? 'editorialTitleCompact'
            : units <= 8
            ? 'editorialTitleMedium'
            : 'editorialTitleLong',
        minScale:
            compact || units <= 8
                ? editorial.titleLongMinScaleCompact
                : editorial.titleLongMinScale,
    } as const;
}

export { editorialTitle };
