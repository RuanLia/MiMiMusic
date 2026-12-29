import {
    createDrawerNavigator,
    type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { useWindowDimensions } from 'react-native';

import { elevation, editorial, useEditorialPalette } from '@/design';
import { useT } from '@/i18n';
import HomeScreen from '@/pages/home';

import { DrawerContent } from './DrawerContent';

type HomeDrawerParamList = {
    HomeContent: undefined;
};

const Drawer = createDrawerNavigator<HomeDrawerParamList>();

/** drawerContent 是渲染函数；以元素挂载才能保留独立的 hooks。 */
function renderDrawerContent(props: DrawerContentComponentProps) {
    return <DrawerContent {...props} />;
}

function HomeDrawer() {
    const t = useT();
    const colors = useEditorialPalette();
    const { width } = useWindowDimensions();
    return (
        <Drawer.Navigator
            screenOptions={{
                headerShown: false,
                drawerType: 'front',
                overlayAccessibilityLabel: t('home.a11y.closeDrawer'),
                drawerStyle: {
                    width: width * editorial.drawerWidthRatio,
                    // 不透明外壳挡住首页文字，内容在其上独立铺壁纸与纸面。
                    backgroundColor: colors.background,
                    borderTopRightRadius: editorial.sheetRadius,
                    borderBottomRightRadius: editorial.sheetRadius,
                    ...elevation.md,
                },
                overlayColor: colors.mask,
            }}
            drawerContent={renderDrawerContent}
        >
            <Drawer.Screen name="HomeContent" component={HomeScreen} />
        </Drawer.Navigator>
    );
}

export { HomeDrawer };
