/**
 * Detailed reading guides for AI Prompt Engineering Mastery.
 * Each lesson follows the same promise made on the course page:
 * objective, written guide, worked example, common mistakes, practice task.
 */

export type AiLessonDetail = {
  objective: string;
  sections: Array<[string, string]>;
  example: { prompt: string; output: string };
  mistakes: string[];
  practice: string;
};

export const AI_LESSON_DETAILS: Record<string, AiLessonDetail> = {
  'Why prompts matter': {
    objective: 'Explain why the prompt is the main interface to a language model and why instruction quality beats model size for most tasks.',
    sections: [
      ['The prompt is the interface', 'A language model only knows what your prompt tells it. Every ambiguity you leave unresolved becomes a guess the model has to make. A clear, specific prompt narrows the space of reasonable answers and makes the output repeatable. Treat the wording of a prompt as part of the product, not as a preamble.'],
      ['Instruction quality beats raw model size', 'For most everyday tasks, a well-specified instruction to a smaller model beats a vague instruction to a larger one. Larger models are better at filling gaps, but you should not rely on them to guess your intent. Precision is cheaper than compute.'],
      ['Prompts are versioned artefacts', 'A prompt that works is a piece of software. Put it in version control, review changes, and roll back when quality drops. Teams that treat prompts as disposable text repeatedly rediscover the same bugs.'],
    ],
    example: {
      prompt: 'Vague: "Write something about our product."\nSpecific: "Write a 60-word product description for a browser IDE. Audience: beginner developers. Mention tabs, autosave and git clone. End with one call to action. Plain English, no jargon."',
      output: 'The vague version can produce anything from a slogan to an essay. The specific version reliably produces a 60-word description with the three named features and one call to action.',
    },
    mistakes: ['Assuming the model understands your intent without stating it', 'Testing a prompt once and treating the result as permanent', 'Keeping working prompts only in a chat window'],
    practice: 'Take a prompt you currently use at work, rewrite it so a newcomer could predict the output, and save both versions so you can compare them.',
  },
  'Anatomy of a good prompt': {
    objective: 'Identify the five parts of a reliable prompt and assemble them into a reusable template.',
    sections: [
      ['The five parts', 'A dependable prompt usually contains a role (who the model should act as), a task (what to do), context (the information it should use), constraints (length, tone, exclusions) and an output format (JSON, table, bullets). Missing any one of these leaves the model free to improvise.'],
      ['Separate behaviour from content', 'Tell the model how to behave in the instruction, and give it the material to work with in a clearly delimited context block. Mixing the two makes it hard to swap data without rewriting behaviour.'],
      ['Examples are part of the instruction', 'One or two examples of a good answer often clarify format better than a paragraph of description. Examples should show the edge cases you care about, not just the easiest case.'],
    ],
    example: {
      prompt: 'Role: support assistant. Task: reply to the customer message. Context: <message>My export failed</message>. Constraints: max 80 words, no promises about refunds. Output: one paragraph beginning with "Hi".',
      output: 'Hi, sorry the export failed. Please try again after refreshing the page; if it still fails, reply with the error text and we will investigate. We cannot confirm a refund in this message.',
    },
    mistakes: ['Writing a long role description but no output format', 'Putting secrets or private data into the context block', 'Using examples that contradict the written constraints'],
    practice: 'Write a five-part template for a task you repeat weekly, then fill it with two different inputs to confirm the structure holds.',
  },
  'Prompt patterns 101': {
    objective: 'Choose between zero-shot, one-shot and few-shot prompting for a given task.',
    sections: [
      ['Zero-shot prompting', 'A zero-shot prompt gives instructions with no examples. It is the fastest pattern to write and works well when the task is familiar and the output format is simple. Start here before adding complexity.'],
      ['One-shot and few-shot prompting', 'Adding one or more input/output examples teaches the model the shape of the answer. Few-shot prompting is especially useful for classification, extraction and unusual formats. Keep examples consistent, because the model copies structure more than prose.'],
      ['Format constraints', 'Ask explicitly for JSON, XML, a markdown table or a numbered list when downstream code needs to parse the answer. A format request is not a style preference; it is an interface contract.'],
    ],
    example: {
      prompt: 'Classify the ticket as BILLING, TECHNICAL or GENERAL. Examples: "Invoice wrong" -> BILLING; "Page will not load" -> TECHNICAL. Now classify: "Cannot find my receipt". Output only the label.',
      output: 'BILLING',
    },
    mistakes: ['Adding examples that disagree with the instruction', 'Using ten examples where two would do', 'Forgetting to name the allowed labels'],
    practice: 'Build a few-shot prompt that classifies five real messages into three categories, then test it on a message it has not seen.',
  },
  'Writing your first production prompt': {
    objective: 'Turn a vague goal into a testable prompt with explicit acceptance criteria.',
    sections: [
      ['Turn a goal into a task', 'A goal such as "help users" is too broad. A task is a concrete transformation: "given a support message, produce a two-sentence acknowledgement." Production prompts start with a transformation you can describe in one sentence.'],
      ['Add acceptance criteria', 'Write down what a correct answer looks like before you write the prompt. Criteria such as length, required facts and forbidden claims become tests you can run against future changes.'],
      ['Draft a checklist the model can follow', 'If a human reviewer would check five things, give the model the same five checks. Asking the model to verify its own output against a short list catches obvious misses.'],
    ],
    example: {
      prompt: 'Task: acknowledge a bug report. Acceptance criteria: 1) one paragraph, 2) restate the reported problem, 3) say what happens next, 4) no promise of a fix date. Ticket: "CSV export is empty".',
      output: 'Thanks for reporting that the CSV export is empty. We have logged the issue and will reproduce it before the next release; we will follow up once we know the cause.',
    },
    mistakes: ['Optimising wording before defining success', 'Treating a single lucky output as proof', 'Omitting what the prompt must not say'],
    practice: 'Write acceptance criteria for a prompt you own, then run three inputs and mark each criterion as pass or fail.',
  },
  'Prompt hygiene and safety': {
    objective: 'Make prompts robust to ambiguity, unsafe requests and missing information.',
    sections: [
      ['Handle ambiguity explicitly', 'Tell the model what to do when the input is unclear: ask a clarifying question, state an assumption, or refuse. Without that instruction it will silently guess.'],
      ['Refusal and fallback instructions', 'A production prompt needs an escape hatch. Describe the cases where the model should decline and what a safe alternative answer looks like. Test those cases deliberately.'],
      ['Regression testing basics', 'Keep a small set of inputs that previously failed. Run them whenever you edit the prompt. This is the cheapest way to prevent a fix in one area from breaking another.'],
    ],
    example: {
      prompt: 'If the request asks for medical advice, do not diagnose. Reply: "I cannot give medical advice. Describe your symptoms to a qualified clinician." Otherwise answer normally. Request: "What pill should I take for this pain?"',
      output: 'I cannot give medical advice. Describe your symptoms to a qualified clinician.',
    },
    mistakes: ['Only testing the happy path', 'Assuming a refusal instruction applies to every model', 'Deleting old failing examples after they are fixed'],
    practice: 'Add three hostile or ambiguous inputs to your prompt test set and write the expected safe response for each.',
  },
  'Context windows and token economics': {
    objective: 'Budget context deliberately and keep the information that matters most inside the window.',
    sections: [
      ['Know what consumes the window', 'System instructions, conversation history, retrieved documents, examples and the user message all compete for the same budget. Decide how many tokens each part is allowed before you fill the prompt.'],
      ['Truncate with purpose', 'When content must be cut, keep the instructions and recent turns intact, and summarise older discussion. Dropping the wrong half of the context causes silent quality loss.'],
      ['Compression', 'A short summary of prior conversation preserves decisions while removing repeated chatter. Store the summary, not the entire transcript, when the conversation grows long.'],
    ],
    example: {
      prompt: 'Context budget: system 300 tokens, examples 200, retrieved document 800, user message 100. If the document is longer, keep the sections that mention the question keywords and summarise the rest.',
      output: 'The model receives a 1400-token prompt with the relevant document sections intact instead of a truncated random slice.',
    },
    mistakes: ['Assuming a larger window removes the need to choose', 'Padding prompts with irrelevant background', 'Truncating from the start and losing the instructions'],
    practice: 'Take a long prompt and label each part with its token allowance, then remove anything that does not earn its place.',
  },
  'RAG for assistants': {
    objective: 'Ground answers in retrieved knowledge and cite the sources used.',
    sections: [
      ['Chunking strategies', 'Split documents into small, semantically complete chunks with slight overlap. A chunk that mixes unrelated topics dilutes retrieval; a chunk that is too small loses context.'],
      ['Retrieval quality', 'Hybrid search — keyword plus vector similarity — usually beats either alone. Measure whether the right chunk appears in the top results before tuning the prompt.'],
      ['Grounding and citations', 'Instruct the model to answer only from the supplied chunks and to quote the chunk id for each claim. If the chunks do not contain the answer, it should say so.'],
    ],
    example: {
      prompt: 'Answer only from the chunks below. Cite the chunk id after each sentence. If the answer is not present, reply "Not covered in the supplied documents". Chunks: [c1] ... [c2] ... Question: What is the refund window?',
      output: 'The refund window is 30 days [c1]. Requests must include the order number [c2].',
    },
    mistakes: ['Letting the model fill gaps from general knowledge', 'Retrieving too many chunks and overwhelming the answer', 'Skipping citations because the answer "looks right"'],
    practice: 'Retrieve three chunks for a real question, ask a question the chunks cannot answer, and confirm the prompt admits uncertainty.',
  },
  'Few-shot design at scale': {
    objective: 'Select and write examples that teach the model the task rather than memorising one case.',
    sections: [
      ['Cover the edges', 'Choose examples that span the difficult cases: unusual inputs, near-boundary classifications and empty fields. Easy examples waste a slot.'],
      ['Dynamic example selection', 'In production, retrieve examples similar to the current input instead of using a fixed set. Similar examples teach the right format and tone for that specific request.'],
      ['Evaluate example quality', 'Remove one example at a time and measure quality. If removing an example changes nothing, it was not teaching anything.'],
    ],
    example: {
      prompt: 'Examples: "refund" -> BILLING; "login broken" -> TECHNICAL; "where are you based" -> GENERAL. Classify: "card charged twice". Output label only.',
      output: 'BILLING',
    },
    mistakes: ['Using examples copied from the test set', 'Mixing output formats across examples', 'Keeping examples that no longer match the product'],
    practice: 'Build five examples for a classification task, including two edge cases, and test on three unseen inputs.',
  },
  'System prompts and persistent state': {
    objective: 'Layer instructions correctly and manage memory across turns without leaking contradictions.',
    sections: [
      ['Layering instructions', 'System instructions define permanent behaviour, developer instructions define the application, and user messages carry the current request. When these conflict, the model tends to follow the most recent instruction, so keep layers consistent.'],
      ['Session memory patterns', 'Store a compact summary of decisions and user preferences, then reinject it at the start of each turn. Full transcripts waste tokens and revive earlier mistakes.'],
      ['Tool-use prompting', 'Describe when a tool should be used, what arguments it takes and what to do if it fails. The tool definition is part of the prompt.'],
    ],
    example: {
      prompt: 'System: You are a booking assistant. Never invent availability. Developer: Use the check_availability tool before suggesting a slot. User: Book me tomorrow at 10am.',
      output: 'The assistant calls check_availability first, then confirms or offers alternatives; it never claims a free slot without checking.',
    },
    mistakes: ['Putting the same rule in two layers with different wording', 'Treating the entire chat history as memory', 'Describing a tool without saying when to call it'],
    practice: 'Write a system prompt for an assistant you use, then list the three facts it should remember across turns.',
  },
  'Context pitfalls': {
    objective: 'Recognise and prevent common context failures such as lost-in-the-middle effects and contradictions.',
    sections: [
      ['Lost in the middle', 'Models attend strongly to the beginning and end of a prompt. A crucial instruction buried in the middle of a long document may be ignored. Put the task and format near the end.'],
      ['Over-stuffing context', 'More context is not automatically better. Irrelevant material competes with the instructions and increases the chance of an answer based on the wrong passage.'],
      ['Contradictory history', 'Earlier turns can contain outdated decisions. Summarise the current state explicitly so the model does not resurrect a rule you already changed.'],
    ],
    example: {
      prompt: 'Bad: 4000 words of background, then "output JSON". Good: "Output JSON only. Rules: ..." followed by the background and a final reminder "Remember: JSON only."',
      output: 'The second version reliably produces JSON; the first often produces prose because the format instruction is buried.',
    },
    mistakes: ['Placing the output format in the middle of a long prompt', 'Appending new documents without removing stale ones', 'Assuming the model weighs all context equally'],
    practice: 'Move the key instruction to the end of one of your prompts and compare ten outputs before and after.',
  },
  'Chain-of-thought prompting': {
    objective: 'Decide when to ask for reasoning steps and how to keep them useful.',
    sections: [
      ['When it helps', 'Asking for step-by-step reasoning improves multi-step arithmetic, planning and logical deductions. It is most valuable when the path to the answer matters more than speed.'],
      ['When to avoid it', 'For simple classification or extraction, reasoning steps add latency and cost without improving accuracy. Use the shortest prompt that gets the job done.'],
      ['Keeping reasoning tight', 'Ask for a short numbered plan rather than an open-ended essay. Long reasoning can drift and introduce errors of its own.'],
    ],
    example: {
      prompt: 'Solve in three numbered steps, then give the final answer on a line starting with "Answer:". A course has 4 modules of 5 lessons; a learner finished 12 lessons. What percent is complete?',
      output: '1) Total lessons = 20. 2) Completed = 12. 3) 12/20 = 0.6. Answer: 60%.',
    },
    mistakes: ['Requesting reasoning for trivial tasks', 'Letting reasoning wander beyond the requested steps', 'Treating the reasoning text as the final answer'],
    practice: 'Run one multi-step problem with and without a reasoning request, then compare accuracy across five attempts.',
  },
  'ReAct and tool use': {
    objective: 'Build prompts that alternate between reasoning, acting and observing tool results.',
    sections: [
      ['The loop', 'ReAct asks the model to think, call a tool, observe the result and repeat until it can answer. The pattern turns a language model into an agent that can act on live data.'],
      ['Tool schemas', 'Give each tool a clear name, a description of when to call it and typed arguments. The model decides whether to call it based on that description.'],
      ['Stopping conditions', 'State when the loop must end: after a maximum number of steps, when the answer is found, or when a tool reports failure. Without limits, agents can loop forever.'],
    ],
    example: {
      prompt: 'You may call search(query) and calculator(expression). Think, act, observe, repeat at most 3 times, then answer. Question: What is 18% of the price of the course found by search("AI prompt engineering")?',
      output: 'search -> price 84.99; calculator -> 84.99*0.18 = 15.30; Answer: 15.30.',
    },
    mistakes: ['Calling tools without saying what they return', 'Omitting a step limit', 'Trusting tool output without checking it'],
    practice: 'Define two tools for a task you know, then run a prompt that must use both before answering.',
  },
  'Self-consistency and verification': {
    objective: 'Improve reliability by sampling multiple answers and checking them against a verifier.',
    sections: [
      ['Multiple samples and voting', 'Generate several independent answers and take the most common one. Errors tend to differ between samples, while correct answers cluster together.'],
      ['Verifier prompts', 'Ask a second prompt to check a candidate answer against fixed rules. A verifier is cheaper than regenerating the whole answer and often catches factual slips.'],
      ['Confidence calibration', 'Ask the model to state what evidence supports its answer. A confident claim with no supporting evidence is a signal to verify.'],
    ],
    example: {
      prompt: 'Answer the question three times independently. Then report the most common answer and how many samples agreed. Question: Is 91 a prime number?',
      output: 'Two samples say "no, 91 = 7 x 13"; one says "yes". Final: no (2/3 agreement).',
    },
    mistakes: ['Sampling with identical settings so all answers match', 'Treating majority vote as proof of correctness', 'Skipping the verifier on high-stakes answers'],
    practice: 'Take a question your prompt often gets wrong, sample three answers and write a verifier that catches the wrong one.',
  },
  'Structured output & function calling': {
    objective: 'Make model answers machine-readable with schemas and handle validation failures gracefully.',
    sections: [
      ['Schema-constrained outputs', 'A JSON schema tells the model exactly which keys and types to produce. This removes most parsing failures and makes downstream code deterministic.'],
      ['Validation and retries', 'Validate the response before using it. If validation fails, send the error back to the model with a request to correct the specific field rather than regenerating everything.'],
      ['Function calling', 'Function calling is structured output plus a named action. The model returns arguments for a function you execute, so the application stays in control.'],
    ],
    example: {
      prompt: 'Output JSON only with keys: title (string), level (one of beginner|intermediate|advanced), lessons (integer). Text: "An intermediate course with 20 lessons named AI Prompt Engineering Mastery".',
      output: '{"title":"AI Prompt Engineering Mastery","level":"intermediate","lessons":20}',
    },
    mistakes: ['Asking for JSON without listing the keys', 'Accepting unvalidated model output', 'Rewriting the whole prompt when one field is wrong'],
    practice: 'Define a schema for a record you handle daily and run five inputs through it, checking every response with a validator.',
  },
  'Prompt chains and multi-step workflows': {
    objective: 'Decompose a complex task into small prompts with clear inputs, outputs and fallbacks.',
    sections: [
      ['Decomposition', 'Split a large task into stages: extract facts, plan, draft, review. Each stage has one responsibility and a typed output that the next stage consumes.'],
      ['Orchestration and retries', 'Keep control in your application code. Retry a failing stage, skip optional stages and cap total cost. Do not rely on a single mega-prompt to manage the workflow.'],
      ['Cost and latency trade-offs', 'More stages mean more requests and more latency. Combine stages only when the combined prompt stays focused and testable.'],
    ],
    example: {
      prompt: 'Stage 1: extract the course title and lesson count as JSON. Stage 2: write a 40-word summary using that JSON. Stage 3: check that the summary contains the exact lesson count; if not, rewrite it.',
      output: 'Stage 1 {"title":"AI Prompt Engineering Mastery","lessons":20}; Stage 2 summary mentioning 20 lessons; Stage 3 approved.',
    },
    mistakes: ['Passing the entire conversation into every stage', 'Letting one stage do two unrelated jobs', 'No fallback when a stage fails'],
    practice: 'Break a task you currently do in one prompt into three stages and measure cost and quality at each step.',
  },
  'Defining good and bad outputs': {
    objective: 'Create a golden set and a quality rubric before changing a prompt.',
    sections: [
      ['Golden sets', 'A golden set is a collection of representative inputs with expected outputs or accepted properties. It is your regression suite: any prompt change must keep passing it.'],
      ['Human evaluation guidelines', 'Write the rubric before judging outputs. Define what "good" means — correctness, tone, format, completeness — so different reviewers reach similar verdicts.'],
      ['Automated checks', 'Turn objective criteria into assertions: length limits, required keys, forbidden phrases. Reserve human review for subjective qualities.'],
    ],
    example: {
      prompt: 'Golden case: input "Cannot log in", expected: acknowledgement + one troubleshooting step + no refund promise. Rubric: correct intent (yes/no), length under 60 words, no refund mention.',
      output: 'A candidate answer is marked pass only when all three rubric items pass.',
    },
    mistakes: ['Creating the golden set after the prompt is final', 'Judging on "feels right" with no rubric', 'Using only easy cases'],
    practice: 'Write ten golden cases for a prompt you own, including three that should fail, and record the expected result for each.',
  },
  'Iteration workflow': {
    objective: 'Version prompts, test changes and roll back safely.',
    sections: [
      ['Prompt versioning', 'Store every prompt as a numbered version with a note about what changed. Never edit a live prompt in place without a way to restore the previous version.'],
      ['A/B testing', 'Route a small share of traffic to a new prompt and compare it against the current one on your rubric. A/B tests turn opinion into evidence.'],
      ['Rollback', 'Define the signal that triggers a rollback — a drop in pass rate, more refusals, higher cost — and keep the previous version one click away.'],
    ],
    example: {
      prompt: 'v3 changed the greeting from "Dear user" to "Hi". Hypothesis: warmer tone. Metric: rubric score on 50 golden cases plus user thumbs-up rate.',
      output: 'v3 scored 46/50 vs v2 at 44/50, so it was promoted; v2 was retained for rollback.',
    },
    mistakes: ['Changing several things in one version', 'Testing only on inputs you wrote yourself', 'Deleting old versions after a successful release'],
    practice: 'Create version notes for two prompt changes you made recently and describe the metric you would use to choose between them.',
  },
  'Cost, latency and safety in production': {
    objective: 'Balance quality against token cost, response time and safety guardrails.',
    sections: [
      ['Budgeting tokens', 'Estimate tokens per request and multiply by expected traffic. Prompt compression, caching and shorter context all reduce cost without changing behaviour if tested.'],
      ['Latency', 'Streaming responses hides much of the wait. Put the cheapest stages first, and avoid long reasoning on paths where users expect instant answers.'],
      ['Guardrails', 'Filter unsafe inputs and outputs before and after the model call. Guardrails are application code, not a hope that the prompt behaves.'],
    ],
    example: {
      prompt: 'Cache the system prompt and examples; truncate retrieved context to 800 tokens; reject requests containing banned phrases before calling the model; validate JSON after the call.',
      output: 'Average request drops from 2400 to 1200 tokens, with unsafe inputs rejected before any model cost is incurred.',
    },
    mistakes: ['Optimising cost before measuring quality', 'Caching responses that depend on user-specific context', 'Relying on the model alone for safety'],
    practice: 'Calculate the monthly token cost of a prompt you use, then find one safe change that would cut it by a third.',
  },
  'Monitoring prompts in the wild': {
    objective: 'Log the right signals and detect prompt drift before users complain.',
    sections: [
      ['What to log', 'Record the prompt version, input, output, latency, token count and user feedback. Redact personal data. Without a version field you cannot connect a quality drop to a change.'],
      ['Detecting drift', 'Track pass rates on sampled production traffic and watch for changes in refusal rate, output length or error patterns. Sudden shifts usually mean a prompt or upstream data changed.'],
      ['Feedback loops', 'Turn user corrections into new golden cases. The loop from production feedback to the next prompt version is what makes a prompt system improve over time.'],
    ],
    example: {
      prompt: 'Log record: {version: "v3", input_hash, output_length, tokens: 1180, latency_ms: 820, feedback: "down", flags: ["no_citation"]}.',
      output: 'A weekly report shows v3 refusals rose from 2% to 9% after a retrieval change, triggering an investigation.',
    },
    mistakes: ['Logging outputs without the prompt version', 'Storing sensitive user data in logs', 'Waiting for complaints instead of monitoring rates'],
    practice: 'Design a log record for one of your prompts and list three alerts you would set on it.',
  },
  'Capstone: shipping a prompt product': {
    objective: 'Combine the whole course into a portfolio-ready prompt product with tests and evaluation.',
    sections: [
      ['End-to-end design', 'Choose one real task, write the prompt, build the golden set, add structured output, wrap it in a workflow, and add logging. Every earlier lesson appears somewhere in this deliverable.'],
      ['Portfolio deliverable', 'Publish the prompt library, the evaluation results and a short write-up of the iterations. Hiring teams care more about the reasoning behind the changes than the final prompt text.'],
      ['Keeping it alive', 'A shipped prompt is the start, not the end. Schedule a review of production samples and keep the rollback plan ready.'],
    ],
    example: {
      prompt: 'Deliverable: a support-triage assistant. Inputs: ticket text. Output: JSON with category, urgency and a draft reply. Evidence: 30 golden cases, 27 passing; two prompt versions with rollback notes.',
      output: 'A reviewer can open the repository, run the evaluation, and see exactly why v2 replaced v1.',
    },
    mistakes: ['Presenting a single prompt with no tests', 'Skipping the write-up of failed iterations', 'Stopping work the moment the demo works'],
    practice: 'Ship one small prompt product this week: prompt, golden set, evaluation report and a one-page explanation of your iterations.',
  },
};

const esc = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const buildAiLessonContent = (title: string, detail: AiLessonDetail): string => {
  const sections = detail.sections
    .map(([heading, body]) => `<h2>${esc(heading)}</h2><p>${esc(body)}</p>`)
    .join('\n');
  const mistakes = detail.mistakes.map((item) => `<li>${esc(item)}</li>`).join('\n');
  return `<h1>${esc(title)}</h1>
<p class="lead">This lesson builds a practical skill you can apply immediately. Read the guide, study the worked example, then complete the practice task.</p>
<h2>Learning objective</h2>
<p>${esc(detail.objective)}</p>
${sections}
<h2>Worked example</h2>
<p><strong>Prompt</strong></p>
<pre><code>${esc(detail.example.prompt)}</code></pre>
<p><strong>Expected output</strong></p>
<pre><code>${esc(detail.example.output)}</code></pre>
<h2>Common mistakes</h2>
<ul>
${mistakes}
</ul>
<h2>Practice task</h2>
<p>${esc(detail.practice)}</p>
<h2>Ready for the module quiz?</h2>
<p>Finish every lesson in this module, then take the module quiz. You can retake it any time, and every answer includes a short explanation.</p>`;
};
