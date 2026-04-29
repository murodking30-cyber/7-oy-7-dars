// src/math/math-problems.data.ts

export interface MathProblem {
  id: number;
  question: string;
  answer: number;
  hint?: string;
}

export interface MathBlock {
  blockNumber: number;
  title: string;
  description: string;
  emoji: string;
  problems: MathProblem[];
}

export const MATH_BLOCKS: MathBlock[] = [
  {
    blockNumber: 1,
    title: "1-Blok: Oson",
    description: "Oddiy aralash masalalar — boshlang'ich daraja",
    emoji: "🟢",
    problems: [
      { id: 1,  question: "5 + 3 = ?",      answer: 8,   hint: "5 dan 3 ta qo'shing" },
      { id: 2,  question: "9 - 4 = ?",       answer: 5,   hint: "9 dan 4 ni ayiring" },
      { id: 3,  question: "3 × 4 = ?",       answer: 12,  hint: "3 ni 4 marta qo'shing" },
      { id: 4,  question: "12 ÷ 3 = ?",      answer: 4,   hint: "12 ni 3 ga bo'ling" },
      { id: 5,  question: "7 + 8 = ?",       answer: 15,  hint: "7 + 3 + 5 = 15" },
      { id: 6,  question: "20 - 7 = ?",      answer: 13,  hint: "20 - 7 = 13" },
      { id: 7,  question: "6 × 3 = ?",       answer: 18,  hint: "6 ni 3 marta qo'shing" },
      { id: 8,  question: "16 ÷ 4 = ?",      answer: 4,   hint: "4 × 4 = 16" },
      { id: 9,  question: "14 + 6 = ?",      answer: 20,  hint: "14 + 6 = 20" },
      { id: 10, question: "25 - 9 = ?",      answer: 16,  hint: "25 - 10 + 1 = 16" },
    ],
  },
  {
    blockNumber: 2,
    title: "2-Blok: O'rta",
    description: "O'rta darajadagi aralash masalalar",
    emoji: "🟡",
    problems: [
      { id: 1,  question: "24 + 37 = ?",     answer: 61,  hint: "20+30=50, 4+7=11" },
      { id: 2,  question: "73 - 28 = ?",     answer: 45,  hint: "73 - 30 + 2 = 45" },
      { id: 3,  question: "8 × 7 = ?",       answer: 56,  hint: "8×5 + 8×2 = 56" },
      { id: 4,  question: "63 ÷ 9 = ?",      answer: 7,   hint: "9 × 7 = 63" },
      { id: 5,  question: "45 + 55 = ?",     answer: 100, hint: "45 + 55 = 100" },
      { id: 6,  question: "100 - 43 = ?",    answer: 57,  hint: "100 - 40 - 3 = 57" },
      { id: 7,  question: "12 × 6 = ?",      answer: 72,  hint: "10×6 + 2×6 = 72" },
      { id: 8,  question: "84 ÷ 7 = ?",      answer: 12,  hint: "7 × 12 = 84" },
      { id: 9,  question: "56 + 38 = ?",     answer: 94,  hint: "56 + 40 - 2 = 94" },
      { id: 10, question: "120 - 65 = ?",    answer: 55,  hint: "120 - 60 - 5 = 55" },
    ],
  },
  {
    blockNumber: 3,
    title: "3-Blok: Qiyin",
    description: "Murakkab aralash masalalar, qavsli ifodalar",
    emoji: "🟠",
    problems: [
      { id: 1,  question: "(12 + 8) × 5 = ?",      answer: 100, hint: "Avval qavs: 20 × 5" },
      { id: 2,  question: "100 - 6 × 7 = ?",        answer: 58,  hint: "Avval ko'paytirish: 100 - 42" },
      { id: 3,  question: "48 ÷ 6 + 15 = ?",        answer: 23,  hint: "Avval bo'lish: 8 + 15" },
      { id: 4,  question: "(50 - 14) ÷ 4 = ?",      answer: 9,   hint: "36 ÷ 4 = 9" },
      { id: 5,  question: "7 × 8 - 6 × 9 = ?",      answer: 2,   hint: "56 - 54 = 2" },
      { id: 6,  question: "3 × 3 + 4 × 4 = ?",      answer: 25,  hint: "9 + 16 = 25" },
      { id: 7,  question: "120 ÷ (4 + 2) = ?",       answer: 20,  hint: "120 ÷ 6 = 20" },
      { id: 8,  question: "(25 + 35) ÷ 5 = ?",       answer: 12,  hint: "60 ÷ 5 = 12" },
      { id: 9,  question: "15 × 4 - 100 ÷ 5 = ?",   answer: 40,  hint: "60 - 20 = 40" },
      { id: 10, question: "(100 - 28) ÷ 8 = ?",      answer: 9,   hint: "72 ÷ 8 = 9" },
    ],
  },
  {
    blockNumber: 4,
    title: "4-Blok: Juda Qiyin",
    description: "Eng murakkab masalalar — matematik tafakkur",
    emoji: "🔴",
    problems: [
      { id: 1,  question: "2 × 2 × 2 × 2 × 2 = ?",         answer: 32,  hint: "2 ni 5 marta ko'paytiring" },
      { id: 2,  question: "5 × (12 + 8) ÷ 4 = ?",           answer: 25,  hint: "5 × 20 ÷ 4 = 100 ÷ 4" },
      { id: 3,  question: "(7 + 3) × (8 - 3) = ?",           answer: 50,  hint: "10 × 5 = 50" },
      { id: 4,  question: "144 ÷ 12 + 7 × 8 = ?",           answer: 68,  hint: "12 + 56 = 68" },
      { id: 5,  question: "3 × (4 + 5) - 2 × 7 = ?",        answer: 13,  hint: "27 - 14 = 13" },
      { id: 6,  question: "(18 + 12) × (10 - 7) = ?",        answer: 90,  hint: "30 × 3 = 90" },
      { id: 7,  question: "200 ÷ (4 × 5) = ?",               answer: 10,  hint: "200 ÷ 20 = 10" },
      { id: 8,  question: "6 × 6 + 8 × 8 = ?",               answer: 100, hint: "36 + 64 = 100" },
      { id: 9,  question: "(100 - 55) × 2 + 10 = ?",         answer: 100, hint: "45 × 2 + 10 = 90 + 10" },
      { id: 10, question: "1000 ÷ (5 × 4) + 3 × 8 = ?",     answer: 74,  hint: "50 + 24 = 74" },
    ],
  },
];
