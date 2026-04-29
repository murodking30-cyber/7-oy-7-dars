// src/math/math.service.ts
import { Injectable } from '@nestjs/common';
import { MATH_BLOCKS, MathBlock } from './math-problems.data';

@Injectable()
export class MathService {
  getBlock(blockNumber: number): MathBlock | undefined {
    return MATH_BLOCKS.find(b => b.blockNumber === blockNumber);
  }

  getAllBlocks(): MathBlock[] {
    return MATH_BLOCKS;
  }

  checkAnswer(blockNumber: number, problemIndex: number, userAnswer: number): boolean {
    const block = this.getBlock(blockNumber);
    if (!block || problemIndex >= block.problems.length) return false;
    const problem = block.problems[problemIndex];
    return Math.abs(userAnswer - problem.answer) < 0.001;
  }
}
