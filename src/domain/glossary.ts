/** Everyday meanings of words often met in forms and notices. General meanings, not legal definitions. */
export interface GlossaryEntry { term: string; en: string; fil: string }
const LIST = `
affidavit|A written statement you swear is true, usually signed in front of a notary.|Nakasulat na pahayag na sinusumpaan mong totoo, karaniwang pinipirmahan sa harap ng notaryo.
notarized|Signed and stamped by a notary public, who confirms who signed it.|Pinirmahan at tinatakan ng notaryo publiko, na nagpapatunay kung sino ang pumirma.
beneficiary|The person who receives money, help or a benefit.|Ang taong tumatanggap ng pera, tulong o benepisyo.
dependent|A person, often a child, who relies on you for support.|Taong umaasa sa iyo ng suporta, kadalasan ay anak.
eligible|Meeting the rules to get or do something.|Pasok sa mga patakaran para makakuha o makagawa ng isang bagay.
eligibility|Whether someone meets the rules to get or do something.|Kung pasok ang isang tao sa mga patakaran.
indigent|Having very little money or income.|Taong kulang na kulang sa pera o kita.
waiver|A paper saying you give up a right, or that a rule will not be applied.|Papel na nagsasabing isinusuko mo ang isang karapatan, o hindi ipapatupad ang isang patakaran.
liable|Legally responsible for something, such as paying for damage.|May pananagutan sa batas, tulad ng pagbabayad sa pinsala.
liability|Legal responsibility, or money that is owed.|Pananagutan sa batas, o perang inutang.
premium|The amount paid regularly to keep an insurance plan.|Halagang regular na binabayaran para manatili ang insurance.
deductible|The amount you pay first, before insurance pays.|Halagang ikaw muna ang magbabayad bago magbayad ang insurance.
collateral|Something you own that a lender can take if a loan is not paid.|Ari-ariang maaaring kunin ng nagpautang kapag hindi nabayaran ang utang.
arrears|Money that is late and still owed.|Utang na lampas na sa takdang araw at hindi pa bayad.
accrue|To build up over time.|Unti-unting maipon sa paglipas ng panahon.
prorated|Divided to match only the part of the time used.|Hinati ayon lamang sa bahagi ng panahong ginamit.
probationary|In a trial period, before becoming regular.|Nasa panahon ng pagsubok bago maging regular.
severance|Money paid when a job ends.|Perang ibinabayad kapag natapos ang trabaho.
grievance|A formal complaint.|Pormal na reklamo.
confidential|Private; not to be shared with others.|Pribado; hindi dapat ibahagi sa iba.
jurisdiction|The area or matters an office has power over.|Lugar o usaping sakop ng kapangyarihan ng isang tanggapan.
ordinance|A law made by a city, town or province.|Batas na ginawa ng lungsod, bayan o lalawigan.
certified true copy|A copy an office has stamped as matching the original.|Kopyang tinatakan ng tanggapan bilang tugma sa orihinal.
valid id|An ID that has not expired and that the office accepts.|ID na hindi pa paso at tinatanggap ng tanggapan.
authorization letter|A signed letter letting someone act for you.|Pirmadong sulat na nagpapahintulot sa iba na kumilos para sa iyo.
lessee|The person renting a place or thing.|Ang umuupa.
lessor|The owner who rents out a place or thing.|Ang may-ari na nagpapaupa.
security deposit|Money kept by the owner in case of damage or unpaid bills.|Perang hawak ng may-ari sakaling may pinsala o hindi nabayarang bayarin.
subsidy|Money from the government or an organization that lowers a cost.|Perang tulong ng gobyerno o samahan para bumaba ang gastos.
stipend|A fixed amount given regularly, often to students or trainees.|Takdang halagang regular na ibinibigay, madalas sa mag-aaral o nagsasanay.
tenure|How long someone holds a job or a right to a home or land.|Tagal ng paghawak sa trabaho, tirahan o lupa.
non-refundable|You will not get this money back.|Hindi na maibabalik ang perang ito.
non-transferable|You cannot give or sell it to another person.|Hindi maaaring ibigay o ibenta sa iba.
residue|What is left over.|Ang natira.
consent|Agreement to let something happen.|Pagpayag.
remuneration|Pay for work.|Bayad sa trabaho.
reimbursement|Money paid back to you for something you already paid.|Perang ibinabalik sa iyo para sa nabayaran mo na.
revoked|Cancelled by the office that gave it.|Binawi ng tanggapang nagbigay nito.
rescinded|Cancelled.|Binawi.
moratorium|A temporary stop.|Pansamantalang pagtigil.
next of kin|Your closest living relative.|Ang pinakamalapit mong kamag-anak na buhay.
complainant|The person who makes a complaint.|Ang taong nagrereklamo.
plaintiff|The person who files a case in court.|Ang taong nagsampa ng kaso sa korte.
defendant|The person a court case is against.|Ang taong inihabla sa korte.
concurrently|At the same time.|Sabay.
data subject|The person whose personal information it is.|Ang taong may-ari ng personal na impormasyon.
`;
export const GLOSSARY: readonly GlossaryEntry[] = LIST.trim().split('\n').map((line) => {
  const [term, en, fil] = line.split('|');
  return { term: term!, en: en!, fil: fil! };
});

export function findTerms(text: string): GlossaryEntry[] {
  const lower = text.toLowerCase();
  return GLOSSARY.filter((entry) => new RegExp(`(?<![\\p{L}])${entry.term}(?:s|es)?(?![\\p{L}])`, 'u').test(lower));
}
