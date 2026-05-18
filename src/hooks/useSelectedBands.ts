import { useMemo } from 'react';
import { useModemStore } from '@/stores/modem.store';
import { useTranslation } from '@/i18n';
import { getSelectedBandsDisplay } from '@/components';

export function useSelectedBands(): string[] {
    const bandSettings = useModemStore(s => s.bandSettings);
    const { t } = useTranslation();

    return useMemo(() => {
        if (!bandSettings) return [];
        const names = getSelectedBandsDisplay(bandSettings);
        return names.length > 0 ? names : [t('common.all')];
    }, [bandSettings, t]);
}
