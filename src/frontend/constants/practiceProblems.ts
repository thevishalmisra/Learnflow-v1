type Value = number | string | boolean | number[] | null;
export type PracticeTest = { args: Value[]; expected: Value };

export type PracticeProblem = {
  id: string;
  title: string;
  topic: string;
  difficulty: "Easy" | "Medium";
  description: string;
  signature: string;
  hint: string;
  tests: PracticeTest[];
};

export const practiceProblems: PracticeProblem[] = [
  {
    id: "largest-number",
    title: "Find the largest number",
    topic: "Arrays",
    difficulty: "Easy",
    description:
      "Return the largest number in an array. Return null if the array is empty.",
    signature: "largestNumber(numbers)",
    hint: "Start with the first element as your best candidate so negative numbers work.",
    tests: [
      { args: [[3, 9, 2]], expected: 9 },
      { args: [[-8, -2, -5]], expected: -2 },
      { args: [[]], expected: null },
      { args: [[4]], expected: 4 },
      { args: [[0, 0, 0]], expected: 0 },
    ],
  },
  {
    id: "move-zeroes",
    title: "Move zeroes to the end",
    topic: "Arrays",
    difficulty: "Medium",
    description:
      "Return an array with all zeroes moved to the end. Keep the relative order of the remaining numbers.",
    signature: "moveZeroes(numbers)",
    hint: "Collect the nonzero entries first, then append the missing number of zeroes.",
    tests: [
      { args: [[0, 7, 0, 3]], expected: [7, 3, 0, 0] },
      { args: [[0, 0]], expected: [0, 0] },
      { args: [[1, 2, 3]], expected: [1, 2, 3] },
      { args: [[]], expected: [] },
      { args: [[0, -2, -2, 0, 1]], expected: [-2, -2, 1, 0, 0] },
    ],
  },
  {
    id: "palindrome",
    title: "Check a palindrome",
    topic: "Strings",
    difficulty: "Easy",
    description:
      "Return true if the text reads the same forward and backward after ignoring non-alphanumeric ASCII characters and letter case. Empty cleaned text counts as a palindrome.",
    signature: "isPalindrome(text)",
    hint: "Normalize the text first, then compare characters at opposite ends.",
    tests: [
      { args: ["Never odd or even."], expected: true },
      { args: ["hello"], expected: false },
      { args: [" "], expected: true },
      { args: ["0P"], expected: false },
      { args: ["A1a"], expected: true },
    ],
  },
  {
    id: "compress-runs",
    title: "Compress repeated letters",
    topic: "Strings",
    difficulty: "Medium",
    description:
      "Given a string of lowercase English letters, replace each consecutive run of the same letter with the letter followed by its count. Return an empty string for empty input.",
    signature: "compressRuns(text)",
    hint: "A run ends when the next character differs or you reach the end of the string.",
    tests: [
      { args: ["aaabbc"], expected: "a3b2c1" },
      { args: ["aba"], expected: "a1b1a1" },
      { args: [""], expected: "" },
      { args: ["z"], expected: "z1" },
      { args: ["aaaaaaaaaaa"], expected: "a11" },
    ],
  },
  {
    id: "sum-digits",
    title: "Sum the digits",
    topic: "Loops",
    difficulty: "Easy",
    description:
      "Return the sum of the decimal digits in a nonnegative integer.",
    signature: "sumDigits(number)",
    hint: "The remainder after dividing by 10 is the last digit.",
    tests: [
      { args: [527], expected: 14 },
      { args: [1001], expected: 2 },
      { args: [0], expected: 0 },
      { args: [9], expected: 9 },
      { args: [9876543210], expected: 45 },
    ],
  },
  {
    id: "count-divisors",
    title: "Count the divisors",
    topic: "Loops",
    difficulty: "Easy",
    description:
      "Return the number of positive integers that divide a positive integer exactly. Include 1 and the number itself.",
    signature: "countDivisors(number)",
    hint: "A divisor has a remainder of zero. For a faster solution, look for pairs of divisors.",
    tests: [
      { args: [12], expected: 6 },
      { args: [7], expected: 2 },
      { args: [1], expected: 1 },
      { args: [36], expected: 9 },
      { args: [100], expected: 9 },
    ],
  },
  {
    id: "first-unique-letter",
    title: "Find the first unique letter",
    topic: "Hash maps",
    difficulty: "Medium",
    description:
      "Return the index of the first letter that appears exactly once in a string of lowercase English letters. Return -1 if every letter is repeated or the string is empty.",
    signature: "firstUniqueLetter(text)",
    hint: "Count all letters first, then scan the string in its original order.",
    tests: [
      { args: ["swiss"], expected: 1 },
      { args: ["aabb"], expected: -1 },
      { args: [""], expected: -1 },
      { args: ["a"], expected: 0 },
      { args: ["aabbcdd"], expected: 4 },
    ],
  },
  {
    id: "has-duplicate",
    title: "Detect duplicate values",
    topic: "Hash maps",
    difficulty: "Easy",
    description:
      "Return true if any integer appears more than once in the array. Otherwise return false.",
    signature: "hasDuplicate(numbers)",
    hint: "A Set lets you check whether you have already seen a number.",
    tests: [
      { args: [[2, 6, 2]], expected: true },
      { args: [[2, 6, 8]], expected: false },
      { args: [[]], expected: false },
      { args: [[-1, 0, -1]], expected: true },
      { args: [[7]], expected: false },
    ],
  },
  {
    id: "merge-sorted",
    title: "Merge two sorted arrays",
    topic: "Sorting",
    difficulty: "Medium",
    description:
      "Given two integer arrays already sorted in ascending order, return a single ascending array containing all their values, including duplicates.",
    signature: "mergeSorted(left, right)",
    hint: "Keep an index into each array. Repeatedly take the smaller available value.",
    tests: [
      {
        args: [
          [1, 4, 7],
          [2, 4, 8],
        ],
        expected: [1, 2, 4, 4, 7, 8],
      },
      { args: [[], [3, 5]], expected: [3, 5] },
      {
        args: [
          [-5, -1],
          [-3, 0],
        ],
        expected: [-5, -3, -1, 0],
      },
      { args: [[], []], expected: [] },
      { args: [[2, 2], []], expected: [2, 2] },
    ],
  },
];
