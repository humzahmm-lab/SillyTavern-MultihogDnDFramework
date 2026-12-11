import { describe, expect, it } from 'vitest';


import { mergeMemo } from '../memo-processor.js';

const sheet = (name, cls, status) => [
    `- ${name} (${cls}): 20/20 HP`,
    '((XPBAR)) 100/125 Level 4',
    'Bond: ((PROGRESS)) 70/255',
    'Stats: All 10 · Com 10 · Tea 10 · Wil 10 · Spe 10',
    'Moves: Grope (Normal) 35/35',
    'Info: Ability · Held: none · Collar: Poké · Dial: Safe',
    `Status: ${status}`,
].join('\n');

const PRIOR = `[TIME]
Current Time: 07:00 PM, 02/01/2026
[/TIME]

[PARTY]
${sheet('Lenora', 'Gym Leader · Normal', 'OK')}
[/PARTY]

[BENCHED PARTY]
${sheet('Daisy', 'Waitress · Normal/Fairy', 'Benched (PC Box 01)')}
${sheet('Pamela', 'Housewife · Normal', 'Benched (at the South Lane Day Care)')}
${sheet('Trixie', 'Cam Girl · Electric', 'Benched (PC Box 01)')}
${sheet('Tessa', 'Swimmer · Water', 'Benched (PC Box 01, Slot 03)')}
[/BENCHED PARTY]`;

describe('[BENCHED PARTY] rewrites never drop stored women', () => {
    it('keeps members the tracker left out of a rewritten list', () => {
        const ai = `[BENCHED PARTY]
- Daisy (Waitress · Normal/Fairy): Benched (PC Box 01)
- Trixie (Cam Girl · Electric): Benched (PC Box 01)
[/BENCHED PARTY]`;
        const merged = mergeMemo(PRIOR, ai);
        for (const n of ['Daisy', 'Pamela', 'Trixie', 'Tessa']) expect(merged).toContain(`- ${n} (`);
        expect(merged).toContain('Stats: All 10'); // full sheets kept
    });

    it('keeps everyone when a list is mixed with a [BENCH] command', () => {
        const prior = PRIOR.replace('[/PARTY]', `${sheet('Briny', 'Beachgoer · Water/Ground', 'OK')}\n[/PARTY]`);
        const ai = `[BENCHED PARTY]
- Daisy (Waitress · Normal/Fairy): Benched (PC Box 01)
[BENCH] Briny — auto-sent to the PC box (party full)
[/BENCHED PARTY]`;
        const merged = mergeMemo(prior, ai);
        const benched = merged.match(/\[BENCHED PARTY\]([\s\S]*?)\[\/BENCHED PARTY\]/)[1];
        for (const n of ['Daisy', 'Pamela', 'Trixie', 'Tessa', 'Briny']) expect(benched).toContain(`- ${n} (`);
        expect(benched).not.toMatch(/\[BENCH\]/);
    });

    it('still lets a woman leave the box when she is written back into [PARTY]', () => {
        const ai = `[PARTY]
${sheet('Lenora', 'Gym Leader · Normal', 'OK')}
${sheet('Tessa', 'Swimmer · Water', 'OK')}
[/PARTY]
[BENCHED PARTY]
- Daisy (Waitress · Normal/Fairy): Benched (PC Box 01)
- Pamela (Housewife · Normal): Benched (at the South Lane Day Care)
- Trixie (Cam Girl · Electric): Benched (PC Box 01)
[/BENCHED PARTY]`;
        const merged = mergeMemo(PRIOR, ai);
        const benched = merged.match(/\[BENCHED PARTY\]([\s\S]*?)\[\/BENCHED PARTY\]/)[1];
        expect(benched).not.toContain('Tessa');
        expect(merged.match(/\[PARTY\]([\s\S]*?)\[\/PARTY\]/)[1]).toContain('Tessa');
    });
});

describe('caught while the party is full', () => {
    it('a full sheet written straight into [BENCHED PARTY] joins the box without dropping anyone', () => {
        const ai = `[BENCHED PARTY]
${sheet('Lorraine', 'Desperate Housewife · Normal', 'Benched (caught on Route 2, sent to PC Box 01)')}
[/BENCHED PARTY]`;
        const merged = mergeMemo(PRIOR, ai);
        const benched = merged.match(/\[BENCHED PARTY\]([\s\S]*?)\[\/BENCHED PARTY\]/)[1];
        for (const n of ['Daisy', 'Pamela', 'Trixie', 'Tessa', 'Lorraine']) expect(benched).toContain(`- ${n} (`);
        expect(benched.match(/Stats: All 10/g)).toHaveLength(5);
    });
});

describe('[REMOVE] for women who are gone for good', () => {
    it('removes a sold woman and keeps the rest', () => {
        const ai = `[BENCHED PARTY]
[REMOVE] Pamela — sold to the South Lane stud barn
[/BENCHED PARTY]`;
        const merged = mergeMemo(PRIOR, ai);
        const benched = merged.match(/\[BENCHED PARTY\]([\s\S]*?)\[\/BENCHED PARTY\]/)[1];
        expect(benched).not.toContain('Pamela');
        for (const n of ['Daisy', 'Trixie', 'Tessa']) expect(benched).toContain(`- ${n} (`);
        expect(benched).not.toContain('[REMOVE]');
    });

    it('drops the block when the last stored woman is removed', () => {
        const prior = `[BENCHED PARTY]\n${sheet('Daisy', 'Waitress · Normal/Fairy', 'Benched (PC Box 01)')}\n[/BENCHED PARTY]`;
        const merged = mergeMemo(prior, '[BENCHED PARTY]\n[REMOVE] Daisy — released\n[/BENCHED PARTY]');
        expect(merged).not.toContain('BENCHED PARTY');
        expect(merged).not.toContain('NONE');
    });
});
