"use client";

import { useId, useState } from "react";

export interface QuizQuestion {
  prompt: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  explanation: string;
}

/**
 * A short knowledge check. Answers are held in the page only and are never sent anywhere.
 * Each question reveals its explanation after an answer is chosen.
 */
export function Quiz({ title = "Knowledge check", questions }: { title?: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const baseId = useId();
  const answered = picked.filter((p) => p !== null).length;
  const correct = picked.filter((p, i) => p !== null && p === questions[i].answer).length;

  return (
    <section aria-labelledby={`${baseId}-title`} className="not-prose my-10 rounded-lg border border-ivory-300 bg-ivory-50 p-6">
      <h2 id={`${baseId}-title`} className="font-serif text-xl text-navy-950">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">Answers are not saved. Reload to try again.</p>
      <ol className="mt-6 space-y-8">
        {questions.map((q, qi) => {
          const name = `${baseId}-q${qi}`;
          const choice = picked[qi];
          return (
            <li key={name}>
              <fieldset>
                <legend className="font-medium text-navy-950">
                  {qi + 1}. {q.prompt}
                </legend>
                <div className="mt-3 space-y-2">
                  {q.options.map((opt, oi) => (
                    <label key={opt} className="flex cursor-pointer items-start gap-3 rounded-md border border-ivory-300 bg-white px-4 py-3 text-sm text-navy-950 has-[:checked]:border-gold-700">
                      <input
                        type="radio"
                        name={name}
                        value={oi}
                        checked={choice === oi}
                        onChange={() => setPicked((prev) => prev.map((v, i) => (i === qi ? oi : v)))}
                        className="mt-1 accent-navy-900"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {choice !== null && (
                <p role="status" className="mt-3 text-sm text-slate-700">
                  <strong className={choice === q.answer ? "text-positive" : "text-negative"}>
                    {choice === q.answer ? "Correct. " : "Not quite. "}
                  </strong>
                  {q.explanation}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-8 text-sm font-medium text-navy-950" aria-live="polite">
        {answered === questions.length ? `Score: ${correct} of ${questions.length}.` : `${answered} of ${questions.length} answered.`}
      </p>
    </section>
  );
}
