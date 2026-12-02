import {describe,it,expect} from 'vitest';
import {measure,aggregate,calculateOee,shiftAt} from './calculations';
import type {Recipe} from '@bakery/shared';
const r:Recipe={id:'a',name:'Test',heightMm:100,widthMm:100,lengthMm:200,targetWeightG:400,shapeFactor:.5,density:.4,tolerancePct:5,lanes:3,nominalPerHour:3600,version:1};
const d={breadId:'b',lineIndex:1,heightMm:100,widthMm:100,lengthMm:200};
describe('calculations',()=>{it('converts mm³ to cm³ and applies shape once',()=>{const m=measure(d,r);expect(m.geometricVolumeCm3).toBe(2000);expect(m.volumeCm3).toBe(1000);expect(m.weightG).toBe(400);expect(m.conforming).toBe(true)});it('flags tolerance and aggregates',()=>{const rows=[measure(d,r),measure({...d,heightMm:120},r)];expect(aggregate(rows).height).toEqual({min:100,max:120,mean:110});expect(aggregate(rows).outOfTolerance).toBe(1);expect(aggregate([]).height.mean).toBeNull()});it('calculates OEE and undefined denominators',()=>{expect(calculateOee(100,80,40,36,72).oee).toBeCloseTo(.648);expect(calculateOee(0,0,0,0,0).oee).toBeNull()});it('assigns local night shift',()=>expect(shiftAt('2026-12-02T21:00:00Z')).toBe('III'));});
