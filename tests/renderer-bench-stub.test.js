import { describe, expect, it, vi } from 'vitest';

vi.mock('../portrait-storage.js', () => ({ lookupCustomPortraitSrc: () => '' }));

import { blockToItems } from '../renderer.js';

describe('[BENCHED PARTY] one-line stubs', () => {
    it('gives a woman stored without a stat sheet her own card', () => {
        const block = [
            '- Trixie (Cam Girl · Electric): 30/30 HP',
            '((XPBAR)) 1000/1331 Level 10',
            'Status: Benched (PC Box 01)',
            '- Tessa (Swimmer · Water): Benched (06:35 PM, caught off the pier, PC Box 01, Slot 03)',
            '- Lorraine (Desperate Housewife · Normal): Benched (10:58 PM, PC Box 01, Slot 04)',
        ].join('\n');
        const items = blockToItems('BENCHED PARTY', block);
        expect(items).toHaveLength(3);
        expect(items[1]).toContain('data-entity-name="Tessa (Swimmer · Water)"');
        expect(items[1]).toContain('Slot 03');
        expect(items[2]).toContain('Lorraine');
        expect(items[0]).not.toContain('Tessa');
    });
});
