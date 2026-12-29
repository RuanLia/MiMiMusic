import { getDefaultStore } from 'jotai';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { colorsAtom, setThemeRuntime, themeRuntimeAtom } from './colorScheme';
import { EditorialScope, useEditorialSecondary } from './EditorialScope';
import { editorialColors, editorialNavigation } from './tokens/editorial';
import { useColors } from './useColors';

import type { Colors, ColorScheme } from './tokens/colors';

const store = getDefaultStore();
const original = store.get(themeRuntimeAtom);

function select(scheme: ColorScheme) {
    setThemeRuntime({
        selection: { kind: 'fixed', packId: scheme },
        packs: [
            {
                id: scheme,
                scheme,
                colors: {},
                background: null,
                autoContrast: true,
            },
        ],
    });
}

test('已挂载的抽屉和二级页即时切换纸面，首页与普通区域不继承二级样式', () => {
    const seen = new Map<string, { colors: Colors; secondary: boolean }>();
    function Probe({ name }: { name: string }) {
        seen.set(name, {
            colors: useColors(),
            secondary: useEditorialSecondary(),
        });
        return null;
    }
    let tree!: ReactTestRenderer;
    act(() => {
        select('light');
        tree = create(
            <>
                <Probe name="default" />
                <EditorialScope>
                    <Probe name="home" />
                </EditorialScope>
                <EditorialScope darkAware>
                    <Probe name="drawer" />
                </EditorialScope>
                <EditorialScope darkAware secondary>
                    <Probe name="page" />
                </EditorialScope>
            </>,
        );
    });
    try {
        for (const scheme of ['light', 'dark', 'light'] as const) {
            act(() => select(scheme));
            const palette = editorialNavigation[scheme];
            expect(seen.get('default')?.colors).toBe(store.get(colorsAtom));
            expect(seen.get('home')?.colors.background).toBe(
                editorialColors.background,
            );
            expect(seen.get('drawer')?.colors.background).toBe(
                palette.background,
            );
            expect(seen.get('drawer')?.secondary).toBe(false);
            expect(seen.get('page')?.secondary).toBe(true);
            expect(seen.get('page')?.colors.surface).toBe(palette.background);
            expect(seen.get('page')?.colors.primary).toBe(
                scheme === 'dark' ? palette.danger : palette.text,
            );
        }
    } finally {
        act(() => tree.unmount());
        setThemeRuntime(original);
    }
});
