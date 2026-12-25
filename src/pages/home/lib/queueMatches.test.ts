import { queueMatches } from './queueMatches';

const a = { platform: 'a', id: '1' };
const b = { platform: 'b', id: '1' };
const c = { platform: 'b', id: '2' };

it('随机重排和同身份去重仍保留来源名', () => {
    expect(queueMatches([a, b, a], [b, { ...a }])).toBe(true);
});

it('移除、追加、同 ID 不同插件及清空不能沿用旧来源名', () => {
    expect(queueMatches([a, b], [a])).toBe(false);
    expect(queueMatches([a], [a, c])).toBe(false);
    expect(queueMatches([a], [b])).toBe(false);
    expect(queueMatches([], [])).toBe(false);
});
