import type { CartLine } from './types';
import { unitPrice } from './types';
export function calculateCart(lines: CartLine[]) { return lines.reduce((sum, line) => sum + unitPrice(line) * line.quantity, 0); }
