/**
 * Depth sections for the 2026 "what is trending and what it actually means"
 * article set. Each slug is authored here so the seed stays re-runnable.
 */

module.exports = {
  'why-rust-is-winning-over-systems-teams': [
    [
      'The cost of a memory bug is no longer theoretical',
      'A single use-after-free in a network parser can become a remote code execution bug, and the fix usually arrives after an incident report. Teams that maintain C and C++ services have learned to budget for that risk with fuzzing, sanitizers and long review cycles. Rust moves the same class of bug to the compiler. The borrow checker rejects code where a reference could outlive its data, and the error appears on the pull request rather than in a production log. That shift does not remove testing, but it changes what testing is for: verifying behaviour rather than hunting memory corruption.',
    ],
    [
      'Performance is only half the story',
      'Engineers often notice Rust first for speed, then stay for predictability. There is no garbage collector pause during a request, no background thread waking up to reclaim memory and no invisible allocation on a hot path. When a service runs near its latency budget, that predictability matters more than a benchmark average. Async Rust adds another advantage: thousands of connections can be served on a handful of threads, so a machine does more work before the operations team needs to scale it.',
    ],
    [
      'Where the migration actually starts',
      'Nobody rewrites a mature platform in Rust in one quarter. Successful teams start at the boundary: a new parser, a proxy sidecar, a command-line tool or a single hot endpoint. Those components have clear inputs and outputs, so they can be replaced behind an interface without touching the rest of the system. The team learns the language on a small surface, builds shared libraries, and only then considers deeper changes. Starting with the most critical service is the classic way to make a migration expensive and political.',
    ],
    [
      'The honest downsides',
      'Rust is not free. Compile times for large crates are longer than developers expect, error messages can be verbose, and the borrow checker takes time to internalise. Some ecosystems are still younger than their Java or Python equivalents, so you may write a small wrapper yourself. Hiring is different too: the pool is smaller, though developers who know Rust usually know another systems language. Teams that plan for those costs get good results; teams that treat Rust as a syntax swap do not.',
    ],
    [
      'What to learn first',
      'Start with ownership and borrowing, because every other concept builds on them. Then learn enums and pattern matching, which replace most of the ad-hoc state handling you may be used to. Result and the question-mark operator come next, followed by traits and generics. Only then move to threads and async. This order is why our Rust course begins with ownership rather than syntax trivia, and why each lesson ends with a small practice task instead of a long lecture.',
    ],
    [
      'The decision rule',
      'Choose Rust when a bug in memory or concurrency would be expensive, when latency must be predictable, or when you want a small dependency surface in production. Choose a simpler language when the work is mostly glue code, when the team needs to ship in days, or when the bottleneck is a database rather than the application. The technology is a tool, not a badge. The teams winning with Rust are the ones that applied it where the trade-off was already clear.',
    ],
  ],
  'ai-agents-in-production-what-actually-changed': [
    [
      'From demo to dependency',
      'A language model that answers a question in a chat window is a novelty; the same model calling your order API is now part of your system. That transition changes the engineering problem entirely. The demo assumes the model behaves, while production assumes it will misread a tool description, call the wrong endpoint or repeat a failed step forever. Teams shipping agents in 2026 spend more time on constraints, timeouts and audit logs than on prompt wording. The interesting work moved from the model to the boundary around it.',
    ],
    [
      'Tools are contracts, not magic',
      'An agent is only as reliable as the tools you expose. Each tool needs a narrow purpose, a typed input, a clear description of when to use it and an error message the model can act on. A single do_everything function invites wrong calls; ten well-named functions with small inputs are easier to reason about. Treat the tool layer like a public API: version it, log every call and add rate limits. Without that discipline, an agent becomes a privileged user with no review trail.',
    ],
    [
      'Determinism where it matters',
      'The useful pattern is not "let the model decide everything". It is a workflow with deterministic steps and a model at the points that need judgement. Validate inputs with a schema, let the model choose between a small set of actions, then check the result with code before committing it. If the check fails, give the model the failure and let it retry once or twice. This bounded loop produces systems that fail predictably instead of wandering through an open-ended conversation.',
    ],
    [
      'Cost and latency are design inputs',
      'Agent loops are chatty. A single user request can trigger several model calls, tool calls and retries, so both latency and spend multiply. Cache repeated lookups, keep context small, and stop the loop as soon as the goal is met. Give the user progress updates during long runs, because silence feels like a hang. Teams that instrument token use per workflow find surprising savings from removing one redundant reflection step.',
    ],
    [
      'Security needs a new checklist',
      'Prompt injection is not a theoretical risk once an agent can read email, tickets or web pages. Untrusted content must never be able to trigger a privileged tool directly. Separate instructions from data, require confirmation for destructive actions, and give the agent the minimum credentials it needs. Log the full trace of decisions and tool calls so an incident can be reconstructed. These are the same principles we use in backend security, applied to a new kind of caller.',
    ],
    [
      'How to start safely',
      'Pick a task with low blast radius and a clear success check, such as summarising support tickets into structured fields. Add a human review step, measure accuracy over a week, and only widen the scope when the failure mode is understood. Agents are excellent at reducing repetitive reading and drafting, and poor at being the final authority on money, access or deletion. Build for that distinction from the first commit.',
    ],
  ],
  'webassembly-beyond-the-browser': [
    [
      'A portable target, not just a web feature',
      'WebAssembly began as a way to run compiled code in a browser, but it is now a portable binary format that runs in servers, edge functions, command-line tools and embedded runtimes. The promise is not that every program should be compiled to it; it is that a module can be distributed once and executed in several environments with a small, well-defined sandbox. That makes it attractive for plugins, untrusted extensions and code that must behave identically across machines.',
    ],
    [
      'Why plugins are the killer use case',
      'A plugin system usually forces a choice between dynamic libraries, which are powerful but can crash the host, and a scripting language, which is safe but slow and alien to your contributors. WebAssembly sits between them: the module cannot reach your process memory, and it runs close to native speed for compute-heavy work. Host functions define exactly what the module may do, so a plugin that formats images never needs access to your database. That boundary is easy to explain and easy to audit.',
    ],
    [
      'The host defines the world',
      'A WebAssembly module starts with almost no abilities. It gets memory and computation; file access, network calls and clocks arrive only as functions the host chooses to import. This is a useful inversion of the usual permission model. Instead of trying to restrict a program after the fact, you grant the exact capabilities it needs at load time. When the plugin is updated, the same capability list still applies, so an update cannot silently expand its reach.',
    ],
    [
      'Cold starts and size',
      'A module is small to download but still needs validation, instantiation and sometimes a just-in-time compilation step. In a browser that is usually fine; in a short-lived serverless function it can dominate the response time. Runtimes now cache compiled modules, and pre-initialisation helps, but you should measure rather than assume. For tiny functions, a plain language runtime is often simpler. WebAssembly shines when the work is substantial enough to amortise startup or when the sandbox is the reason you are using it.',
    ],
    [
      'Language support is good enough for real work',
      'Rust, C, C++ and AssemblyScript all have mature toolchains, and several managed languages can target WebAssembly with varying trade-offs. Rust is particularly common because its lack of a garbage collector keeps modules small and predictable. The tooling story has improved too: component models aim to let modules written in different languages exchange structured types rather than raw memory. That is early but promising for teams building a plugin ecosystem.',
    ],
    [
      'A sensible adoption path',
      'Start with one function that is expensive, self-contained and risky to run in-process, such as image resizing or a user-supplied filter. Wrap it behind an internal API so the rest of your system does not know it is WebAssembly. Measure latency, memory and deployment complexity against the native version. If the sandbox and portability are worth the overhead, expand. If they are not, you learned that quickly without a rewrite.',
    ],
  ],
  'local-first-apps-are-back': [
    [
      'Why the cloud-only assumption is being questioned',
      'For a decade the default was to keep all state on a server and treat the browser as a thin view. That made collaboration easy and backups somebody else\'s problem, but it also made every interaction depend on network quality. Users now expect an editor, a task list or a notes app to open on a plane, respond instantly and reconcile later. Local-first software takes that expectation seriously: the device holds a real copy of the data, and the server becomes a sync and coordination service rather than the only source of truth.',
    ],
    [
      'Conflict resolution is the real work',
      'Once two devices can edit the same record offline, conflicts are inevitable. A last-write-wins rule is simple and destructive. Better approaches keep enough history to merge changes, use CRDTs for structured data such as text and lists, or surface conflicts to the user with a clear comparison. The right choice depends on the data: a counter can merge mathematically, a calendar event needs human judgement, and a document often benefits from a CRDT. Design this before choosing a database.',
    ],
    [
      'Storage on the client is now practical',
      'IndexedDB in the browser and SQLite on mobile give applications durable local storage with transactions. WebAssembly has also made it possible to run the same database engine on several platforms, so the sync logic can be shared rather than reimplemented three times. The constraint is not storage capacity any more; it is migration. A local schema must evolve carefully because you cannot assume every device is online when the update ships.',
    ],
    [
      'Sync is a product decision',
      'Instant local writes change what the user sees. A save indicator becomes a sync indicator, and the app must explain what happens when a device has been offline for a week. Good local-first products make state visible: saved on this device, syncing, synced, or needs attention. That language builds trust. Hiding sync behind a spinner invites people to make conflicting edits because they cannot tell whether their work is safe.',
    ],
    [
      'Encryption and key management get harder',
      'If the server never sees readable data, key recovery becomes a product problem rather than an operations task. End-to-end encryption protects users but means a lost device with no backup is a lost account. Recovery phrases, local key escrow and verified devices are all trade-offs, not details. Decide the threat model early: protecting against a curious provider is different from protecting against a stolen laptop.',
    ],
    [
      'When to stay cloud-only',
      'Local-first adds real complexity. If the data is small, rarely edited and inherently shared, a cloud-only app is simpler and safer to operate. If users are always online and multiplayer coordination is the core value, a server-authoritative model avoids a category of merge bugs. Choose local-first when offline use, latency and user ownership are part of the promise, and be honest about the engineering budget it requires.',
    ],
  ],
  'the-developer-portfolio-nobody-hates': [
    [
      'The portfolio as evidence, not decoration',
      'Hiring teams do not need another gradient hero section. They need evidence that you can solve problems: a short explanation of the trade-offs, a repository with readable commits and a running demo that works. A portfolio is closer to an engineering log than a marketing site. The strongest examples show a messy real problem, the constraints, the solution and what you would change next time. That is far more persuasive than a list of technologies.',
    ],
    [
      'Three projects beat twelve tutorials',
      'A tutorial project proves you can follow instructions. An original project proves you can make decisions. Three substantial projects are enough if each demonstrates a different capability: one full-stack product with authentication and payments, one systems or data project with performance constraints, and one small tool that solves a problem you personally had. Write a page for each with the architecture, the hardest bug and the test strategy. Depth is memorable; quantity is not.',
    ],
    [
      'Write for the person reviewing at 11pm',
      'A recruiter may spend two minutes on your site and an engineer may open one repository. Put the outcome at the top: what it does, who used it and what changed because of it. Make the README short and accurate, with setup steps that actually work. Link a live demo if you have one, and accept that some projects are better shown as a recorded walkthrough. Respect the reader\'s time and they will look deeper.',
    ],
    [
      'Show how you work',
      'Commit history, issue discussions and tests reveal more than a polished final screenshot. Keep commits focused, write messages that explain why, and leave one thoughtful code review on someone else\'s project. A short postmortem of a production bug you caused is a stronger signal than another perfect green scoreboard. Teams hire for judgement under constraints, and those artefacts show judgement better than any badge.',
    ],
    [
      'Accessibility and performance are part of the work',
      'A portfolio that fails on a phone contradicts the claim that you build for users. Use semantic markup, real alt text, readable contrast and a layout that works at 360 pixels. Keep the bundle small, lazy-load heavy media and make navigation obvious without JavaScript. These are not extra credits; they are the same standards a reviewer will expect on the job. Running a quick audit before publishing is a habit worth keeping.',
    ],
    [
      'Keep it maintained',
      'An abandoned portfolio with broken links says more than none. Schedule a quarterly pass: check the demo, update dependencies, fix broken images and remove work you no longer want to defend. Add one short note about what you are learning now, because a growth trajectory is more interesting than a frozen snapshot. The goal is not a perfect site; it is a truthful, current record of what you can do.',
    ],
  ],
};
