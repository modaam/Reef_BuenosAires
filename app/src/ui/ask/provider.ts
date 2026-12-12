/**
 * Ask AI — the one place that turns a question into an answer.
 *
 *   ask(question, context) -> Promise<Answer>
 *
 * `context` is a plain snapshot of the live plant (robots, findings, fault codes, procedures, costs),
 * built by the UI in `ask/context.ts`. This file knows nothing about React, the engine or the DOM, so a
 * real model behind a server endpoint can replace the local provider by changing `provider` below
 * (and nothing else): send `question` and `context`, return an `Answer`.
 *
 * The local provider is deliberately small and honest: it matches the question to a handful of intents
 * and builds every sentence from the numbers in the context. When no intent matches it says so.
 */
import type { FindingStage, RobotMode } from '../../sim/contract';
import { duration, failureWindow, money, num, pct } from '../lib/format';

/* ── Context: what the provider is told about the plant ───────────────────── */

export interface AskJoint {
  index: number;
  /** "Axis 3", "Elbow". */
  label: string;
  windingC: number;
  /** What the twin expects for the same motion. */
  windingExpectedC: number;
  windingWarnC: number;
  /** Share of the continuous rating (1 = at the rating). */
  load: number;
  /** Share of the gearbox's rated life already used. */
  gearLifeUsed: number;
  /** How far the motor current is from the twin over the last cycle (0.07 = 7 %). */
  currentOffTwin: number;
}

export interface AskRobot {
  id: string;
  /** "ABB 2". */
  name: string;
  mode: RobotMode;
  stopped: boolean;
  /** Plain words, or null when it is not stopped / slowed for a reason. */
  stopReason: string | null;
  /** Joint the stop concerns, or -1. */
  stopJoint: number;
  /** Maker codes the controller shows right now. */
  codes: { code: string; text: string }[];
  powerKW: number;
  powerExpectedKW: number;
  /** Energy used since the plant started, kWh. */
  energyKWh: number;
  joints: AskJoint[];
}

export interface AskProcedure {
  title: string;
  steps: number;
  labourHours: number;
  crew: number;
  downtimeHours: number;
  parts: { name: string; qty: number }[];
  totalCost: number;
  runToFailureCost: number;
}

export interface AskFinding {
  id: string;
  robotId: string;
  joint: number;
  /** "Axis 2 · Gearbox". */
  part: string;
  diagnosis: string;
  stage: FindingStage;
  /** 0…1 */
  confidence: number;
  hoursLeft: { low: number; high: number } | null;
  action: string;
  codes: { code: string; text: string }[];
  procedure: AskProcedure | null;
}

export interface AskContext {
  robots: AskRobot[];
  findings: AskFinding[];
  plant: {
    powerKW: number;
    powerExpectedKW: number;
    energyCostHour: number;
    pricePerKWh: number;
    currency: string;
    /** Hours the plant has been running. */
    hoursRunning: number;
  };
  /** The robot the question is asked about (robot page), if any. */
  focusRobotId: string | null;
}

/* ── Answer ───────────────────────────────────────────────────────────────── */

export type AskLinkTarget =
  | { type: 'robot'; robotId: string }
  | { type: 'joint'; robotId: string; joint: number }
  | { type: 'finding'; findingId: string }
  | { type: 'procedure'; findingId: string };

export interface AskLink {
  label: string;
  target: AskLinkTarget;
}

export type Intent = 'why_stopped' | 'next_failure' | 'how_to_fix' | 'cost_of_waiting' | 'hottest' | 'most_loaded' | 'most_worn' | 'energy';

export interface Answer {
  /** The intent that was answered, or null when the question was not understood. */
  intent: Intent | null;
  /** Plain-language paragraphs. */
  text: string[];
  /** Where to go next: the robot, the part, the procedure. */
  links: AskLink[];
  /** Questions to offer next (always filled when `intent` is null). */
  suggestions: string[];
}

export interface AskProvider {
  ask(question: string, context: AskContext): Promise<Answer>;
}

/* ── Intent matching ──────────────────────────────────────────────────────── */

