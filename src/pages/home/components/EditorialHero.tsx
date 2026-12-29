import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import {
    editorial,
    fontSize,
    lineHeightMultiplier,
    space,
    useColors,
} from '@/design';

import { editorialTitle } from '../lib/editorialTitle';

import { RecordSleeve } from './RecordSleeve';

function EditorialHero({
    title,
    artwork,
    byline,
    compact,
}: {
    title: string;
    artwork?: string;
    byline: string;
    compact: boolean;
}) {
    const colors = useColors();
    const spec = editorialTitle(title, compact);
    const width = compact ? editorial.compactCoverWidth : editorial.coverWidth;
    const photoWidth = width - editorial.coverBorder * 2;
    const [sideHeight, setSideHeight] = useState(0);
    const sideLines = Math.max(
        1,
        Math.floor(
            sideHeight /
                (fontSize.editorialStamp * lineHeightMultiplier.normal),
        ),
    );
    const photoHeight =
        photoWidth / editorial.coverAspect + editorial.coverBorder * 2;
    const side = Array.from(byline.replace(/\s*·\s*/g, '·')).join('\n');
    return (
        <View style={styles.hero} accessible accessibilityLabel={title}>
            <View style={styles.headline}>
                {spec.lead.length ? (
                    <View style={styles.stagger}>
                        {spec.lead.map((char, index) => (
                            <Text
                                key={index}
                                font="editorial"
                                size={spec.size}
                                weight="black"
                                lineHeight="display"
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={spec.minScale}
                                color={index ? 'primary' : 'text'}
                                style={[
                                    styles.glyph,
                                    index ? styles.offset : undefined,
                                ]}
                            >
                                {char}
                            </Text>
                        ))}
                    </View>
                ) : (
                    <Text
                        font="editorial"
                        size={spec.size}
                        weight="black"
                        lineHeight="display"
                        numberOfLines={2}
                        adjustsFontSizeToFit
                        minimumFontScale={spec.minScale}
                    >
                        {title}
                    </Text>
                )}
            </View>
            <View
                style={[styles.side, { bottom: photoHeight + space.sm }]}
                onLayout={event =>
                    setSideHeight(event.nativeEvent.layout.height)
                }
            >
                <Text
                    accessible={false}
                    color="textSecondary"
                    size="editorialStamp"
                    lineHeight="normal"
                    numberOfLines={sideLines}
                >
                    {side}
                </Text>
            </View>
            <View style={styles.lower}>
                <View style={styles.continuation}>
                    {spec.tail ? (
                        <Text
                            font="editorial"
                            size="editorialTitleMedium"
                            weight="black"
                            lineHeight="display"
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={editorial.titleTailMinScale}
                        >
                            {spec.tail}
                        </Text>
                    ) : null}
                </View>
                <View
                    style={[
                        styles.cover,
                        {
                            borderColor: colors.surface,
                            boxShadow: editorial.coverShadow,
                        },
                    ]}
                >
                    <RecordSleeve artwork={artwork} size={photoWidth} paper />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    hero: {
        flexGrow: 1,
        paddingTop: editorial.titleTop,
        paddingBottom: editorial.coverBottom,
    },
    headline: { marginRight: editorial.sideWidth + space.sm },
    stagger: { flexDirection: 'row', paddingBottom: editorial.titleOffset },
    glyph: {
        flexShrink: 1,
        minWidth: 0,
        letterSpacing: editorial.titleTracking,
    },
    offset: { transform: [{ translateY: editorial.titleOffset }] },
    side: {
        position: 'absolute',
        top: editorial.sideTop,
        right: 0,
        width: editorial.sideWidth,
        alignItems: 'center',
        overflow: 'hidden',
    },
    lower: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 'auto',
        gap: editorial.titleColumnGap,
    },
    continuation: { flex: 1, paddingLeft: editorial.titleRowInset },
    cover: {
        borderWidth: editorial.coverBorder,
        borderRadius: editorial.coverRadius,
        transform: [{ rotate: editorial.coverRotation }],
    },
});

export { EditorialHero };
