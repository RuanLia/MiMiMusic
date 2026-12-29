import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Image } from '@/components/ui/Image';
import { editorial, radius, useColors } from '@/design';
import { colord } from '@/utils/color';

// B2 配图为 4:3；保留空播放页原封面比例。缺图只用占位，不伪造歌曲信息。
function RecordSleeve({
    artwork,
    size,
    paper = false,
}: {
    artwork?: string;
    size: number;
    paper?: boolean;
}) {
    const colors = useColors();
    return (
        <View
            style={[
                styles.cover,
                { width: size },
                paper && {
                    aspectRatio: editorial.coverAspect,
                    borderRadius: editorial.coverRadius,
                    backgroundColor: colors.surface,
                },
            ]}
            pointerEvents="none"
        >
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