const INTENTS: [Intent, RegExp][] = [
  ['cost_of_waiting', /(cost|price|expensive|how much|what happens).*(wait|delay|later|leave|ignore|nothing|fail)|if (i|we) wait|run(s)? to failure|keep(s)? running/],
  ['how_to_fix', /\b(fix|repair|replace|procedure|steps?)\b|what do (i|we) need|spare parts?|parts? (do|are)/],
  ['why_stopped', /(why|what).*(stop|fault|down\b|halt|broke|break|happen|wrong)|\b(stopped|fault code)\b/],
  ['next_failure', /(next|first|soon).*(fail|maintenance|repair|service|break)|(fail|maintenance|service|break).*(next|first|soon)|when will|time left|how long/],
  ['hottest', /\b(hot|hottest|hotter|temperature|heat|warm|overheat\w*)\b/],
  ['most_loaded', /\b(load|loaded|overload\w*|stress|strain|torque)\b/],
  ['most_worn', /\b(worn|wear|gearbox|life used|oldest|most used)\b/],
  ['energy', /\b(energy|power|kwh|kw|electric\w*|consum\w*)\b/],
];

/** Which of the known questions is this? Null when it is none of them. */
export function matchIntent(question: string): Intent | null {
  const q = question.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!q) return null;
  for (const [intent, re] of INTENTS) if (re.test(q)) return intent;
  return null;
}

