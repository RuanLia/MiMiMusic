import { useAtomValue } from 'jotai';
import { createContext, useContext, useMemo } from 'react';

import { colorSchemeAtom } from './colorScheme';
import { editorialColors, editorialNavigation } from './tokens/editorial';

import type { Colors } from './tokens/colors';
import type { ReactNode } from 'react';

const colorOverrides = createContext<Partial<Colors> | undefined>(undefined);
const secondaryScope = createContext(false);

/** 抽屉外壳位于内容作用域之外，二者都跟随同一个生效主题。 */
function useEditorialPalette() {
    return editorialNavigation[useAtomValue(colorSchemeAtom)];
}

/** secondary 只供目录二级页及其显式指定的面板使用，不影响首页与其他浮层。 */
function EditorialScope({
    children,
    enabled = true,
    darkAware = false,
    secondary = false,
}: {
    children: ReactNode;
    enabled?: boolean;
    darkAware?: boolean;
    secondary?: boolean;
}) {
    const palette = useEditorialPalette();
    return (
        <secondaryScope.Provider value={enabled && secondary}>
            <colorOverrides.Provider
                value={
                    enabled
                        ? darkAware
                            ? palette
                            : editorialColors
                        : undefined
                }
            >
                {children}
            </colorOverrides.Provider>
        </secondaryScope.Provider>
    );
}

function useEditorialSecondary(): boolean {
    return useContext(secondaryScope);
}

function useScopedColors(base: Colors): Colors {
    const overrides = useContext(colorOverrides);
    return useMemo(
        () => (overrides ? { ...base, ...overrides } : base),
        [base, overrides],
    );
}

export {
    EditorialScope,
    useEditorialPalette,
    useEditorialSecondary,
    useScopedColors,
};
