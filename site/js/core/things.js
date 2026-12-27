import { readTable } from './table.js';

export const THINGS = (await readTable('things.json')).kinds;
