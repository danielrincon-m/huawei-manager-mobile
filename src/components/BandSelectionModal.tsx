import React, { useState, useEffect, useMemo } from 'react';
import { useModemStore } from '@/stores/modem.store';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Modal,
    TextInput,
    Keyboard,
    StatusBar,
    Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme';
import { useTranslation } from '@/i18n';
import { ThemedAlertHelper } from './ThemedAlert';
import { ModemService } from '@/services/modem.service';
import type { BandSettings } from '@/types';
import { ModalMeshGradient } from './ModalMeshGradient';

type BandTech = 'LTE' | 'WCDMA';

interface BandDef {
    bit: number;
    name: string;
    freq: string;
    region: string;
    type: string;
    tech: BandTech;
}

const LTE_BANDS: BandDef[] = [
    { bit: 0, name: 'B1', freq: '2100 MHz', region: 'Global', type: 'FDD', tech: 'LTE' },
    { bit: 1, name: 'B2', freq: '1900 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 2, name: 'B3', freq: '1800 MHz', region: 'Global', type: 'FDD', tech: 'LTE' },
    { bit: 3, name: 'B4', freq: '1700/2100 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 4, name: 'B5', freq: '850 MHz', region: 'Americas/Asia', type: 'FDD', tech: 'LTE' },
    { bit: 6, name: 'B7', freq: '2600 MHz', region: 'Global', type: 'FDD', tech: 'LTE' },
    { bit: 7, name: 'B8', freq: '900 MHz', region: 'Europe/Asia', type: 'FDD', tech: 'LTE' },
    { bit: 11, name: 'B12', freq: '700 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 12, name: 'B13', freq: '700 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 16, name: 'B17', freq: '700 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 17, name: 'B18', freq: '850 MHz', region: 'Japan', type: 'FDD', tech: 'LTE' },
    { bit: 18, name: 'B19', freq: '850 MHz', region: 'Japan', type: 'FDD', tech: 'LTE' },
    { bit: 19, name: 'B20', freq: '800 MHz', region: 'Europe', type: 'FDD', tech: 'LTE' },
    { bit: 20, name: 'B21', freq: '1500 MHz', region: 'Japan', type: 'FDD', tech: 'LTE' },
    { bit: 24, name: 'B25', freq: '1900 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 25, name: 'B26', freq: '850 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 27, name: 'B28', freq: '700 MHz', region: 'Asia Pacific', type: 'FDD', tech: 'LTE' },
    { bit: 28, name: 'B29', freq: '700 MHz SDL', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 29, name: 'B30', freq: '2300 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 31, name: 'B32', freq: '1500 MHz SDL', region: 'Europe', type: 'FDD', tech: 'LTE' },
    { bit: 65, name: 'B66', freq: '1700/2100 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 70, name: 'B71', freq: '600 MHz', region: 'Americas', type: 'FDD', tech: 'LTE' },
    { bit: 33, name: 'B34', freq: '2010 MHz', region: 'China', type: 'TDD', tech: 'LTE' },
    { bit: 37, name: 'B38', freq: '2600 MHz', region: 'Global', type: 'TDD', tech: 'LTE' },
    { bit: 38, name: 'B39', freq: '1900 MHz', region: 'China', type: 'TDD', tech: 'LTE' },
    { bit: 39, name: 'B40', freq: '2300 MHz', region: 'Global', type: 'TDD', tech: 'LTE' },
    { bit: 40, name: 'B41', freq: '2500 MHz', region: 'Global', type: 'TDD', tech: 'LTE' },
    { bit: 41, name: 'B42', freq: '3500 MHz', region: 'Global', type: 'TDD', tech: 'LTE' },
    { bit: 42, name: 'B43', freq: '3700 MHz', region: 'Global', type: 'TDD', tech: 'LTE' },
    { bit: 45, name: 'B46', freq: '5200 MHz', region: 'Global', type: 'LAA', tech: 'LTE' },
    { bit: 47, name: 'B48', freq: '3600 MHz', region: 'Americas', type: 'CBRS', tech: 'LTE' },
];

// NetworkBand bit positions from huawei-lte-api NetworkBandEnum.
const WCDMA_BANDS: BandDef[] = [
    { bit: 22, name: 'B1', freq: '2100 MHz', region: 'Global', type: 'WCDMA', tech: 'WCDMA' },
    { bit: 23, name: 'B2', freq: '1900 MHz', region: 'Americas', type: 'WCDMA', tech: 'WCDMA' },
    { bit: 26, name: 'B5', freq: '850 MHz', region: 'Americas/Asia', type: 'WCDMA', tech: 'WCDMA' },
    { bit: 49, name: 'B8', freq: '900 MHz', region: 'Europe/Asia', type: 'WCDMA', tech: 'WCDMA' },
];

const ALL_BANDS: BandDef[] = [...LTE_BANDS, ...WCDMA_BANDS];

type ApplicableTechs = { lte: boolean; wcdma: boolean };

function getApplicableTechs(mode: string): ApplicableTechs {
    if (mode === '00') return { lte: true, wcdma: true };
    return {
        lte: mode.includes('03'),
        wcdma: mode.includes('02'),
    };
}

function packBits(bits: number[]): string {
    let v = 0n;
    for (const b of bits) v |= 1n << BigInt(b);
    return v.toString(16).toUpperCase();
}

function decodeBits(hex: string, bands: BandDef[]): number[] {
    try {
        const value = BigInt('0x' + hex);
        const active: number[] = [];
        for (const band of bands) {
            if ((value >> BigInt(band.bit)) & 1n) active.push(band.bit);
        }
        return active;
    } catch {
        return [];
    }
}

interface BandSelectionModalProps {
    visible: boolean;
    onClose: () => void;
    modemService: ModemService | null;
    onSaved?: () => void;
}

export function BandSelectionModal({
    visible,
    onClose,
    modemService,
    onSaved,
}: BandSelectionModalProps) {
    const { colors, typography, glassmorphism, isDark } = useTheme();
    const { t } = useTranslation();

    const bandSettings = useModemStore(s => s.bandSettings);
    const networkMode = bandSettings?.networkMode ?? '00';
    const initialNetworkBandHex = bandSettings?.networkBand ?? '3FFFFFFF';
    const initialLteBandHex = bandSettings?.lteBand ?? '7FFFFFFFFFFFFFFF';

    const initialLteBits = useMemo(() => decodeBits(initialLteBandHex, LTE_BANDS), [initialLteBandHex]);
    const initialWcdmaBits = useMemo(() => decodeBits(initialNetworkBandHex, WCDMA_BANDS), [initialNetworkBandHex]);

    const [selectedLteBits, setSelectedLteBits] = useState<number[]>([]);
    const [selectedWcdmaBits, setSelectedWcdmaBits] = useState<number[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<'ALL' | 'TDD' | 'FDD' | 'WCDMA'>('ALL');

    const techs = getApplicableTechs(networkMode);

    const sortedKey = (arr: number[]) => JSON.stringify([...arr].sort((a, b) => a - b));
    const lteChanged = sortedKey(selectedLteBits) !== sortedKey(initialLteBits);
    const wcdmaChanged = sortedKey(selectedWcdmaBits) !== sortedKey(initialWcdmaBits);
    const hasChanges = lteChanged || wcdmaChanged;

    const handleClose = () => {
        if (hasChanges) {
            ThemedAlertHelper.alert(
                t('common.unsavedChanges'),
                t('common.discardChangesMessage'),
                [
                    { text: t('common.cancel'), style: 'cancel' },
                    { text: t('common.discard'), style: 'destructive', onPress: onClose }
                ]
            );
        } else {
            onClose();
        }
    };

    useEffect(() => {
        if (!visible) return;
        setSelectedLteBits(initialLteBits);
        setSelectedWcdmaBits(initialWcdmaBits);
        const applicable = getApplicableTechs(networkMode);
        setFilterType(prev => {
            if (prev === 'WCDMA' && !applicable.wcdma) return 'ALL';
            if ((prev === 'TDD' || prev === 'FDD') && !applicable.lte) return 'ALL';
            return prev;
        });
    }, [visible, initialLteBits, initialWcdmaBits, networkMode]);

    const toggleBand = (band: BandDef) => {
        if (band.tech === 'LTE') {
            setSelectedLteBits(prev =>
                prev.includes(band.bit) ? prev.filter(b => b !== band.bit) : [...prev, band.bit]
            );
        } else {
            setSelectedWcdmaBits(prev =>
                prev.includes(band.bit) ? prev.filter(b => b !== band.bit) : [...prev, band.bit]
            );
        }
    };

    const handleSave = async () => {
        Keyboard.dismiss();
        if (!modemService || isSaving) return;

        const totalSelected =
            (techs.lte ? selectedLteBits.length : 0) +
            (techs.wcdma ? selectedWcdmaBits.length : 0);
        if (totalSelected === 0) {
            ThemedAlertHelper.alert(t('common.error'), t('settings.selectAtLeastOneBand'));
            return;
        }

        setIsSaving(true);
        try {
            const lteBandHex = techs.lte ? packBits(selectedLteBits) : initialLteBandHex;
            const networkBandHex = techs.wcdma ? packBits(selectedWcdmaBits) : initialNetworkBandHex;

            await modemService.setBandSettings(networkBandHex, lteBandHex);
            ThemedAlertHelper.alert(t('common.success'), t('settings.bandSettingsSaved'));
            onClose();
            onSaved?.();
        } catch (error: any) {
            const errorMessage = error?.message || t('alerts.failedSaveBands');
            ThemedAlertHelper.alert(t('common.error'), errorMessage);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSelectAll = () => {
        const visibleLteBits = filteredBands.filter(b => b.tech === 'LTE').map(b => b.bit);
        const visibleWcdmaBits = filteredBands.filter(b => b.tech === 'WCDMA').map(b => b.bit);

        const allSelected =
            visibleLteBits.every(bit => selectedLteBits.includes(bit)) &&
            visibleWcdmaBits.every(bit => selectedWcdmaBits.includes(bit));

        const apply = (visible: number[], setter: typeof setSelectedLteBits) => {
            if (visible.length === 0) return;
            setter(prev => allSelected
                ? prev.filter(bit => !visible.includes(bit))
                : Array.from(new Set([...prev, ...visible]))
            );
        };

        apply(visibleLteBits, setSelectedLteBits);
        apply(visibleWcdmaBits, setSelectedWcdmaBits);
    };

    const candidateBands: BandDef[] = (() => {
        if (techs.lte && techs.wcdma) return ALL_BANDS;
        if (techs.lte) return LTE_BANDS;
        if (techs.wcdma) return WCDMA_BANDS;
        return [];
    })();

    const filteredBands = candidateBands.filter(band => {
        const matchesSearch =
            band.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            band.freq.toLowerCase().includes(searchQuery.toLowerCase()) ||
            band.region.toLowerCase().includes(searchQuery.toLowerCase());

        let matchesType = true;
        if (filterType === 'TDD') {
            matchesType = band.tech === 'LTE' && (band.type === 'TDD' || band.type === 'LAA' || band.type === 'CBRS');
        } else if (filterType === 'FDD') {
            matchesType = band.tech === 'LTE' && (band.type === 'FDD' || band.type === 'SDL');
        } else if (filterType === 'WCDMA') {
            matchesType = band.tech === 'WCDMA';
        }

        return matchesSearch && matchesType;
    });

    const isBandSelected = (band: BandDef) =>
        band.tech === 'LTE' ? selectedLteBits.includes(band.bit) : selectedWcdmaBits.includes(band.bit);

    const totalSelectedCount = selectedLteBits.length + selectedWcdmaBits.length;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={handleClose}
        >
            <BlurView
                intensity={isDark ? 80 : glassmorphism.blur.modal}
                tint={isDark ? 'dark' : 'light'}
                experimentalBlurMethod='dimezisBlurView'
                style={[
                    styles.container,
                    { backgroundColor: isDark ? 'rgba(20, 20, 22, 0.92)' : glassmorphism.background.light.modal }
                ]}
            >
                <ModalMeshGradient />
                {/* Header */}
                <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 16 : 16 }]}>
                    <View>
                        <Text style={[styles.title, { color: colors.text }]}>{t('settings.lteBandSelection') || 'Select Bands'}</Text>
                        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('settings.selectedCount', { count: totalSelectedCount })}</Text>
                    </View>
                    <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                        <Ionicons name="close-circle" size={32} color={colors.primary} />
                    </TouchableOpacity>
                </View>

                {/* Search Bar */}
                <View style={styles.searchContainer}>
                    <View style={[styles.searchBar, { backgroundColor: isDark ? glassmorphism.innerBackground.dark : glassmorphism.innerBackground.light, borderColor: colors.border }]}>
                        <Ionicons name="search" size={20} color={colors.textSecondary} style={{ marginRight: 8 }} />
                        <TextInput
                            style={[styles.searchInput, { color: colors.text }]}
                            placeholder={t('settings.searchPlaceholder')}
                            placeholderTextColor={colors.textSecondary}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                    </View>
                </View>

                {/* Filter Chips */}
                {techs.lte && (
                    <View style={styles.filterContainer}>
                        <TouchableOpacity
                            style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.card }, filterType === 'ALL' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                            onPress={() => setFilterType('ALL')}
                        >
                            <Text style={[styles.filterText, { color: colors.textSecondary }, filterType === 'ALL' && { color: '#FFF' }]}>{t('settings.allBands')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.card }, filterType === 'TDD' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                            onPress={() => setFilterType('TDD')}
                        >
                            <Text style={[styles.filterText, { color: colors.textSecondary }, filterType === 'TDD' && { color: '#FFF' }]}>{t('settings.tddOnly')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.card }, filterType === 'FDD' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                            onPress={() => setFilterType('FDD')}
                        >
                            <Text style={[styles.filterText, { color: colors.textSecondary }, filterType === 'FDD' && { color: '#FFF' }]}>{t('settings.fddOnly')}</Text>
                        </TouchableOpacity>
                        {techs.wcdma && (
                            <TouchableOpacity
                                style={[styles.filterChip, { borderColor: colors.border, backgroundColor: colors.card }, filterType === 'WCDMA' && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                                onPress={() => setFilterType('WCDMA')}
                            >
                                <Text style={[styles.filterText, { color: colors.textSecondary }, filterType === 'WCDMA' && { color: '#FFF' }]}>{t('settings.wcdmaOnly')}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {/* Count & Select All */}
                {(techs.lte || techs.wcdma) && (
                    <View style={styles.listHeader}>
                        <Text style={[styles.countText, { color: colors.textSecondary }]}>{t('settings.bandsFound', { count: filteredBands.length })}</Text>
                        <TouchableOpacity onPress={handleSelectAll}>
                            <Text style={[styles.selectAllText, { color: colors.primary }]}>
                                {filteredBands.every(isBandSelected) && filteredBands.length > 0 ? t('settings.deselectAll') : t('settings.selectAll')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Scrollable content area with margin to stop above footer */}
                <View style={{ flex: 1, marginBottom: 60, backgroundColor: 'transparent' }}>
                    {(!techs.lte && !techs.wcdma) ? (
                        <View style={{ paddingHorizontal: 24, paddingTop: 32, alignItems: 'center' }}>
                            <Ionicons name="information-circle-outline" size={48} color={colors.textSecondary} style={{ marginBottom: 12 }} />
                            <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                                {t('settings.unsupportedNetworkMode')}
                            </Text>
                        </View>
                    ) : (
                        <ScrollView
                            showsVerticalScrollIndicator={true}
                            contentContainerStyle={styles.listContent}
                        >
                            {filteredBands.map((band) => {
                                const isSelected = isBandSelected(band);
                                return (
                                    <TouchableOpacity
                                        key={`${band.tech}-${band.bit}`}
                                        style={[
                                            styles.bandItem,
                                            { backgroundColor: isDark ? glassmorphism.innerBackground.dark : glassmorphism.innerBackground.light },
                                            isSelected && { borderColor: colors.primary, borderWidth: 1 }
                                        ]}
                                        onPress={() => toggleBand(band)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.bandLeft}>
                                            <View style={[
                                                styles.bandTag,
                                                { backgroundColor: isDark ? colors.border : '#9CA3AF' },
                                                isSelected && { backgroundColor: colors.primary }
                                            ]}>
                                                <Text style={styles.bandTagName}>{band.name}</Text>
                                            </View>
                                            <View>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                    <Text style={[styles.freqText, { color: colors.text }]}>{band.freq}</Text>
                                                    <View style={[styles.typeTag, { borderColor: colors.textSecondary }]}>
                                                        <Text style={[styles.typeText, { color: colors.textSecondary }]}>{band.type}</Text>
                                                    </View>
                                                </View>
                                                <Text style={[styles.regionText, { color: colors.textSecondary }]}>{band.region}</Text>
                                            </View>
                                        </View>

                                        <Ionicons
                                            name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                                            size={28}
                                            color={isSelected ? colors.primary : colors.textSecondary}
                                        />
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    )}
                </View>

                {/* Footer Button - Floating with transparent glassmorphism */}
                <BlurView
                    intensity={20}
                    tint={isDark ? 'dark' : 'light'}
                    experimentalBlurMethod='dimezisBlurView'
                    style={[styles.footer, {
                        backgroundColor: isDark ? 'rgba(10, 10, 10, 0.1)' : 'rgba(255, 255, 255, 0.1)',
                        borderTopColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
                    }]}
                >
                    <TouchableOpacity
                        style={[styles.applyButton, { backgroundColor: hasChanges ? colors.primary : colors.textSecondary }, (isSaving || (!techs.lte && !techs.wcdma)) && { opacity: 0.7 }]}
                        onPress={hasChanges ? handleSave : onClose}
                        disabled={isSaving || (!techs.lte && !techs.wcdma && hasChanges)}
                    >
                        <Text style={styles.applyButtonText}>
                            {isSaving ? t('common.saving') || 'Saving...' : hasChanges ? t('settings.applyConfiguration') : t('common.cancel')}
                        </Text>
                    </TouchableOpacity>
                </BlurView>
            </BlurView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 16,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#FFF',
    },
    subtitle: {
        fontSize: 14,
        color: '#888',
        marginTop: 2,
    },
    closeButton: {
        padding: 4,
    },
    searchContainer: {
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E1E1E',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
        borderWidth: 1,
        borderColor: '#333',
    },
    searchInput: {
        flex: 1,
        color: '#FFF',
        fontSize: 15,
    },
    filterContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
        marginBottom: 20,
    },
    filterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#333',
        backgroundColor: '#1E1E1E',
    },
    filterText: {
        color: '#AAA',
        fontWeight: '600',
        fontSize: 13,
    },
    listHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 12,
    },
    countText: {
        color: '#666',
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    selectAllText: {
        color: '#007AFF',
        fontSize: 14,
        fontWeight: '600',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    bandItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1C1C1E',
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    bandLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    bandTag: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#333',
        alignItems: 'center',
        justifyContent: 'center',
    },
    bandTagName: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    freqText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
    typeTag: {
        borderWidth: 1,
        borderColor: '#666',
        borderRadius: 4,
        paddingHorizontal: 4,
        paddingVertical: 1,
    },
    typeText: {
        color: '#AAA',
        fontSize: 10,
        fontWeight: 'bold',
    },
    regionText: {
        color: '#888',
        fontSize: 13,
        marginTop: 2,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: 40,
        backgroundColor: '#121212',
        borderTopWidth: 1,
        borderTopColor: '#222',
    },
    applyButton: {
        backgroundColor: '#007AFF',
        borderRadius: 14,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
    },
    applyButtonText: {
        color: '#FFF',
        fontSize: 17,
        fontWeight: 'bold',
    },
});

function decodeLteBandNames(lteBandHex: string): string[] {
    try {
        const normalizedHex = lteBandHex.toUpperCase();
        if (normalizedHex === '7FFFFFFFFFFFFFFF' || normalizedHex === 'FFFFFFFFFFFFFFFF') {
            return ['All'];
        }
        const value = BigInt('0x' + lteBandHex);
        const names: string[] = [];
        for (const band of LTE_BANDS) {
            if ((value >> BigInt(band.bit)) & 1n) names.push(band.name);
        }
        if (names.length >= 25) return ['All'];
        return names.length > 0 ? names : ['All'];
    } catch {
        return ['All'];
    }
}

function decodeWcdmaBandNames(networkBandHex: string): string[] {
    try {
        const value = BigInt('0x' + networkBandHex);
        const names: string[] = [];
        for (const band of WCDMA_BANDS) {
            if ((value >> BigInt(band.bit)) & 1n) names.push(band.name);
        }
        return names;
    } catch {
        return [];
    }
}

export function getSelectedBandsDisplay(settings: BandSettings): string[] {
    const techs = getApplicableTechs(settings.networkMode);

    // 3G-only modes show WCDMA bands; LTE-applicable modes show LTE bands.
    if (techs.wcdma && !techs.lte) {
        const wcdma = decodeWcdmaBandNames(settings.networkBand);
        return wcdma.length > 0 ? wcdma : ['All'];
    }

    return decodeLteBandNames(settings.lteBand);
}
