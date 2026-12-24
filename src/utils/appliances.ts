import type { Translation } from '@/i18n';
import type { Appliance } from '@/types';

export const applianceName = (appliance: Appliance, t: Translation): string =>
  appliance.name?.trim() || t.applianceKinds[appliance.kind].name;

export const applianceDesc = (appliance: Appliance, t: Translation): string =>
  appliance.name?.trim() ? t.applianceKinds[appliance.kind].name : t.applianceKinds[appliance.kind].desc;

export const applianceKwh = (appliance: Appliance): number =>
  Number((appliance.powerKw * appliance.durationHours).toFixed(2));
