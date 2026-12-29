import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { Text } from '@/components/ui/Text';
import { editorial, fontSize } from '@/design';

import { EditorialHero } from './EditorialHero';
import { RecordSleeve } from './RecordSleeve';

jest.mock('react-native-reanimated', () => ({
    Easing: jest.requireActual('react-native').Easing,
}));
jest.mock('./RecordSleeve', () => ({ RecordSleeve: 'RecordSleeve' }));
jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));

let tree: ReactTestRenderer;
function render(title: string, compact = false) {
    act(() => {
        tree = create(
            <EditorialHero
                title={title}
                compact={compact}
                byline="调试音轨 · 本地音乐"
            />,
        );
    });
    return tree.root.findAllByType(Text);
}

afterEach(() => act(() => tree.unmount()));

it.each(['山岚', '山岚间', '山岚之间'])(
    '%s：首两字错落，余字在封面旁续排',
    title => {
        const texts = render(title);
        const headline = texts.filter(node => node.props.font === 'editorial');
        expect(headline.map(node => node.props.children).join('')).toBe(title);
        expect(headline[0]!.props.children).toBe('山');
        expect(headline[1]!.props.children).toBe('岚');
        expect(headline[0]!.props.size).toBe('editorialTitle');
        expect(fontSize.editorialTitle).toBe(126);
        expect(headline[1]!.props.style[1].transform).toEqual([
            { translateY: 34 },
        ]);
        if (title.length > 2)
            expect(headline[2]!.props.children).toBe(title.slice(2));
        const cover = tree.root.findByType(RecordSleeve);
        expect(cover.props.size + 2 * editorial.coverBorder).toBe(132);
    },
);

it.each([
    ['山岚之间的风', false, 'editorialTitleMedium'],
    ['A Very Long Song Title', false, 'editorialTitleLong'],
    ['山岚', true, 'editorialTitleCompact'],
] as const)('%s：长标题或紧凑屏允许两行自适应', (title, compact, size) => {
    const [heading] = render(title, compact);
    expect(heading!.props).toMatchObject({
        children: title,
        size,
        numberOfLines: 2,
        adjustsFontSizeToFit: true,
    });
});

it('竖排署名限于封面上方，随可用高度收缩', () => {
    const side = render('山岚').find(node => node.props.accessible === false)!;
    expect(side.props.children).toBe('调\n试\n音\n轨\n·\n本\n地\n音\n乐');
    const resize = (height: number) =>
        act(() => {
            side.parent!.props.onLayout({
                nativeEvent: { layout: { height } },
            });
        });
    resize(150);
    expect(side.props.numberOfLines).toBe(10);
    resize(75);
    expect(side.props.numberOfLines).toBe(5);
});
