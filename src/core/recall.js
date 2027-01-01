export const intervals = [1, 3, 7, 14, 30];
export const day = (date = new Date()) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
export const dateString = (n) =>
  new Date(n * 86400000).toISOString().slice(0, 10);
export function schedule(previous, correct, today = day()) {
  const level = correct
    ? Math.min((previous?.level ?? -1) + 1, intervals.length - 1)
    : 0;
  return { level, due: today + intervals[level] };
}
// Each round uses columns (1,0,1), (0,1,1) and residual r(1,1,-1).
export function battle(a, b, r, k) {
  return [
    [
      "What’s the rank of X?",
      2,
      "The top two rows form the identity, so the columns are independent.",
    ],
    [
      "Find both least squares weights. Enter the first.",
      a,
      `XᵀX has rows (2,1) and (1,2). Solving XᵀXw = Xᵀy gives (${a}, ${b}).`,
    ],
    [
      "What’s the squared length of the residual?",
      3 * r * r,
      `The residual is ${r} × (1,1,−1), perpendicular to both columns. Square each entry and add.`,
    ],
    [
      `Replace column two with column one plus 1/${k} of the original second column. What’s the new first weight?`,
      a - k * b,
      `The second weight becomes ${k * b}. Subtract that from ${a} to cancel the extra copies of column one. The fitted point stays put.`,
    ],
  ];
}

export const names = {
  m5: "CS221 · Search, games & constraints",
  m7: "CS221 · Logic & inference",
  m10: "CS221 · MDPs & planning",
  m1: "Linear algebra",
  m2: "Eigenvectors & SVD",
  m3: "Calculus & optimization",
  m4: "Probability & statistics",
};
export function challenge(id, [a, b, r, k]) {
  if (id === "m5")
    return [
      "The expensive shortcut",
      `S→A costs ${a}, A→G costs ${b} and S→G costs ${a + b + r}. Use h(A)=${b + r + 1}, h(G)=0. Test goals on pop.`,
      [
        [
          "Optimal path cost?",
          a + b,
          "Going through A costs " +
            a +
            " + " +
            b +
            ". The direct edge costs more.",
        ],
        [
          "What cost does A* return with this heuristic?",
          a + b + r,
          "The inflated priority at A exceeds the direct goal’s priority by one. The goal pops first.",
        ],
        [
          `MAX chooses between MIN pairs (${a},${a + r}) and (${b + r},${b}). What is the minimax value?`,
          Math.max(a, b),
          "The two guaranteed scores are " +
            a +
            " and " +
            b +
            ". Take the larger.",
        ],
        [
          `How many ways can a triangle be colored using ${r + 2} available colors with unequal neighbors?`,
          (r + 2) * (r + 1) * r,
          "Each successive vertex loses one more color. Multiply the three domain sizes.",
        ],
      ],
    ];
  if (id === "m7")
    return [
      "The alarm has witnesses",
      `Independent causes A and B each occur with probability 1/${a + 2}. Alarm C is exactly A OR B. Work with N = ${a + 2}.`,
      [
        [
          "How many Boolean assignments to A,B,C satisfy the alarm rule and C=true?",
          3,
          "The root pairs 01, 10 and 11 force C true.",
        ],
        [
          "What is N² times the probability that the alarm fires?",
          2 * (a + 2) - 1,
          "Exclude both causes being absent. N² − (N−1)² = 2N−1.",
        ],
        [
          "What is the reciprocal of P(A given B=true,C=true)?",
          a + 2,
          "B suffices for C. Observing C adds nothing once B is known, leaving the prior on A.",
        ],
        [
          `Eliminate a binary hub connected to ${b + 1} binary leaves. How many entries in the resulting dense joint factor over all leaves?`,
          2 ** (b + 1),
          "Each remaining variable doubles the number of rows.",
        ],
      ],
    ];
  if (id === "m10")
    return [
      "The last train",
      `At A, quit for ${a} or travel to B for ${b}. At B collect ${4 * r} and terminate. Rewards are immediate, γ = 0.5. Start at zero.`,
      [
        [
          "First synchronous sweep value at A?",
          Math.max(a, b),
          "Both successor estimates are zero. Compare the immediate rewards.",
        ],
        [
          "Second sweep value at A?",
          Math.max(a, b + 2 * r),
          "Compare quitting with " + b + " plus half the payoff at B.",
        ],
        [
          "Value at A under a policy that always travels?",
          b + 2 * r,
          "No maximization here. Discount the second reward exactly once.",
        ],
        [
          `A different value estimate has Bellman residual ${k}. What is the standard residual bound on max-norm error at this discount?`,
          2 * k,
          "Divide the residual by 1 − γ.",
        ],
      ],
    ];
  if (id === "m1")
    return [
      "Same fit, different weights",
      `X has columns (1, 0, 1) and (0, 1, 1). Your target y is (${a + r}, ${b + r}, ${a + b - r}).`,
      battle(a, b, r, k),
    ];
  if (id === "m2") {
    const d = a + b;
    return [
      "One dimension to spare",
      `A centered ${r + 3} × 2 data matrix X has Gram matrix XᵀX with rows (${d},${a}) and (${a},${d}).`,
      [
        [
          "Largest Gram eigenvalue?",
          d + a,
          "Add a row’s entries. The unit sum direction is the first principal axis.",
        ],
        [
          "Rank of X?",
          2,
          `The other eigenvalue is ${d} − ${a} = ${b}. Both are positive.`,
        ],
        [
          "Squared Frobenius error at rank one?",
          b,
          "The discarded singular value squared equals the smaller Gram eigenvalue.",
        ],
        [
          "If each row of X is doubled, what is the new leading Gram eigenvalue?",
          4 * (d + a),
          "Scaling the data by two scales the Gram matrix by four.",
        ],
      ],
    ];
  }
  if (id === "m3")
    return [
      "One update too far",
      `At x = ${a}, set u = ${b}x and L = ½(u − ${r})². Then consider a separate quadratic f(z) = ${k}z²/2.`,
      [
        [
          "Upstream derivative dL/du?",
          a * b - r,
          "Differentiate half the squared residual to get u minus the target.",
        ],
        [
          "Derivative dL/dx?",
          b * (a * b - r),
          `Multiply the upstream derivative by du/dx = ${b}.`,
        ],
        [
          "Second derivative of L with respect to x?",
          b * b,
          "The inner derivative enters twice, giving its square.",
        ],
        [
          `For f start at z = ${a}. After two gradient steps of size 3/${k}, what is z?`,
          4 * a,
          "Each step multiplies z by 1 − 3 = −2. Two steps multiply by four.",
        ],
      ],
    ];
  const n = 100 * (a + b);
  return [
    "The flagged inbox",
    `Among ${n} messages, ${(r + 1) * a} are spam. The filter flags ${a} spam messages and ${(b - 1) * a} legitimate ones.`,
    [
      ["Total flags?", b * a, "Add both kinds of flags."],
      [
        "Reciprocal of the probability of spam given a flag?",
        b,
        "Divide the number of flags by the true flags.",
      ],
      [
        "How many spam messages went undetected?",
        r * a,
        "Subtract the true flags from all spam messages.",
      ],
      [
        `For an independent sample of ${r * b} flagged messages with the same spam probability, what is the expected spam count?`,
        r,
        "Multiply the sample size by the fraction of flags that are spam.",
      ],
    ],
  ];
}
