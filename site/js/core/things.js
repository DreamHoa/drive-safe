// Everything on the road that is not a vehicle: reads models/things.json.
import { readTable } from './table.js';

export const THINGS = (await readTable('things.json')).kinds;
