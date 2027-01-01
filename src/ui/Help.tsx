import { usePageTitle } from './hooks';
import { useT } from './i18n';
import { usePrefs } from './prefs';
import { href } from './router';

const EN = [
  ['Read a document', ['Go to Documents and choose “Add documents”, or paste text.', 'Open it. Compare shows the original beside simpler wording. Original and Simplified show one at a time.', 'Under any passage, “Source and notes” shows the exact original sentence and what was changed. You can bookmark, highlight, add a note or report a problem there.']],
  ['How the simpler wording is made', ['Fixed rules swap formal phrases for everyday ones, such as “prior to” for “before”. No AI is used unless you turn on a local model yourself.', 'Software then compares numbers, dates, “not”, “must”, “may”, conditions, exceptions and names. If something looks different, you see the original sentence instead.', 'These checks can miss a problem, and no person has reviewed the result. Many sentences stay as they are, because no safe swap was found.', 'Changed words are underlined. A few hard words get a short meaning in [brackets], which ClearRead added. You can turn both off in Reading settings.']],
  ['When to ask someone', ['ClearRead helps with reading. It does not give legal, medical or financial advice. For a contract, a diagnosis or a decision about money, ask the office that issued the document or a qualified person.', 'A document can be out of date even if you added it today. Check its date with the office that issued it.']],
  ['Your privacy', ['Documents, notes and settings are stored only in this browser. There are no accounts, no tracking and no uploads.', 'The website host, GitHub, can see that your device opened the site, as with any website. It cannot see your documents.', 'A security rule in the page blocks it from sending data to any address except its own site and a model on this same computer.', 'Anyone who uses this browser profile can open your documents. On a shared device, delete them in Settings when you finish.', 'Deleting removes the file, its text, notes and reports from this browser. Backup files you saved elsewhere are yours to delete.']],
  ['Known limits', ['Reading text from photos and scans makes mistakes. Always check the marked words.', 'Pages with several columns or complex tables can come out in the wrong order.', 'Ask matches words. It can miss an answer that is worded differently.', 'The Filipino wording rules, word meanings and menus have not been reviewed by a language specialist.', 'Text inside pictures in Word files, or in small pictures on a PDF page, is not read.']],
] as const;
const FIL = [
  ['Magbasa ng dokumento', ['Pumunta sa Mga dokumento at piliin ang “Magdagdag ng dokumento”, o mag-paste ng teksto.', 'Buksan ito. Sa Paghambingin, magkatabi ang orihinal at ang mas simpleng salita. Isa lang ang ipinapakita sa Orihinal at Pinasimple.', 'Sa ilalim ng bawat bahagi, ipinapakita ng “Pinagmulan at tala” ang eksaktong orihinal na pangungusap at kung ano ang binago. Dito ka rin puwedeng mag-bookmark, mag-highlight, magtala o mag-ulat ng problema.']],
  ['Paano ginagawa ang mas simpleng salita', ['Pinapalitan ng mga nakatakdang tuntunin ang pormal na salita ng pang-araw-araw na salita. Walang AI na ginagamit maliban kung ikaw mismo ang mag-on ng lokal na model.', 'Inihahambing ng software ang mga numero, petsa, “hindi”, “dapat”, “puwede”, kondisyon, pagbubukod at pangalan. Kung may mukhang naiba, ang orihinal na pangungusap ang ipapakita.', 'Maaaring may makalusot sa pagsusuring ito, at walang taong nagsuri ng resulta. Maraming pangungusap ang mananatili dahil walang ligtas na kapalit.', 'May salungguhit ang mga binagong salita. May maikling kahulugan sa loob ng [ ] ang ilang mahirap na salita, na idinagdag ng ClearRead. Puwedeng patayin ang dalawang ito sa mga setting ng pagbasa.']],
  ['Kailan dapat magtanong sa iba', ['Tulong sa pagbasa ang ClearRead. Hindi ito nagbibigay ng payong legal, medikal o pampinansiyal. Para sa kontrata, diagnosis o desisyon sa pera, magtanong sa tanggapang naglabas ng dokumento o sa kwalipikadong tao.', 'Maaaring luma na ang dokumento kahit ngayon mo lang idinagdag. Itanong sa tanggapan ang petsa nito.']],
  ['Ang privacy mo', ['Sa browser na ito lang naka-save ang mga dokumento, tala at setting. Walang account, walang pagsubaybay at walang pag-upload.', 'Nakikita ng GitHub, na nagho-host ng website, na binuksan ng device mo ang site, tulad ng sa ibang website. Hindi nito nakikita ang mga dokumento mo.', 'May tuntuning panseguridad ang pahina na humaharang sa pagpapadala ng data maliban sa sarili nitong site at sa model sa computer ding ito.', 'Mabubuksan ng sinumang gumagamit ng browser na ito ang mga dokumento mo. Sa device na pinaghahatian, burahin ang mga ito sa Mga setting kapag tapos ka na.', 'Tinatanggal ng pagbura ang file, teksto, tala at ulat sa browser na ito. Ikaw ang magbubura ng mga backup na na-save mo sa ibang lugar.']],
  ['Mga limitasyon', ['Nagkakamali ang pagbasa ng teksto mula sa litrato at scan. Laging suriin ang mga salitang may marka.', 'Maaaring mali ang ayos ng mga pahinang may ilang hanay o masalimuot na talahanayan.', 'Salita ang itinutugma ng Magtanong. Maaaring hindi nito makita ang sagot na iba ang pagkakasulat.', 'Hindi pa nasusuri ng espesyalista sa wika ang mga tuntunin, kahulugan at menu sa Filipino.', 'Hindi binabasa ang teksto sa loob ng mga larawan sa Word file, o sa maliliit na larawan sa pahina ng PDF.']],
] as const;

export function Help() {
  const t = useT();
  const { language } = usePrefs();
  usePageTitle(t('helpTitle'));
  return (
    <div className="help">
      <h1>{t('helpTitle')}</h1>
      {(language === 'fil' ? FIL : EN).map(([title, lines]) => <section key={title}><h2>{title}</h2><ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul></section>)}
      <p className="muted">{t('version', { v: __APP_VERSION__ })} · <a href={href('research')}>{t('researchLink')}</a> · <a href={href('licenses')}>{t('licensesTitle')}</a> · <a href="https://github.com/lorelairaras/Clear-Read" rel="noreferrer">GitHub</a></p>
    </div>
  );
}
