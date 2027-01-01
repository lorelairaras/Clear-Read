import packages from 'virtual:licenses';
import { useT } from './i18n';
import { usePageTitle } from './hooks';

export default function Licenses() {
  const t = useT();
  usePageTitle(t('licensesTitle'));
  return (
    <div className="help">
      <h1>{t('licensesTitle')}</h1>
      <p>{t('licensesIntro')}</p>
      <p lang="en">This software is based in part on the work of the Independent JPEG Group.</p>
      <div lang="en">
        {packages.map((item) => (
          <details key={item.name}>
            <summary>{item.name} {item.version} <span className="muted">{item.license}</span></summary>
            <pre className="license-text">{item.text}</pre>
          </details>
        ))}
      </div>
    </div>
  );
}
