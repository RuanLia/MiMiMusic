import { previewLines } from './previewLines';

const lines = ['作词：甲', '作 曲: 乙', '第一句', '', '下一句', '末句'].map(
    (text, time) => ({ time, text }),
);

it('前奏和署名段仅预览前两句正文', () => {
    expect(previewLines(lines, -1)).toEqual(['第一句', '下一句']);
    expect(previewLines(lines, 1)).toEqual(['第一句', '下一句']);
});

it('跟随原时间轴索引且不补造末句', () => {
    expect(previewLines(lines, 4)).toEqual(['下一句', '末句']);
    expect(previewLines(lines, 5)).toEqual(['末句']);
    expect(previewLines([], 0)).toEqual([]);
});
