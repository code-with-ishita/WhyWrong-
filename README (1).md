# WhyWrong

**A red cross says an answer is wrong. WhyWrong finds out why.**

WhyWrong works out the wrong rule behind a child's wrong answers, predicts the next mistake, and suggests how to teach it. It can also sort a whole class by the kind of help each child needs.

Track: **AI + Education**

![WhyWrong predicts a child's exact wrong answer](screenshot.png)

## The problem

In rural India, only 33.7% of Class 3 children could do a basic subtraction in 2024 ([ASER 2024, reported by ThePrint](https://theprint.in/india/education/govt-schools-in-rural-india-outperform-private-in-bouncing-back-from-covid-19-learning-loss/2467287)).

A wrong answer is often not a guess. Research on thousands of students found that many follow a wrong rule consistently ([Brown and VanLehn](https://www.taylorfrancis.com/chapters/edit/10.4324/9781003046585-9/towards-generative-theory-bugs-john-seely-brown-kurt-vanlehn)). For example, a child who writes 503 − 268 = 335 may be turning the 0 into 9 without reducing the 5. More practice does not help if the child keeps practising the wrong rule, and a teacher with a large class has little time to study each answer.

**Who it is for:** primary teachers, tutors, volunteers and parents.

## What it does

**One child**
1. The AI chooses a question, reads the answer, and updates its belief in each possible reason.
2. When it is at least 90% sure, it names the wrong rule.
3. It then **predicts the child's exact wrong answer** to a new question, so the teacher can see whether the diagnosis is right.
4. It gives a teaching tip and practice questions that target the mistake.

**Whole class**
Type or paste answers to an 8-question worksheet. WhyWrong groups the children by the reason for their mistakes.

![A class grouped by the reason for their mistakes](screenshot-class.png)

Topics: subtraction, adding fractions, and comparing decimals, with 17 wrong rules in total. If the answers match no known rule, it says so.

## How the AI works

![Diagram of how the AI works](architecture.png)

- **Student model.** Each wrong rule is a small program that produces the exact answer that rule gives.
- **Bayesian inference.** After each answer, the AI updates the probability of every rule, allowing for careless errors.
- **Active learning.** It asks the question expected to reduce its uncertainty most.
- **Learning from the class.** The EM algorithm learns, without labels, how common each mistake is in that class and how careless the answers are. It uses this to judge unclear cases.

There is no chatbot, server or outside AI service. Each result can be traced to the answers behind it.

## Results on simulated children

Correct diagnosis, with 10% careless errors:

| Topic | After 6 AI-chosen questions | After 6 random questions |
|---|---|---|
| Subtraction | 99.6% | 81.9% |
| Adding fractions | 98.1% | 95.5% |
| Comparing decimals | 91.7% | 81.3% |

Correct diagnosis from the class worksheet, with 15% careless errors:

| Topic | Each child alone | Learning from the class |
|---|---|---|
| Subtraction | 96.1% | 99.5% |
| Adding fractions | 96.2% | 99.4% |
| Comparing decimals | 83.4% | 90.6% |

These children were simulated using the same rules the AI knows, so real accuracy will be lower. Run `npm run benchmark` to repeat the test.

## Run it

Nothing to install. Click **Code > Download ZIP**, unzip, and open `index.html` in a modern browser.

Tests (Node.js 18 or newer): `npm test`

| File | Purpose |
|---|---|
| `engine.js` | The wrong rules and the AI |
| `app.js`, `index.html`, `style.css` | The page |
| `engine.test.js` | 10 automated tests |
| `benchmark.js` | The simulated-children test |

## Limits

- It has not been tested with real children yet. That is the next step.
- It looks for one wrong rule at a time and covers three topics.
- It supports a teacher's judgement and does not replace it.

## Credits

The idea of describing mistakes as faulty procedures comes from Brown and Burton, [Diagnostic Models for Procedural Bugs in Basic Mathematical Skills](https://doi.org/10.1207/s15516709cog0202_4) (1978). WhyWrong adds questions chosen by the AI, a visible prediction test, and class-level learning in one browser tool.

Font: Andika by SIL International, SIL Open Font License (`andika-LICENSE.txt`).

Built with help from Claude (Anthropic) for planning, code and writing.
