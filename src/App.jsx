import Pipeline from "./Pipeline.jsx";
import { STEPS } from "./pipeline.js";

const MAIL = "mailto:dhruvpaleja19@gmail.com?subject=AI%20Automation%20Engineer%2C%20Marketing%20%26%20Growth%20(Contract)";
const JOB = "https://jobs.ashbyhq.com/wynd-labs/7e121c07-6958-489e-8bae-9ba23937a530";
const SRC = "https://github.com/dhruvpaleja/wynd-by-dhruv/blob/main";
const MAX = Math.max(...STEPS.map((s) => s.manual));
const total = (k) => STEPS.reduce((a, s) => a + s[k], 0) / 60;

const POST = [
  ["“Map how a blog post gets made today, from idea to publication; time each step; and set a baseline we can measure against.”", "The ledger above is that map with my guesses filled in, adding up to the ten hours in your post. Week one swaps every guess for a stopwatch number from your team, so the two-hour target is measured, not assumed."],
  ["“…fact and link checks, SEO metadata, formatting and publishing to our CMS, with a human edit and approval step before anything goes live.”", <>Every number in a draft must match a fact on the source sheet, and every link gets checked. Either one failing locks the publish button. A person can override, but only by writing a reason, which goes in the log. Editing after approval clears the approval. <a href={`${SRC}/src/pipeline.js`}>pipeline.js</a></>],
  ["“Encode our brand voice into reusable prompts, style guides and examples so drafts need light edits, not rewrites.”", "The banned-word list and sentence limit here are the part of a style guide a machine can enforce. The rest (examples, tone, what Grass never says) goes in the drafting prompt, and the same rules grade its output before a person sees it."],
  ["“Turn each published post into on-brand drafts for X, LinkedIn and our community channels.”", "The thread, LinkedIn post and Discord announcement are built from the same draft, so fixing a number once fixes it everywhere. X posts are measured against 280 characters and the link goes in the last one. They’re queued as drafts for a person to post."],
  ["“Document every workflow and run a handoff so the team can operate and adjust it after you leave.”", <>Each step is a plain function with tests (nine, covering the gate, overrides, fixes and the 280 limit), so the team can change a rule and see what breaks. <a href={`${SRC}/test/pipeline.test.js`}>pipeline.test.js</a></>],
];

export default function App() {
  return (
    <div className="min-h-screen">
      <div className="bg-ink px-5 py-2 text-center text-[12.5px] text-paper/90">Concept by Dhruv Paleja · not Grass’s or Wynd Labs’ official site</div>
      <header className="mx-auto flex max-w-[1280px] items-center justify-between px-5 py-5 sm:px-8">
        <span className="text-[15px] font-semibold">Dhruv Paleja</span>
        <a className="text-[15px] underline underline-offset-4" href={MAIL}>dhruvpaleja19@gmail.com</a>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <section className="grid gap-8 pb-10 pt-4 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:pt-8">
          <h1 className="disp text-[42px] sm:text-[64px]">Ten hours to two, with a person still pressing publish.</h1>
          <p className="max-w-[52ch] text-[17px] leading-relaxed text-mute">
            Your AI Automation Engineer post asks for a rebuilt blog-to-social pipeline. This is a working slice of it, run on a short post about Grass Points. The draft has a wrong number, a dead link and two voice slips. Fix them, approve, publish.
          </p>
        </section>

        <Pipeline />

        <section className="mt-16 border-t border-line py-14">
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="disp text-[30px] sm:text-[38px]">Where the hours go</h2>
              <p className="mt-4 max-w-[44ch] text-[15.5px] leading-relaxed text-mute">
                {total("manual")} hours by hand, about {total("auto")} with the pipeline. The by-hand minutes are my estimate until week one’s timings replace them. Editing and approval barely shrink, on purpose.
              </p>
            </div>
            <table className="w-full text-[14px]">
              <caption className="sr-only">Minutes per step, by hand and with the pipeline</caption>
              <thead><tr className="text-left text-[12.5px] text-mute"><th className="pb-2 font-normal">Step</th><th className="pb-2 font-normal">By hand vs pipeline (minutes)</th><th className="hidden pb-2 font-normal md:table-cell">Who does it after</th></tr></thead>
              <tbody>
                {STEPS.map((s) => (
                  <tr key={s.step} className="border-t border-line align-middle">
                    <td className="py-2.5 pr-4 font-semibold">{s.step}</td>
                    <td className="w-[45%] py-2.5 pr-4">
                      <div className="relative h-5 bg-field" style={{ width: `${(s.manual / MAX) * 100}%` }}>
                        <div className="absolute inset-y-0 left-0 bg-moss" style={{ width: `${(s.auto / s.manual) * 100}%` }} />
                      </div>
                      <span className="mt-0.5 block text-[12px] text-mute">{s.manual} → {s.auto}</span>
                    </td>
                    <td className="hidden py-2.5 text-mute md:table-cell">{s.who}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="border-t border-line py-14">
          <h2 className="disp text-[30px] sm:text-[38px]">Your post, line by line</h2>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {POST.map(([q, a], i) => (
              <div key={i} className="grid gap-3 py-6 md:grid-cols-2 md:gap-10">
                <p className="text-[16.5px] font-semibold leading-snug">{q}</p>
                <p className="text-[15.5px] leading-relaxed text-mute [&_a]:underline [&_a]:underline-offset-4">{a}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-[80ch] text-[15px] leading-relaxed text-mute">
            In the real build the drafting step calls an LLM with a structured output (title, sections, the fact IDs each sentence relies on), the link check sends real requests, and publishing goes through your CMS’s API, with retries and rate limits handled. Running it here would need keys, so this page uses a fixed sample and a link table instead; every check and the approval gate are the real code.
          </p>
        </section>

        <section className="grid gap-10 border-t border-line py-14 md:grid-cols-2">
          <div>
            <h2 className="disp text-[30px] sm:text-[38px]">About me</h2>
            <p className="mt-5 max-w-[58ch] text-[16px] leading-relaxed text-mute">
              I’m Dhruv, 20, from Mumbai, studying for a B.Tech in AI. I’ve written TypeScript and Node for five years. At Soul Yatri, which I co-founded, I built the NestJS backend, a WhatsApp Business API integration and an MCP server, and I run our content, community and YouTube. I’ve done SEO hands-on for four years. I’m remote in India, any hours, fine with a fixed contract, and I can start immediately.
            </p>
          </div>
          <div>
            <h2 className="disp text-[30px] sm:text-[38px]">The role</h2>
            <p className="mt-5 text-[16px]"><a className="underline underline-offset-4" href={JOB}>AI Automation Engineer, Marketing &amp; Growth (Contract), Wynd Labs, remote</a></p>
            <a className="mt-6 inline-block bg-ink px-5 py-3 font-semibold text-paper hover:bg-moss" href={MAIL}>Email me about the role</a>
            <p className="mt-5 text-[14px] text-mute">Source and tests: <a className="underline underline-offset-4" href="https://github.com/dhruvpaleja/wynd-by-dhruv">github.com/dhruvpaleja/wynd-by-dhruv</a></p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper">
        <p className="mx-auto max-w-[1280px] px-5 py-8 text-[13.5px] leading-relaxed text-mute sm:px-8">
          Unsolicited concept by Dhruv Paleja, not affiliated with Grass, the Grass Foundation or Wynd Labs. The sample post is mine, written from facts on grass.io; the link statuses are a fixed table. Nothing you type here is stored or sent.
        </p>
      </footer>
    </div>
  );
}
