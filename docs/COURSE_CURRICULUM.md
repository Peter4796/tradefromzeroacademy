# Course curriculum (provisional)

Source of truth in code: `src/content/course.ts`. **Subject to founder review. Not approved.**

| # | Module |
|---|---|
| 1 | Financial market foundations |
| 2 | Trading instruments and execution |
| 3 | Trading mathematics and risk management |
| 4 | Chart literacy |
| 5 | Market structure |
| 6 | Market microstructure |
| 7 | Institutional execution |
| 8 | ICT and Smart Money Concepts (critical examination of assumptions) |
| 9 | Macroeconomics |
| 10 | Gold trading specialization |
| 11 | Strategy development and validation |
| 12 | Trading psychology and independent development |

An optional prop-firm elective may follow later.

**Status:** overview page only. No lessons exist. Price is not set and purchasing is inactive.


## Lesson structure (P2, provisional)

The 12 modules are retained. Lesson-level structure is now in `src/content/curriculum.ts`: 44 lessons with unique IDs (for example `M03-L02`), objectives, a practical exercise, a study-time estimate, an assessment method, and prerequisites that must come earlier in the sequence. Assessment methods include quiz, worked calculation, journal entry, written reflection, simulator task and case analysis.

These lesson outlines are **proposals for founder review**. No lesson content has been written or approved. Premium pricing is undecided.

Coverage requested by the founder and reflected in the outlines: exchanges, OTC markets and dealers; market makers; bid and ask; order types; costs; broker execution conflicts; order books; aggressive and passive orders; cancellations; price impact; institutional constraints; retail advantages and disadvantages; gold futures against CFDs; probability, expectancy and drawdown; hypotheses and falsifiability; backtesting and forward testing; costs and statistical uncertainty; psychology; a journal from the start; early risk management. ICT and Smart Money Concepts are examined critically in Module 8. Each claim separates observable behaviour from claims about intent, which cannot be verified from price data alone. The prop-firm elective sits outside the core.

Tests in `src/lib/content/content.test.ts` enforce the sequencing rules above.
