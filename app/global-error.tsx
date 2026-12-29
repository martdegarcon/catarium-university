"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="ru">
      <body>
        <h1>Не удалось открыть страницу</h1>
        <button onClick={reset}>Повторить</button>
      </body>
    </html>
  );
}
