import Image from "next/image";

interface CatariumLandingProps {
  lang: string;
  paragraphs: string[];
  gallery: { src: string; caption: string }[];
  images?: Record<string, Record<string, string>>;
  dict: {
    history: string;
    mapLabels: string[];
    historyText1: string;
    historyText2: string;
    historyText3: string;
    historyText4: string;
    historyText5: string;
    historyText6: string;
    geography: string;
    geographyText: string;
    politicalStructure: string;
    politicalStructureText1: string;
    politicalStructureText2: string;
    leaders: {
      tinaWilson: string;
      tinaWilsonTitle: string;
      kimEvans: string;
      kimEvansTitle: string;
    };
  };
}

export default function CatariumLanding({
  dict,
  lang,
  images,
  paragraphs,
  gallery,
}: CatariumLandingProps) {
  return (
    <div className="w-full [overflow-wrap:anywhere] bg-[#F5F1E7] text-gray-900 dark:bg-stone-900 dark:text-stone-100">
      {/* Hero Image */}
      <div className="w-full aspect-[16/9] relative bg-gradient-to-b from-amber-100 to-[#F5F1E7]">
        <Image
          unoptimized={!!images?.hero?.image}
          src={images?.hero?.image ?? "/catarium/img/Katarium_start.png"}
          alt={lang === "ru" ? "Катариум" : "Catarium"}
          fill
          className="object-cover"
          priority
        />
      </div>

      {/* История Section */}
      <section className="container mx-auto px-6 md:px-10 xl:px-20 py-16">
        <h2 className="font-serif text-5xl md:text-5xl lg:text-6xl 2xl:text-7xl mb-12">
          {dict.history}
        </h2>

        <div className="space-y-8 text-2xl md:text-xl xl:text-2xl leading-relaxed">
          <p>{dict.historyText1}</p>
          <p>{dict.historyText2}</p>
        </div>
      </section>

      {/* Waterfall Image */}
      <div className="w-full aspect-[16/9] relative">
        <Image
          unoptimized={!!images?.waterfall?.image}
          src={images?.waterfall?.image ?? "/catarium/img/Waterfall.png"}
          alt={lang === "zh" ? "瀑布" : lang === "en" ? "Waterfall" : "Водопад"}
          fill
          className="object-cover"
        />
      </div>

      {/* История continued */}
      <section className="container mx-auto px-6 md:px-10 xl:px-20 py-16">
        <p className="text-2xl md:text-xl xl:text-2xl leading-relaxed mb-12">
          {dict.historyText3}
        </p>

        <div className="flex items-center gap-8 my-16">
          <hr className="w-1/4 border-t-2 border-gray-400" />
          <p className="text-2xl md:text-xl xl:text-2xl text-[#B64D4A] dark:text-rose-300 italic text-center flex-1">
            {dict.historyText4}
          </p>
          <hr className="w-1/4 border-t-2 border-gray-400" />
        </div>

        <div className="space-y-8 text-2xl md:text-xl xl:text-2xl leading-relaxed">
          <p>{dict.historyText5}</p>
          <p>{dict.historyText6}</p>
        </div>
      </section>

      {/* География Section */}
      <section className="container mx-auto px-6 md:px-10 xl:px-20 py-16">
        <h2 className="font-serif text-5xl md:text-5xl lg:text-6xl 2xl:text-7xl mb-12">
          {dict.geography}
        </h2>

        {/* Map Image */}
        <div className="w-full aspect-[16/9] relative my-12 rounded-lg overflow-hidden shadow-2xl">
          <svg
            viewBox="0 0 800 450"
            className="w-full bg-[#dbeef1]"
            role="img"
            aria-label={dict.mapLabels.join(" · ")}
          >
            <g fill="#99bda5" stroke="#397463" strokeWidth="2">
              <path d="M226 216L264 181 254 157 302 141 333 82 386 76 411 48 460 72 495 121 539 145 546 176 580 202 552 226 520 216 461 241 401 217 375 232 297 205Z" />
              <path
                fill="#e6cd95"
                d="M226 216L297 205 375 232 401 217 461 241 520 216 552 226 535 279 508 284 490 327 425 347 392 384 336 369 302 312 282 305 272 267 238 259Z"
              />
              <path d="M166 146l24-34 29 7-13 39-27 7z M602 258l25-25 33 12-9 21-34 15z M540 354l32-32 21 6-13 31-27 11z M203 299l20-19 15 32-17 12z" />
            </g>
            <path
              d="M363 247Q349 289 366 308T357 375 M436 254Q468 263 459 287T482 329"
              fill="none"
              stroke="#23759a"
              strokeWidth="5"
            />
            <g fill="#183945" textAnchor="middle">
              {[
                [125, 224, 20],
                [400, 128, 28],
                [400, 178, 21],
                [401, 276, 21],
                [321, 304, 16],
                [493, 302, 16],
                [733, 49, 16],
                [400, 426, 16],
              ].map(([x, y, size], i) => (
                <text
                  key={i}
                  x={x}
                  y={y}
                  fontSize={size}
                  fontWeight={i === 1 ? 700 : 500}
                >
                  {dict.mapLabels[i]}
                </text>
              ))}
            </g>
            <path fill="#183945" d="M733 56l-10 34 10-7 10 7z" />
          </svg>
        </div>

        <p className="text-2xl md:text-xl xl:text-2xl leading-relaxed">
          {dict.geographyText}
        </p>
      </section>

      {/* Политическое устройство Section */}
      <section className="container mx-auto px-6 md:px-10 xl:px-20 py-16">
        <h2 className="font-serif text-5xl md:text-5xl lg:text-6xl 2xl:text-7xl mb-12">
          {dict.politicalStructure}
        </h2>

        <div className="space-y-8 text-2xl md:text-xl xl:text-2xl leading-relaxed text-center mb-16">
          <p>{dict.politicalStructureText1}</p>
          <p>{dict.politicalStructureText2}</p>
        </div>

        {/* Leaders Section */}
        <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
          {/* Tina Wilson */}
          <div className="flex flex-col items-center">
            <div className="w-full aspect-square relative rounded-lg overflow-hidden shadow-xl mb-8">
              <Image
                unoptimized={!!images?.tinaWilson?.image}
                src={images?.tinaWilson?.image ?? "/portraits/f-10.jpg"}
                alt={dict.leaders.tinaWilson}
                fill
                className="object-cover"
              />
            </div>
            <h3 className="text-3xl md:text-4xl font-semibold mb-2">
              {dict.leaders.tinaWilson}
            </h3>
            <p className="text-2xl md:text-xl xl:text-2xl text-gray-600">
              {dict.leaders.tinaWilsonTitle}
            </p>
          </div>

          {/* Kim Evans */}
          <div className="flex flex-col items-center">
            <div className="w-full aspect-square relative rounded-lg overflow-hidden shadow-xl mb-8">
              <Image
                unoptimized={!!images?.kimEvans?.image}
                src={images?.kimEvans?.image ?? "/portraits/m-11.jpg"}
                alt={dict.leaders.kimEvans}
                fill
                className="object-cover"
              />
            </div>
            <h3 className="text-3xl md:text-4xl font-semibold mb-2">
              {dict.leaders.kimEvans}
            </h3>
            <p className="text-2xl md:text-xl xl:text-2xl text-gray-600">
              {dict.leaders.kimEvansTitle}
            </p>
          </div>
        </div>
      </section>

      {paragraphs.length > 0 && (
        <section className="container mx-auto px-6 md:px-10 xl:px-20 py-8 space-y-6 text-xl leading-relaxed">
          {paragraphs.map((text, i) => (
            <p key={i} className="whitespace-pre-line">
              {text}
            </p>
          ))}
        </section>
      )}
      {gallery.length > 0 && (
        <section className="container mx-auto px-6 md:px-10 xl:px-20 py-8 grid gap-8 sm:grid-cols-2">
          {gallery.map(({ src, caption }, i) => (
            <figure key={i}>
              <Image
                unoptimized
                className="w-full rounded-xl object-contain max-h-96"
                src={src}
                alt={caption}
                width={960}
                height={540}
              />
              <figcaption className="mt-2 text-base">{caption}</figcaption>
            </figure>
          ))}
        </section>
      )}
      {/* Bottom spacing */}
      <div className="h-24"></div>
    </div>
  );
}
