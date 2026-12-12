import { describe, expect, it } from 'vitest';
import { ask, matchIntent, robotInQuestion, suggestQuestions, type AskContext, type AskFinding, type AskJoint, type AskRobot } from './provider';

const joint = (index: number, over: Partial<AskJoint> = {}): AskJoint => ({
  index,
  label: `Axis ${index + 1}`,
  windingC: 40,
  windingExpectedC: 40,
  windingWarnC: 125,
  load: 0.5,
  gearLifeUsed: 0.2,
  currentOffTwin: 0.02,
  ...over,
});

const robot = (id: string, name: string, over: Partial<AskRobot> = {}): AskRobot => ({
  id,
  name,
  mode: 'running',
  stopped: false,
  stopReason: null,
  stopJoint: -1,
  codes: [],
  powerKW: 1.5,
  powerExpectedKW: 1.5,
  energyKWh: 12,
  joints: [joint(0), joint(1), joint(2)],
  ...over,
});

const context = (over: Partial<AskContext> = {}): AskContext => ({
  robots: [
    robot('A1', 'ABB 1'),
    robot('A2', 'ABB 2', { joints: [joint(0), joint(1, { gearLifeUsed: 0.71 }), joint(2, { windingC: 68, windingExpectedC: 67, load: 0.85 })] }),
    robot('B4', 'UR 4', { powerKW: 0.3, powerExpectedKW: 0.3, energyKWh: 3 }),
  ],
  findings: [],
  plant: { powerKW: 3.3, powerExpectedKW: 3.3, energyCostHour: 0.68, pricePerKWh: 0.206, currency: 'EUR', hoursRunning: 5 },
  focusRobotId: null,
  ...over,
});

const gearFinding: AskFinding = {
  id: 'f1',
  robotId: 'A2',
  joint: 1,
  part: 'Axis 2 · Gearbox',
  diagnosis: 'Gear wear: friction and play are rising',
  stage: 'degrading',
  confidence: 0.97,
  hoursLeft: { low: 200, high: 300 },
  action: 'Replace at the next planned stop',
  codes: [],
  procedure: {
    title: 'Replace the axis 2 gearbox',
    steps: 9,
    labourHours: 6,
    crew: 2,
    downtimeHours: 8,
    parts: [{ name: 'RV gearbox', qty: 1 }],
    totalCost: 12000,
    runToFailureCost: 48000,
  },
};

/** Answers use no-break spaces between numbers and units; compare on plain spaces. */
const plain = (a: { text: string[] }) => a.text.join(' ').replace(/\s/g, ' ');

describe('matchIntent', () => {
  it.each([
    ['Why did B4 stop?', 'why_stopped'],
    ['What happened to ABB 2?', 'why_stopped'],
    ['Which robot will need maintenance first?', 'next_failure'],
    ['What will fail next?', 'next_failure'],
    ['What do I need to fix it?', 'how_to_fix'],
    ['Show me the repair procedure', 'how_to_fix'],
    ['What does it cost if I wait?', 'cost_of_waiting'],
    ['How much more expensive is run to failure?', 'cost_of_waiting'],
    ['Why is A2 axis 3 the hottest?', 'hottest'],
    ['Which joint is the most loaded?', 'most_loaded'],
    ['Which gearbox is the most worn?', 'most_worn'],
    ['How much energy are we using?', 'energy'],
  ])('%s -> %s', (q, intent) => {
    expect(matchIntent(q)).toBe(intent);
  });

  it('returns null for questions it does not know', () => {
    expect(matchIntent('What is the weather in Milan?')).toBeNull();
    expect(matchIntent('Who built this plant?')).toBeNull();
    expect(matchIntent('   ')).toBeNull();
  });

  it('finds the robot a question names, by id or by name', () => {
    const { robots } = context();
    expect(robotInQuestion('Why did B4 stop?', robots)?.id).toBe('B4');
    expect(robotInQuestion('is abb2 ok', robots)?.id).toBe('A2');
    expect(robotInQuestion('Why did it stop?', robots)).toBeNull();
  });
});

describe('answers', () => {
  it('says honestly when it does not understand, and offers the suggested questions again', async () => {
    const ctx = context();
    const a = await ask('What is the weather in Milan?', ctx);
    expect(a.intent).toBeNull();
    expect(a.links).toEqual([]);
    expect(a.suggestions).toEqual(suggestQuestions(ctx));
    expect(a.suggestions).toHaveLength(3);
  });

  it('explains a stop from the stop reason, the maker code and the diagnosis', async () => {
    const stop: AskFinding = { ...gearFinding, id: 'f2', robotId: 'B4', joint: -1, part: 'Collision', diagnosis: 'The robot hit something and stopped', stage: 'critical', hoursLeft: null, procedure: null, confidence: 0.9 };
    const ctx = context({ findings: [stop] });
    ctx.robots[2] = robot('B4', 'UR 4', { mode: 'protective_stop', stopped: true, stopReason: 'Collision detected', codes: [{ code: 'C153', text: 'Protective stop' }] });
    expect(suggestQuestions(ctx)[0]).toBe('Why did UR 4 stop?');
    const a = await ask('Why did B4 stop?', ctx);
    expect(a.intent).toBe('why_stopped');
    expect(plain(a)).toContain('UR 4 is in a protective stop: collision detected.');
    expect(plain(a)).toContain('C153');
    expect(plain(a)).toContain('90 %');
    expect(a.links[0].target).toEqual({ type: 'finding', findingId: 'f2' });
  });

  it('compares the planned repair with running to failure, using the procedure costs', async () => {
    const a = await ask('What does it cost if I wait?', context({ findings: [gearFinding] }));
    expect(a.intent).toBe('cost_of_waiting');
    expect(plain(a)).toContain('ABB 2, Axis 2 · Gearbox');
    expect(plain(a)).toContain('€12 000');
    expect(plain(a)).toContain('€48 000');
    expect(plain(a)).toContain('€36 000 more');
    expect(a.links[0].target).toEqual({ type: 'procedure', findingId: 'f1' });
  });

  it('names the next thing to maintain: the open finding, else the most used gearbox', async () => {
    const withFinding = await ask('Which robot will need maintenance first?', context({ findings: [gearFinding] }));
    expect(plain(withFinding)).toContain('ABB 2 comes first: Axis 2 · Gearbox');
    const healthy = await ask('Which robot will need maintenance first?', context());
    expect(plain(healthy)).toContain('No repair is predicted');
    expect(plain(healthy)).toContain('ABB 2 Axis 2 gearbox, at 71 %');
    expect(healthy.links[0].target).toEqual({ type: 'joint', robotId: 'A2', joint: 1 });
  });

  it('answers about the focused robot when the question names none', async () => {
    const a = await ask('Which motor is the hottest?', context({ focusRobotId: 'B4' }));
    expect(plain(a)).toContain('UR 4 Axis 1 has the hottest motor winding on UR 4');
  });
});
