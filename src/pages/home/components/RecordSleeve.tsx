import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Image } from '@/components/ui/Image';
import { radius, useColors } from '@/design';
import { colord } from '@/utils/color';

// 设计稿封面比例 1:0.94；缺图时只显示主题占位，不伪造唱片或曲目信息。
function RecordSleeve({ artwork, size }: { artwork?: string; size: number }) {
    const colors = useColors();
    return (
        <View style={[styles.cover, { width: size }]} pointerEvents="none">
            <LinearGradient
                style={styles.center}
                colors={[
                    colord(colors.coverAccent).alpha(0.58).toRgbString(),
                    colors.coverVeil,
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                <Icon
                    name="audio-lines"
                    color="coverTextSecondary"
                    size={size * 0.24}
                />
            </LinearGradient>
            {artwork ? (
                <Image
                    source={artwork}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    transition={0}
                />
            ) : null}
        </View>
    );
}
const styles = StyleSheet.create({
    cover: {
        aspectRatio: 1 / 0.94,
        overflow: 'hidden',
        borderRadius: radius['2xl'],
    },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
export { RecordSleeve };
