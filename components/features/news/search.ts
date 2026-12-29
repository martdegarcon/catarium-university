type TextFields = {
  title: string;
  content: string;
  author?: string | null;
};
const fold = (s: string) =>
  s.toLowerCase().replaceAll("ё", "е").normalize("NFC");
const words = (s: string) => s.match(/[\p{L}\p{N}]+/gu) ?? [];

// Inflection only. Keep word order and never expand the query by topic.
function stem(word: string) {
  if (/^[а-я]+$/.test(word)) {
    if (word.length < 4) return word;
    const base = word.replace(
      /(?:иями|ями|ами|ого|его|ому|ему|ыми|ими|иям|иях|ией|ия|ию|ии|ие|ий|ая|яя|ое|ее|ую|юю|ой|ей|ях|ах|ам|ям|ов|ев|ом|ем|ою|ею|ым|им|ых|их|ые|а|я|ы|и|у|ю|е|о|ь|й)$/u,
      "",
    );
    return base.length >= 3 ? base : word;
  }
  if (/^[a-z]{4,}$/.test(word)) {
    if (word.endsWith("ies") && word.length > 5) return word.slice(0, -3) + "y";
    if (/(ches|shes|xes|sses)$/.test(word)) return word.slice(0, -2);
    if (!/(ss|us|is)$/.test(word)) return word.replace(/s$/, "");
  }
  return word;
}
export function publicationSearch(input: string) {
  const query = fold(input.trim().replace(/\s+/g, " "));
  if (!query) return () => true;
  const tokens = words(query).map(stem);
  const literal = !tokens.length || /\p{Script=Han}/u.test(query);
  return (item: TextFields) =>
    [item.title, item.content, item.author].some((value) => {
      if (!value) return false;
      const field = fold(value);
      if (literal) return field.includes(query);
      const terms = words(field);
      return terms.some(
        (_, i) =>
          i + tokens.length <= terms.length &&
          tokens.every((t, j) => stem(terms[i + j]) === t),
      );
    });
}
