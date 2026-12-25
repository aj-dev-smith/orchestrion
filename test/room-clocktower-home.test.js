import { describe, expect, it } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';
import room from '../src/rooms/clocktower.js';
describe('x', () => { it('builds', () => { const r = buildRoom(room); expect(r).toBeTruthy(); }); });
