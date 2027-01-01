import packages from 'virtual:licenses';
import { Fold, Page, Section } from './components';
import { useT } from './i18n';
import { usePageTitle } from './hooks';

export default function Licenses() {
  const t = useT();
  usePageTitle(t('licensesTitle'));
  return (
    <Page title={t('licensesTitle')} lead={t('licensesIntro')}>
      <Section>
        <p lang="en">This software is based in part on the work of the Independent JPEG Group.</p>
        <div lang="en">
          {packages.map((item) => (
            <Fold key={item.name} title={<>{item.name} {item.version} <span className="muted">{item.license}</span></>}>
              <pre className="license-text">{item.text}</pre>
            </Fold>
          ))}
        </div>
      </Section>
    </Page>
  );
}
