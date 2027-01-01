const PETAL = 'M0 0C-38-30-42-92 0-136 42-92 38-30 0 0Z';
const WIDE = 'M0 0C-46-22-56-74-6-112 42-82 44-28 0 0Z';
const SPIRAL = 'M0 0a5 5 0 0 1 10 0 10 10 0 0 1-20 0 15 15 0 0 1 30 0 20 20 0 0 1-40 0';

/** The welcome picture: a lotus that opens from a book. Decoration only, drawn for ClearRead. Its colors follow the theme. */
export function Pond() {
  return (
    <svg className="pond" viewBox="0 0 480 440" aria-hidden="true">
      <defs>
        <linearGradient id="pond-sky" x1="0" y1="0" x2="0" y2="1"><stop className="sky-a" /><stop className="sky-b" offset="1" /></linearGradient>
        <linearGradient id="pond-petal" x1="0" y1="1" x2="0" y2="0"><stop className="petal-a" /><stop className="petal-b" offset=".45" /><stop className="petal-c" offset="1" /></linearGradient>
        <linearGradient id="pond-pad" x1="0" y1="0" x2="1" y2="1"><stop className="pad-a" /><stop className="pad-b" offset="1" /></linearGradient>
        <clipPath id="pond-frame"><path d="M40 440V200C40 90 130 0 240 0s200 90 200 200v240Z" /></clipPath>
      </defs>
      <g clipPath="url(#pond-frame)">
        <rect width="480" height="440" fill="url(#pond-sky)" />
        <path className="water" d="M0 322c80-26 150 14 240-4s170-20 240 2v130H0Z" />
        <path className="ripple" d="M70 404c50-12 92 8 140 0m70 14c42-10 80 6 130-4" />
      </g>
      <path className="tendril" d="M446 372C396 330 470 250 418 196c-30-30-22-72 12-92" />
      <path className="tendril thin" transform="translate(430 84)" d={SPIRAL} />
      <path className="tendril" d="M26 300c40-40 4-84 30-128" />
      <path className="tendril thin" transform="translate(58 156) scale(.72)" d={SPIRAL} />
      <path fill="url(#pond-pad)" d="M2 366c0-18 46-32 102-32 36 0 68 6 86 15l-78 17 92-4c2 2 2 3 2 4 0 18-46 32-102 32S2 384 2 366Z" />
      <path fill="url(#pond-pad)" d="M330 390c0-14 32-25 72-25s72 11 72 25-32 25-72 25c-28 0-52-5-64-13l60-12-67 4c-1-1-1-3-1-4Z" />
      <g transform="translate(240 306)">
        {[-74, 74, -50, 50].map((turn) => <path key={turn} className="far" d={PETAL} transform={`rotate(${turn}) scale(1.06)`} />)}
        {[-27, 27, 0].map((turn) => <path key={turn} fill="url(#pond-petal)" className="edge" d={PETAL} transform={`rotate(${turn}) scale(1.2)`} />)}
        {[-62, 62].map((turn) => <path key={turn} fill="url(#pond-petal)" className="edge" d={WIDE} transform={`rotate(${turn}) scale(${turn < 0 ? 1 : -1} 1)`} />)}
        <path className="vein" d="M0-14C-5-60-5-100 0-140M-8-14C-26-52-28-88-20-118M8-14C26-52 28-88 20-118" />
      </g>
      <g className="book">
        <path className="cover" d="M132 306c40-12 78-8 108 12 30-20 68-24 108-12v62c-40-10-78-6-108 12-30-18-68-22-108-12Z" />
        <path className="sheet" d="M142 300c36-10 70-6 98 12v56c-28-16-62-20-98-11Zm196 0c-36-10-70-6-98 12v56c28-16 62-20 98-11Z" />
        <path className="text-hard" d="M156 314c24-4 46-1 68 9m-68 7c24-4 46-1 68 9m-68 7c16-3 30-1 44 4" />
        <path className="text-easy" d="M256 325c22-10 44-13 66-9m-66 27c14-6 26-9 40-10" />
      </g>
    </svg>
  );
}