/** The robot a question names ("B4", "ABB 2", "ur3"), if any. */
export function robotInQuestion(question: string, robots: AskRobot[]): AskRobot | null {
  const q = ` ${question.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  const squash = q.replace(/ /g, '');
  for (const r of robots) if (q.includes(` ${r.name.toLowerCase()} `) || squash.includes(r.name.toLowerCase().replace(/ /g, ''))) return r;
  for (const r of robots) if (q.includes(` ${r.id.toLowerCase()} `)) return r;
  return null;
}

/* ── Helpers over the context ─────────────────────────────────────────────── */

const STAGE_RANK: Record<FindingStage, number> = { watch: 0, degrading: 1, critical: 2, failed: 3 };

function byUrgency(a: AskFinding, b: AskFinding): number {
  return STAGE_RANK[b.stage] - STAGE_RANK[a.stage] || (a.hoursLeft?.low ?? 1e9) - (b.hoursLeft?.low ?? 1e9);
}

function robotOf(ctx: AskContext, id: string): AskRobot | undefined {
  return ctx.robots.find((r) => r.id === id);
}

function focus(ctx: AskContext, question: string): AskRobot | null {
  return robotInQuestion(question, ctx.robots) ?? (ctx.focusRobotId ? (robotOf(ctx, ctx.focusRobotId) ?? null) : null);
}

/** The finding a "fix it / what does it cost" question is about: the named robot's worst, else the plant's worst. */
function subjectFinding(ctx: AskContext, r: AskRobot | null): AskFinding | null {
  const list = (r ? ctx.findings.filter((f) => f.robotId === r.id) : ctx.findings).slice().sort(byUrgency);
  return list[0] ?? null;
}

type JointPick = { robot: AskRobot; joint: AskJoint; value: number };

function topJoint(robots: AskRobot[], value: (j: AskJoint) => number): JointPick | null {
  let best: JointPick | null = null;
  for (const robot of robots)
    for (const joint of robot.joints) {
      const v = value(joint);
      if (Number.isFinite(v) && (!best || v > best.value)) best = { robot, joint, value: v };
    }
  return best;
}

const where = (p: JointPick) => `${p.robot.name} ${p.joint.label}`;
const modeWords: Record<RobotMode, string> = {
  running: 'running',
  reduced: 'running at reduced speed',
  protective_stop: 'in a protective stop',
  fault: 'stopped with a fault',
  maintenance: 'held for maintenance',
  powered_off: 'powered off',
  idle: 'idle',
};
const lc = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
const codeText = (codes: { code: string; text: string }[]) => codes.map((c) => `${c.code} (${lc(c.text)})`).join(', ');

/** Questions worth offering for the present state of the plant. */
export function suggestQuestions(ctx: AskContext): string[] {
  const scope = ctx.focusRobotId ? ctx.robots.filter((r) => r.id === ctx.focusRobotId) : ctx.robots;
  const stopped = scope.find((r) => r.stopped);
  const finding = subjectFinding(ctx, ctx.focusRobotId ? (robotOf(ctx, ctx.focusRobotId) ?? null) : null);
  if (stopped) return [`Why did ${stopped.name} stop?`, 'What do I need to fix it?', 'What does it cost if I wait?'];
  if (finding) {
    const r = robotOf(ctx, finding.robotId);
    return [`What is wrong with ${r?.name ?? finding.robotId}?`, 'What do I need to fix it?', 'What does it cost if I wait?'];
  }
  const hot = topJoint(scope, (j) => j.windingC);
  return [
    ctx.focusRobotId ? 'When will this robot need maintenance?' : 'Which robot will need maintenance first?',
    hot ? `Why is ${where(hot)} the hottest?` : 'Which motor is the hottest?',
    'How much energy are we using?',
  ];
}

/* ── Answers ──────────────────────────────────────────────────────────────── */

type Reply = Omit<Answer, 'intent' | 'suggestions'>;

function whyStopped(ctx: AskContext, question: string): Reply {
  const named = focus(ctx, question);
  const r = named ?? ctx.robots.find((x) => x.stopped) ?? (subjectFinding(ctx, null) ? (robotOf(ctx, subjectFinding(ctx, null)!.robotId) ?? null) : null);
  if (!r) return { text: ['No robot is stopped and there are no open findings: every robot matches its twin.'], links: [] };
  const f = subjectFinding(ctx, r);
  const text: string[] = [];
  if (r.stopped) {
    const at = r.stopJoint >= 0 && r.joints[r.stopJoint] ? ` at ${r.joints[r.stopJoint].label}` : '';
    text.push(sentence(`${r.name} is ${modeWords[r.mode]}${r.stopReason ? `: ${lc(r.stopReason)}${at}` : ''}`));
    if (r.codes.length) text.push(`The controller shows ${codeText(r.codes)}.`);
  } else {
    text.push(sentence(`${r.name} is not stopped: it is ${modeWords[r.mode]}${r.stopReason ? ` (${lc(r.stopReason)})` : ''}`));
  }
  if (f) text.push(`The diagnosis points to ${f.part}: ${sentence(lc(f.diagnosis))} The measured signals match this fault at ${pct(f.confidence)}.`);
  else if (!r.stopped) text.push('It has no open findings: its signals match the twin.');
  const links: AskLink[] = [f ? { label: `Open the diagnosis for ${r.name}`, target: { type: 'finding', findingId: f.id } } : { label: `Open ${r.name}`, target: { type: 'robot', robotId: r.id } }];
  if (f?.procedure) links.push({ label: 'See the repair procedure', target: { type: 'procedure', findingId: f.id } });
  return { text, links };
}

function nextFailure(ctx: AskContext, question: string): Reply {
  const r = focus(ctx, question);
  const scope = r ? [r] : ctx.robots;
  const list = ctx.findings.filter((f) => scope.some((x) => x.id === f.robotId)).sort(byUrgency);
  const f = list[0];
  if (f) {
    const robot = robotOf(ctx, f.robotId);
    const win = f.stage === 'failed' ? null : failureWindow(f.hoursLeft);
    const when = f.stage === 'failed' ? 'It has already failed and needs repair now.' : win ? `Failure is predicted ${win}.` : 'There is no reliable time-to-failure estimate for it yet.';
    const text = [`${robot?.name ?? f.robotId} comes first: ${f.part}. ${sentence(f.diagnosis)} ${when}`];
    if (f.procedure) text.push(`A planned repair costs ${money(f.procedure.totalCost, ctx.plant.currency, 0)}. Recommended: ${sentence(lc(f.action))}`);
    if (list.length > 1) text.push(`${list.length - 1} more open ${list.length - 1 === 1 ? 'finding follows' : 'findings follow'} after it.`);
    return {
      text,
      links: [
        { label: `Open the diagnosis for ${robot?.name ?? f.robotId}`, target: { type: 'finding', findingId: f.id } },
        ...(f.procedure ? [{ label: 'See the repair procedure', target: { type: 'procedure', findingId: f.id } } as AskLink] : []),
      ],
    };
  }
  const worn = topJoint(scope, (j) => j.gearLifeUsed);
  if (!worn) return { text: ['There is nothing to predict from yet.'], links: [] };
  return {
    text: [
      `No repair is predicted${r ? ` for ${r.name}` : ''}: there are no open findings.`,
      `The part with the least life left is the ${where(worn)} gearbox, at ${pct(worn.value)} of its rated life.`,
    ],
    links: [{ label: `Open ${where(worn)}`, target: { type: 'joint', robotId: worn.robot.id, joint: worn.joint.index } }],
  };
}

function howToFix(ctx: AskContext, question: string): Reply {
  const r = focus(ctx, question);
  const f = subjectFinding(ctx, r);
  if (!f) return { text: [`Nothing needs fixing${r ? ` on ${r.name}` : ''} right now: there are no open findings.`], links: r ? [{ label: `Open ${r.name}`, target: { type: 'robot', robotId: r.id } }] : [] };
  const robot = robotOf(ctx, f.robotId);
  const p = f.procedure;
  if (!p)
    return {
      text: [`${robot?.name ?? f.robotId}, ${f.part}: ${sentence(lc(f.action))} There is no maker procedure attached to this finding.`],
      links: [{ label: `Open the diagnosis for ${robot?.name ?? f.robotId}`, target: { type: 'finding', findingId: f.id } }],
    };
  const parts = p.parts.length ? p.parts.map((x) => `${x.qty} × ${x.name}`).join(', ') : 'no spare parts';
  return {
    text: [
      `${robot?.name ?? f.robotId}, ${f.part}: ${sentence(lc(p.title))}`,
      `It is ${p.steps} steps: ${duration(p.labourHours)} of work for a crew of ${p.crew}, with the robot down for ${duration(p.downtimeHours)}.`,
      `Parts: ${parts}. Planned cost: ${money(p.totalCost, ctx.plant.currency, 0)}.`,
    ],
    links: [
      { label: 'See the repair procedure', target: { type: 'procedure', findingId: f.id } },
      { label: `Open the diagnosis for ${robot?.name ?? f.robotId}`, target: { type: 'finding', findingId: f.id } },
    ],
  };
}

function costOfWaiting(ctx: AskContext, question: string): Reply {
  const r = focus(ctx, question);
  const f = subjectFinding(ctx, r);
  if (!f?.procedure) return { text: [f ? 'This finding has no costed procedure, so there is no comparison to show.' : `Nothing is waiting for a repair${r ? ` on ${r.name}` : ''}, so waiting costs nothing extra.`], links: [] };
  const robot = robotOf(ctx, f.robotId);
  const p = f.procedure;
  const cur = ctx.plant.currency;
  const extra = p.runToFailureCost - p.totalCost;
  const win = f.stage === 'failed' ? null : failureWindow(f.hoursLeft);
  const text = [
    `${robot?.name ?? f.robotId}, ${f.part}: a planned repair costs ${money(p.totalCost, cur, 0)}. Running it to failure costs ${money(p.runToFailureCost, cur, 0)}.`,
    extra > 0
      ? `Waiting costs ${money(extra, cur, 0)} more${Number.isFinite(p.runToFailureCost / p.totalCost) ? `, ${num(p.runToFailureCost / p.totalCost, 1)} times the planned repair` : ''}.`
      : 'Waiting is not more expensive for this one.',
  ];
  if (win) text.push(`Failure is predicted ${win}.`);
  return { text, links: [{ label: 'See the repair procedure', target: { type: 'procedure', findingId: f.id } }] };
}

function hottest(ctx: AskContext, question: string): Reply {
  const r = focus(ctx, question);
  const p = topJoint(r ? [r] : ctx.robots, (j) => j.windingC);
  if (!p) return { text: ['No motor temperatures are available yet.'], links: [] };
  const j = p.joint;
  const gap = j.windingC - j.windingExpectedC;
  const twin =
    Math.abs(gap) < 3
      ? `The twin expects ${num(j.windingExpectedC, 0)} °C for this motion, so this is normal for the work it does.`
      : gap > 0
        ? `That is ${num(gap, 0)} °C above what the twin expects (${num(j.windingExpectedC, 0)} °C), which is worth watching.`
        : `That is ${num(-gap, 0)} °C below what the twin expects (${num(j.windingExpectedC, 0)} °C).`;
  return {
    text: [
      `${where(p)} has the hottest motor winding${r ? ` on ${r.name}` : ''}: ${num(j.windingC, 0)} °C, against a warning level of ${num(j.windingWarnC, 0)} °C.`,
      `It carries ${pct(j.load)} of its rated load. ${twin}`,
    ],
    links: [{ label: `Open ${where(p)}`, target: { type: 'joint', robotId: p.robot.id, joint: j.index } }],
  };
}

function mostLoaded(ctx: AskContext, question: string): Reply {
  const r = focus(ctx, question);
  const p = topJoint(r ? [r] : ctx.robots, (j) => j.load);
  if (!p) return { text: ['No load figures are available yet.'], links: [] };
  const over = p.value > 1;
  return {
    text: [
      `${where(p)} is the most loaded joint${r ? ` on ${r.name}` : ''}: ${pct(p.value)} of its continuous rating.`,
      over ? 'That is above the rating: it will run hot and wear faster.' : 'That is inside the rating.',
    ],
    links: [{ label: `Open ${where(p)}`, target: { type: 'joint', robotId: p.robot.id, joint: p.joint.index } }],
  };
}

function mostWorn(ctx: AskContext, question: string): Reply {
  const r = focus(ctx, question);
  const p = topJoint(r ? [r] : ctx.robots, (j) => j.gearLifeUsed);
  if (!p) return { text: ['No wear figures are available yet.'], links: [] };
  const f = ctx.findings.find((x) => x.robotId === p.robot.id && x.joint === p.joint.index);
  return {
    text: [
      `The most used gearbox${r ? ` on ${r.name}` : ''} is ${where(p)}: ${p.value >= 1 ? 'it has reached its rated life' : `${pct(p.value)} of its rated life is used`}.`,
      f ? `It has an open finding: ${sentence(lc(f.diagnosis))}` : 'It has no open finding: its signals still match the twin.',
    ],
    links: [f ? { label: `Open the diagnosis for ${p.robot.name}`, target: { type: 'finding', findingId: f.id } } : { label: `Open ${where(p)}`, target: { type: 'joint', robotId: p.robot.id, joint: p.joint.index } }],
  };
}

function energy(ctx: AskContext, question: string): Reply {
  const r = focus(ctx, question);
  const pl = ctx.plant;
  if (r) {
    const off = r.powerExpectedKW > 0 ? (r.powerKW - r.powerExpectedKW) / r.powerExpectedKW : NaN;
    return {
      text: [
        `${r.name} draws ${num(r.powerKW, 2)} kW right now; the twin expects ${num(r.powerExpectedKW, 2)} kW${Number.isFinite(off) && Math.abs(off) >= 0.03 ? ` (${off > 0 ? '+' : '−'}${num(Math.abs(off) * 100, 0)} %)` : ''}.`,
        `Since the plant started (${duration(pl.hoursRunning)} ago) it has used ${num(r.energyKWh, 1)} kWh, about ${money(r.energyKWh * pl.pricePerKWh, pl.currency)}.`,
      ],
      links: [{ label: `Open ${r.name}`, target: { type: 'robot', robotId: r.id } }],
    };
  }
  const total = ctx.robots.reduce((a, x) => a + (Number.isFinite(x.energyKWh) ? x.energyKWh : 0), 0);
  const top = ctx.robots.reduce<AskRobot | null>((a, x) => (!a || x.powerKW > a.powerKW ? x : a), null);
  const text = [
    `The plant draws ${num(pl.powerKW, 1)} kW right now (the twins expect ${num(pl.powerExpectedKW, 1)} kW), which costs ${money(pl.energyCostHour, pl.currency, 2)} per hour at ${money(pl.pricePerKWh, pl.currency, 3)} per kWh.`,
    `Since the plant started (${duration(pl.hoursRunning)} ago) the robots have used ${num(total, 1)} kWh, about ${money(total * pl.pricePerKWh, pl.currency)}.`,
  ];
  if (top) text.push(`The biggest consumer right now is ${top.name}, at ${num(top.powerKW, 2)} kW.`);
  return { text, links: top ? [{ label: `Open ${top.name}`, target: { type: 'robot', robotId: top.id } }] : [] };
}

const ANSWER: Record<Intent, (ctx: AskContext, question: string) => Reply> = {
  why_stopped: whyStopped,
  next_failure: nextFailure,
  how_to_fix: howToFix,
  cost_of_waiting: costOfWaiting,
  hottest,
  most_loaded: mostLoaded,
  most_worn: mostWorn,
  energy,
};

/** Answers from the simulation data in the context. No network, no model. */
export const localProvider: AskProvider = {
  async ask(question, context) {
    const intent = matchIntent(question);
    const suggestions = suggestQuestions(context);
    if (!intent)
      return {
        intent: null,
        text: ['I cannot answer that yet. In this demo I can explain stops and findings, what will need maintenance next, how to fix it, what waiting costs, and the hottest, most loaded or most worn part, or energy use.'],
        links: [],
        suggestions,
      };
    return { intent, ...ANSWER[intent](context, question), suggestions };
  },
};

/** The provider in use. Swap this for a server-backed one to put a real model behind Ask AI. */
const provider: AskProvider = localProvider;

export function ask(question: string, context: AskContext): Promise<Answer> {
  return provider.ask(question, context);
}
