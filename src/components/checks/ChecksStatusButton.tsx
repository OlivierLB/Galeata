import { LanguageDomain } from '../../i18n/react.tsx';
import { t } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { Button } from '../ui/Controls.tsx';
import { useCheckRuns } from '../../checks/useCheckRuns.ts';
import { Icon } from '../Icon.tsx';

export default function ChecksStatusButton({ workspaceId, open, onClick }: {
  workspaceId?: string; open: boolean; onClick: () => void;
}) {
  useLocale('checks');

  const { runs } = useCheckRuns(workspaceId, !open, false);
  const active = runs.some(run => run.active);
  return <LanguageDomain domain="checks"><Button title={t('checks', 'chooseProjectTestsAnalysisAndBuilds')} disabled={!workspaceId} onClick={onClick}>
    <Icon name="check" size={12} />{t('checks', 'testsAndChecks')}{active ? t('checks', 'running2') : ''}
  </Button></LanguageDomain>;
}
