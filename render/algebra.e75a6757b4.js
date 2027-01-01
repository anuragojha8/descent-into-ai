import { aima, aiRows } from "./cs221.2c2baa81c8.js";
import { courses, extra, demo, plan } from "./mathLessons.76b32c4f3b.js";
// Companion lessons sit under the catalog's existing topic keys.
export const lessons = [
  [
    [
      "Vectors as instructions",
      "2.1–2.2",
      "Write a matrix product as a sum of columns. Which numbers come from the input?",
      "Okay, so we’ve somehow ended up running a factory. Machine A makes two gears and one casing an hour. B makes one gear and two casings. We run A for three hours and B for one. How much stuff did we make?",
      "You probably did this in your head. Three hours on A gives us six gears and three casings. Throw in B’s contribution and we’re at seven and five. Congratulations, you’ve multiplied a matrix by a vector. Put each machine’s hourly output in a column. The schedule tells us how many copies of each column to add. I’ll write column vectors sideways as pairs to save space.",
      "3(2, 1) + 1(1, 2) = (6, 3) + (1, 2) = (7, 5)",
      "In a linear layer with 3 inputs and 2 outputs, the weight matrix has shape 2 × 3. Each input scales a whole column. Each output is also a dot product with one row. These two views must agree.",
      "Can these machines produce (5, 7)? Can they produce (1, 0) with nonnegative hours?",
      "Write 2a + b = gears and a + 2b = casings. Eliminate b.",
      "For (5, 7), a = 1 and b = 3. For (1, 0), a = 2/3 and b = −1/3. The algebraic system has a solution in both cases. Only the first is a feasible schedule. A vector space permits negative coefficients even when the application does not.",
    ],
    [
      "Span, basis and coordinates",
      "2.4–2.6",
      "Find the two requirements for a basis. Explain why dropping either causes trouble.",
      "I ask you what happened at the factory. You say (3, 1). I say (7, 5). Before we pick a fight, what exactly were we counting?",
      "You counted hours. I counted parts. With u = (2, 1) and v = (1, 2), your three hours and one hour give me 3u + v. Let the two numbers range over all real values (our factory can now run backwards, apparently). Everything we can reach is called the span. A basis spans the space and is linearly independent. Spanning gives existence of coordinates. Independence gives uniqueness. If two coordinate lists represent the same vector, subtracting them gives a combination equal to zero. Independence forces every difference to vanish.",
      "[x]ᵦ = (3, 1)   ⇒   x = 3u + v = (7, 5)",
      "In a learned representation, changing basis changes coordinate values. A downstream linear map must compensate for that change to preserve its predictions. A new coordinate system alone does not create information.",
      "Add w = (3, 3). Give two coordinate triples for (7, 5). Does the larger set still span the plane?",
      "Compare w with u + v.",
      "The triples (3, 1, 0) and (2, 0, 1) both work. Since w = u + v, adding w preserves the span but destroys uniqueness. The original pair spans the plane because the determinant 2·2 − 1·1 = 3 is nonzero.",
    ],
    [
      "Linear maps and composition",
      "2.7–2.8",
      "Trace how the images of basis vectors determine a map. Locate the translation in an affine map.",
      "We’ve built a neural network with two linear layers. I’m going to make the rather uncharitable claim that we could’ve saved ourselves a layer. Let’s see if I can get away with it.",
      "A map T is linear when T(αu + βv) = αT(u) + βT(v) for all scalars and inputs. Write x = x₁e₁ + x₂e₂. Linearity gives T(x) = x₁T(e₁) + x₂T(e₂), so the basis images are precisely the columns. Take A with columns (2, 1), (1, 2), then score with row B = [1, −1].",
      "BA = [2 − 1, 1 − 2] = [1, −1]    •    BA(3, 1) = 2",
      "Check the long way. A gives (7, 5), then B gives 2. Maps act right to left. AB is undefined here. Stacking linear layers cannot add nonlinear expressiveness. Biases give an affine map, and adding a nonlinear activation changes the argument.",
      "Does T(x) = Ax + (1, 0) preserve midpoints? Is it linear?",
      "Evaluate T(0), then expand T((x + y)/2).",
      "T(0) = (1, 0), so linearity fails. The translation appears once on the left and twice at half weight on the right. Thus the map preserves midpoints. That property alone does not establish linearity.",
    ],
  ],
  [
    [
      "Elimination and pivots",
      "2.3",
      "For each row operation, explain how to reverse it. Why does that preserve solutions?",
      "We have two unknowns and two equations. Excellent. The first training example gives us x + 2y = 5. The second gives us 2x + 4y = 10. Look at that second one again.",
      "Subtract twice the first equation from the second. Both sides become zero, so the second example supplies no new constraint. A pivot is the leading nonzero entry in an echelon row. Its variable is determined once you choose the free variables.",
      "R₂ ← R₂ − 2R₁    ⇒    0 = 0    ⇒    (x, y) = (5 − 2t, t)",
      "Duplicate observations may affect how a least-squares fit weights a data point. They cannot create an independent feature direction. Count pivots after elimination, not nonzero rows before it.",
      "Change the second target to 11. Then instead change its coefficient of y to 5 as well. How many solutions in each case?",
      "Subtract 2R₁ in both cases and inspect the right side.",
      "With target 11 alone the last row says 0 = 1, so no solution exists. With coefficient 5 it says y = 1, hence x = 3. Substitution gives 3 + 2 = 5 and 6 + 5 = 11.",
    ],
    [
      "Independence and rank",
      "2.5–2.6",
      "Identify how to recover independent columns of the original matrix from pivot positions.",
      "We’re predicting sales. Someone’s given us three features — clicks, views and, in a spectacular feat of feature engineering, clicks plus views. What did we gain?",
      "Let a = (1, 0, 1), b = (0, 1, 1) and c = (1, 1, 2). The first two coordinates prove a and b are independent. Since c = a + b, the third column adds no direction. Rank is the dimension of the column space.",
      "Xw = w₁a + w₂b + w₃(a + b) = (w₁ + w₃)a + (w₂ + w₃)b",
      "The three-column model has rank 2. It can identify the two sums, even with infinitely many repeated samples of these rows. Selecting original pivot columns preserves their meaning. Row operations generally change the column vectors themselves.",
      "Append d = (0, 0, 1). Does rank increase? Can a matrix with 3 rows and 4 columns ever have 4 pivots?",
      "Try solving αa + βb = d using the first two coordinates.",
      "They force α = β = 0, which contradicts the last coordinate. Thus d adds a third direction. Rank is at most min(rows, columns), so a fourth pivot is impossible.",
    ],
    [
      "The invisible directions",
      "2.6–2.7",
      "Find the kernel and image of a map. Relate their dimensions to the input space.",
      "You and I train the same model. Our weights are wildly different. We compare predictions, row by row, and every single one matches. Where did the difference go?",
      "Call the difference between our weights z. Multiply it by X. You’ve just subtracted two identical lists of predictions, so Xz = 0. All the differences X can’t see make up its null space. If Xw = y, then X(w + z) = y. Conversely, subtract any two solutions and their difference lies in the null space. For a matrix with n columns and r pivots, each of the n − r free variables contributes one independent null direction.",
      "X = [a  b  a+b]   ⇒   X(−1, −1, 1) = 0    •    nullity = 3 − 2 = 1",
      "All weights (2 − t, 3 − t, t) predict 2a + 3b. A new row violating the feature relationship may distinguish them. Training predictions alone cannot settle which weights generalize.",
      "At a new row (1, 1, 3), compare predictions for t = 0 and t = 2. What if the row were (1, 1, 2)?",
      "Compute the row dot (−1, −1, 1).",
      "The first row gives 5 + t, hence 5 and 7. The second gives 5 for every t because it is orthogonal to the null direction.",
    ],
  ],
  [
    [
      "Measuring similarity",
      "3.1–3.4",
      "Separate the definition of an inner product from the Euclidean formula used here.",
      "You search for a paper. One result points in exactly the same direction as your query. Another points a little off to the side but has a much longer embedding. I can get either paper to win. How?",
      "For real vectors use uᵀv = Σᵢ uᵢvᵢ and length ‖u‖ = √(uᵀu). For nonzero vectors the angle satisfies cos θ = uᵀv/(‖u‖‖v‖). With query (1, 0), compare a = (2, 2) and b = (1, 0).",
      "Dot scores: 2 and 1    •    Cosines: 1/√2 and 1",
      "Dot product favors a, while cosine favors b. Normalizing both vectors removes the magnitude signal. Decide whether that signal is meaningful before building a retrieval index. The zero vector has no defined direction.",
      "Which candidate is nearer in Euclidean distance? Prove cosine and distance rankings agree after unit normalization.",
      "Expand (u − v)ᵀ(u − v).",
      "Distances are √5 and 0, so b wins. For unit vectors, squared distance = 1 − 2uᵀv + 1 = 2 − 2 cos θ. Minimizing this is equivalent to maximizing cosine.",
    ],
    [
      "Projection onto a line",
      "3.6 and 3.8",
      "Find the equation that makes the residual perpendicular to the line.",
      "I’d like to predict (1, 3). Unfortunately, the only thing my model knows how to do is multiply (2, 1) by a number. How close can we get?",
      "Write the prediction as tu. For the closest point, the residual r = y − tu must have zero component along u. Otherwise moving along u could remove that component. Solve uᵀ(y − tu) = 0 for t.",
      "t = (uᵀy)/(uᵀu) = 5/5 = 1    ⇒    r = (−1, 2)",
      "For any other coefficient s, y − su = r + (t − s)u. The two terms are orthogonal, so the squared error is ‖r‖² + (t − s)²‖u‖². This proves the minimum is unique for u ≠ 0. It is the one-feature version of regression.",
      "Replace u with 2u. Which of the coefficient, fitted vector and residual change?",
      "The numerator doubles while the denominator quadruples.",
      "The coefficient halves to 1/2. The fitted vector remains (2, 1) and the residual remains (−1, 2). A coefficient depends on units even when predictions do not.",
    ],
    [
      "Orthonormal bases and QR",
      "3.5–3.6 and 3.8",
      "Work through Gram–Schmidt with two columns. Track the coefficients you subtract.",
      "Remember how changing the basis kept the factory output intact? Let’s be a little more demanding this time. I want the axes perpendicular, each of length one, and I’d like to keep every prediction I could make before.",
      "Start with a = (1, 1) and b = (1, 0). Normalize a to q₁ = (1, 1)/√2. Remove its contribution to b by subtracting (q₁ᵀb)q₁ = (1/2, 1/2). Normalize the remainder to obtain q₂ = (1, −1)/√2.",
      "a = √2 q₁    •    b = (q₁ + q₂)/√2    ⇒    X = QR",
      "Q holds the unit directions. R holds the coefficients above, with a zero below the diagonal. Since QᵀQ = I, the projection onto its columns is QQᵀy. Thin Q may be rectangular, so QQᵀ need not be the identity. Production QR commonly uses Householder reflections for numerical stability.",
      "What happens if b = 3a? Why can a routine that blindly divides by the remainder length fail?",
      "Project 3a onto q₁.",
      "The projection is 3a itself. The remainder has zero norm, so no second unit vector exists in the column space. Detect dependence before normalizing.",
    ],
  ],
  [
    [
      "Least squares from geometry",
      "3.8 and 9.1–9.2",
      "Connect a geometric projection to the regression objective. Read the probabilistic assumptions separately.",
      "Draw a line through (0, 1), (1, 2) and (2, 2). Go on. Once we’ve made peace with the fact that we’re going to miss, how do we miss by as little as possible under squared error?",
      "Here’s the bit I like. We draw a line on a sheet of paper, then solve the problem in three dimensions. Why three? We made three predictions. Stack them into one vector. The intercept contributes a multiple of (1, 1, 1) and the slope contributes a multiple of (0, 1, 2). Put those columns in X. Write β = (intercept, slope). Every possible prediction lies in the plane spanned by the columns of X in observation space. At the best fit both columns must be perpendicular to y − Xβ.",
      "XᵀXβ = Xᵀy   ⇒   3a + 3b = 5,  3a + 5b = 6   ⇒   b = 1/2,  a = 7/6",
      "Subtract the equations to get 2b = 1. Substitution gives the intercept. The residual is (−1/6, 1/3, −1/6). It sums to zero and its dot product with x is zero. These checks also diagnose bugs in a fitted linear model.",
      "What is the sum of squared errors? Why would a model without an intercept lose the zero-sum guarantee?",
      "The sum of residuals is their inner product with the all-ones vector.",
      "The squared errors sum to 1/36 + 1/9 + 1/36 = 1/6. Without a constant column or equivalent combination, orthogonality to the column space says nothing about the residual sum.",
    ],
    [
      "Solving without an inverse",
      "3.8 and 9.2",
      "Compare the normal equations with the projection expression. Identify which matrix must have independent columns.",
      "At this point it’s awfully tempting to stick an inverse in front of Xᵀy, call it a day and go get coffee. Before we do that, what did we actually need the computer to calculate?",
      "For full column rank write the thin QR factorization X = QR. The projection is QQᵀy and the prediction is QRβ. Equate them, multiply by Qᵀ and use QᵀQ = I. This leaves a triangular system.",
      "Rβ = Qᵀy    •    2a + b = 5,  3b = 6    ⇒    b = 2,  a = 3/2",
      "Here the second row gives the slope immediately. Substitute upward to solve the first row. This works without explicitly constructing an inverse. With dependent columns use a rank-aware least-squares solver such as an SVD-based method to obtain a minimum-norm solution.",
      "For X with 100 rows and 4 independent columns, give the thin Q and R shapes. Where do the unexplained components of y go?",
      "Q needs one orthonormal column per independent direction.",
      "Q is 100 × 4 and R is 4 × 4. Qᵀy contains four coordinates. The residual (I − QQᵀ)y lies in a 96-dimensional orthogonal complement.",
    ],
    [
      "When tiny errors matter",
      "2.3 and 9.2",
      "Revisit elimination and regression. Use this numerical extension to decide when to trust the coefficients.",
      "Our model gets every training example exactly right. I change one reading by 0.01. A weight goes from 1 to 11. The model still gets every example exactly right. So, um, how much faith do we have in that 11?",
      "Take equations a + b = 2 and a + (1 + ε)b = 2 + ε. Their solution is (1, 1). Perturb only the second target by δ. Subtracting the first equation from the second gives εb = ε + δ.",
      "b = 1 + δ/ε    •    a = 1 − δ/ε",
      "With ε = 0.001 and δ = 0.01, the new solution is (−9, 11). The residual is still zero. In the 2-norm, a full-rank matrix has condition number σmax/σmin. Forming XᵀX squares that ratio. QR avoids this extra amplification but cannot recover information missing from the data.",
      "If ε is divided by ten while δ stays fixed, predict the coefficient change. What happens at ε = 0?",
      "Compare δ/ε before and after.",
      "The change from the original coefficient grows tenfold. At zero, identical rows give infinitely many solutions if δ = 0 and inconsistent equations otherwise. Distinguish sensitivity of the problem from errors introduced by a solver.",
    ],
  ],
];

const reveal = (name, body) =>
  `<details><summary>${name}</summary>${body}</details>`;
const experiments = [
  [
    "Build an output",
    "A makes (2 gears, 1 casing) an hour. B makes (1 gear, 2 casings). Give one of A’s hours to B. Before you touch the sliders, what do we gain? What do we lose?",
    ["Hours A", 0, 4, 3, 1],
    ["Hours B", 0, 4, 1, 1],
  ],
  [
    "Collapse a plane",
    "The columns are (2, 1) and (4, t). Find the value of t where the shaded area vanishes. Which outputs become unreachable?",
    ["t", -2, 6, 4, 0.25],
  ],
  [
    "Drop a perpendicular",
    "Project (x, y) onto the line through (2, 1). Can you make the dashed residual disappear? Can you make the projection zero?",
    ["x", -4, 4, 3, 1],
    ["y", -4, 4, -1, 1],
  ],
  [
    "Stress a fit",
    "Solve a + b = 2 and a + (1 + ε)b = 2 + ε + δ. Hold the target error δ fixed and shrink ε. Watch the point (a, b) move along the first line.",
    ["ε", 0.001, 0.02, 0.005, 0.001],
    ["δ", -0.01, 0.01, 0.004, 0.001],
  ],
];
function experiment(root, i) {
  const [name, task, ...controls] = experiments[i];
  root.innerHTML = `<b>${name}</b><p>${task}</p><div class="bench"><div></div><div>${controls.map(([key, min, max, v, step]) => `<label>${key}<output></output><input type="range" min="${min}" max="${max}" value="${v}" step="${step}"></label>`).join("")}<div class="result" aria-live="polite"></div></div></div>`;
  const draw = () => {
    const [x, y] = Array.from(root.querySelectorAll("input"), (el) => {
      el.previousElementSibling.value = el.value;
      return +el.value;
    });
    const violet = "#b3a5ff",
      green = "#65debb",
      white = "#f5f5ff",
      k = [10, 17, 20, 8][i],
      ox = [57, 80, 150, 150][i],
      oy = [158, 124, 100, 100][i];
    const point = ([a, b]) => [ox + k * a, oy - k * b],
      zero = [0, 0];
    let svg = "";
    function line(a, b, c, dash = false) {
      const [u, v] = point(a),
        [w, z] = point(b);
      svg += `<line x1="${u}" y1="${v}" x2="${w}" y2="${z}" stroke="${c}" stroke-width="${dash ? 1 : 2}" stroke-dasharray="${dash ? "4 4" : "none"}"/><circle cx="${w}" cy="${z}" r="3" fill="${c}"/>`;
    }
    let message;
    const fmt = (n) => +n.toFixed(3);
    if (i < 2) {
      const a = i ? [2, 1] : [2 * x, x],
        b = i ? [4, x] : [y, 2 * y],
        sum = [a[0] + b[0], a[1] + b[1]];
      svg += `<polygon points="${[zero, a, sum, b].map(point).join(" ")}" fill="#928aff22"/>`;
      line(a, sum, green, true);
      line(b, sum, violet, true);
      line(zero, sum, white);
      line(zero, a, violet);
      line(zero, b, green);
      if(!i){
        const tag=([px,py],dx,dy,color,text)=>`<text x="${px+dx}" y="${py+dy}" fill="${color}" font-size="12" stroke="#14151c" stroke-width="3" paint-order="stroke">${text}</text>`;
        svg+=tag(point(a),4,16,violet,"A")+tag(point(b),-16,-4,green,"B")+tag(point(sum),9,-8,white,"A + B")+tag([240,oy],0,17,"#bdc1d1","gears")+tag([ox,0],-20,15,"#bdc1d1","casings");
      }
      message = i
        ? `Area = |2t − 4| = ${Math.abs(2 * x - 4)}<br>Rank ${x === 2 ? "1 · only multiples of (2, 1)" : "2 · full plane"}`
        : `A (${a.join(", ")}) + B (${b.join(", ")})<br>${sum[0]} gears · ${sum[1]} casings`;
    } else if (i === 2) {
      const t = (2 * x + y) / 5,
        p = [2 * t, t];
      line([-8, -4], [8, 4], "#686a80");
      line(zero, [x, y], violet);
      line(zero, p, green);
      line(p, [x, y], white, true);
      message = `Projection (${fmt(2 * t)}, ${t})<br>Distance ${fmt(Math.hypot(x - 2 * t, y - t))}`;
    } else {
      const t = y / x;
      line([-12, 14], [16, -14], "#686a80");
      line([1, 1], [1 - t, 1 + t], green);
      line(zero, [1, 1], violet);
      message = `a = ${fmt(1 - t)} · b = ${fmt(1 + t)}<br>Residual norm = 0`;
    }
    root.querySelector(".bench div").innerHTML =
      `<svg viewBox="0 0 300 200" role="img" aria-label="${name}"><defs><pattern id="agGrid" width="${k}" height="${k}" x="${ox}" y="${oy}" patternUnits="userSpaceOnUse"><path d="M0 ${k}V0H${k}" stroke="#30313c" fill="none"/></pattern></defs><rect width="300" height="200" fill="url(#agGrid)"/><path d="M0 ${oy}h300M${ox} 0v200" stroke="#585966"/>${svg}</svg>`;
    root.querySelector(".result").innerHTML = message;
  };
  root.oninput = draw;
  draw();
}
const labs = [
  `import numpy as np

def solve(A, b):
    U, y = A.astype(float), b.astype(float)
    n = len(y)
    tol = np.finfo(float).eps * n * np.linalg.norm(U, np.inf)
    for j in range(n):
        p = j + np.argmax(abs(U[j:, j]))
        if abs(U[p, j]) <= tol:
            raise ValueError("Singular or numerically unresolved")
        U[[j,p]] = U[[p,j]]
        y[[j,p]] = y[[p,j]]
        for i in range(j+1, n):
            f = U[i,j] / U[j,j]
            U[i,j:] -= f * U[j,j:]
            y[i] -= f * y[j]
    x = np.zeros(n)
    for j in reversed(range(n)):
        x[j] = (y[j] - U[j,j+1:] @ x[j+1:]) / U[j,j]
    return x

rng = np.random.default_rng(42)
for n in range(2,22):
    A = rng.normal(size=(n,n))
    b = rng.normal(size=n)
    x = solve(A,b)
    assert np.linalg.norm(A@x-b)/np.linalg.norm(b) < 1e-9
    np.testing.assert_allclose(x, np.linalg.solve(A,b), atol=1e-9)
try:
    solve(np.array([[1,2],[2,4]]), np.array([1,2]))
except ValueError:
    pass
else:
    raise AssertionError("Missed singular matrix")`,
  `import numpy as np
import matplotlib.pyplot as plt

t = np.linspace(-1,1,51)
y = 1 + 2*t + .05*np.cos(9*t)
for x in (t, 1 + .001*t):
    X = np.column_stack([np.ones(len(x)), x])
    Q,R = np.linalg.qr(X, mode="reduced")
    qr = np.linalg.solve(R, Q.T@y)
    ref = np.linalg.lstsq(X,y,rcond=None)[0]
    np.testing.assert_allclose(qr,ref,atol=1e-8)
    w = np.zeros(2)
    rate = 1 / np.linalg.norm(X,2)**2
    for _ in range(2000):
        w -= rate * X.T@(X@w-y)
    print(np.linalg.cond(X), qr, ref, w)
    for name,b in [("QR",qr),("GD",w)]:
        plt.plot(t,y-X@b,label=name)
    plt.xlabel("Original t")
    plt.ylabel("Residual")
    plt.legend()
    plt.show()`,
];
function support(s) {
  const i = s.k;
  switch (s.kind) {
    case "pre":
      return (
        `<h2>How rusty are we? · 15 min</h2><p>Solve 2a + b = 7 and a + 2b = 5. Expand ∑ᵢ wᵢxᵢ for w = (2, −1), x = (3, 4). Give the input and output dimensions of a map that turns three measurements into two scores.</p>` +
        reveal(
          "Check all three",
          "Subtract the first equation from twice the second. Then 3b = 3, so b = 1 and a = 3. The sum is 6 − 4 = 2. The map goes from ℝ³ to ℝ². If stuck, revisit MML §§2.1–2.2 and repeat with a new pair of inputs.",
        )
      );
    case "reading":
      return "<h2>Connect the chapters · 60 min</h2><p>Pick one basis exercise from chapter 2 and one projection exercise from chapter 3. Solve each twice, first with a diagram and then with equations. Record the exercise numbers and the point where the two methods agree.</p><p>Close the book. Explain why a redundant set can describe every point in a plane yet give several coefficient vectors for the same best fit. Use lesson 02 to construct an example.</p>";
    case "coding":
      return (
        `<h2>${i ? "Two ways to fit the same data" : "A solver you can break"} · 90 min</h2><p>${i ? "Use 51 evenly spaced t values from −1 to 1 and y = 1 + 2t + 0.05 cos(9t). Include an intercept. Fit twice with x = t and x = 1 + 0.001t. Predict which run will struggle after 2,000 gradient updates." : "Start with rows (0, 2) and (1, 3) and target (4, 7). Expect (1, 2). Then use seed 42 and standard normal entries for sizes 2 through 21. Report the largest ‖Ax − b‖₂ / ‖b‖₂ and the largest difference from NumPy."}</p>` +
        reveal(
          "Implementation hint",
          i
            ? "For half the squared error, use gradient Xᵀ(Xw − y) and step size 1/‖X‖₂². The matrix norm here is the largest singular value."
            : "Pick the largest absolute pivot among remaining rows. Swap the targets too. Test for a negligible pivot before dividing.",
        ) +
        reveal(
          "Compare with reference Python",
          "<pre>" +
            labs[i].replaceAll("<", "&lt;") +
            "</pre>" +
            (i
              ? "Both designs span the same space. QR should yield matching predictions across designs. The second slope is about 2,000 and the intercept about −1,999. Gradient descent barely moves along the weak direction. Center and rescale x, then repeat."
              : "A small residual certifies a fit to the equations. To test coefficient sensitivity, rerun with nearly identical rows and perturb one target."),
        )
      );
    case "written":
      return i === 2
        ? reveal("Hint", "How many distinct constraints survive elimination?") +
            reveal(
              "Worked solution",
              "Row two is twice row one, including the target. Rank is 1. Set x₂ = s and x₃ = t. Then x₁ = 1 − 2s − 3t. All solutions are (1,0,0) + s(−2,1,0) + t(−3,0,1). The last two vectors are independent by their final coordinates. Each maps to zero, while the first maps to (1,2).",
            )
        : reveal(
            "Hint",
            "Take a dot product of the residual with each column.",
          ) +
            reveal(
              "Worked solution",
              "The closest point has residual perpendicular to every column, so Xᵀ(y − Xw) = 0. Expand to get XᵀXw = Xᵀy. For any displacement d, squared error increases by ‖Xd‖² because the cross term vanishes. Thus uniqueness requires and follows from a trivial kernel. Solve Rw = Qᵀy by back substitution for full column rank. This avoids computing a whole inverse and forming the more poorly conditioned Gram matrix.",
            );
    case "milestone":
      return (
        "<p>" +
        [
          "Draw a map with a nonzero kernel. Explain aloud why two inputs can share an output and why the projected output is still unique.",
          "Save both derivations, your seeded test results, and the residual plots. Explain one failed test and how you diagnosed it.",
          "Take the mastery test below before checking this off. In seven days, repeat with y = (2, 1, 3). Check that the residual is zero.",
        ][i] +
        "</p>"
      );
    case "gate":
      return (
        `<h2>Closed book · 15 min</h2><p>Let X have columns (1, 0, 1) and (0, 1, 1). Let y = (1, 2, 0).</p><ol><li>3 min · State the shape, maximum and actual rank, and kernel. Describe the image.</li><li>5 min · Derive the normal equations from geometry and solve for w.</li><li>4 min · Compute the projection and residual. Verify orthogonality and prove minimality.</li><li>3 min · Replace column two by column one plus 0.001 times the original column two. What happens to the fit and weights?</li></ol><p>Give yourself a point for each right answer and another for explaining why it works. “It looked familiar” gets us precisely zero on the second count. Aim for 8/8 unaided. Come back tomorrow for the ones you missed.</p>` +
        reveal(
          "Score your work",
          "<p>1 · X is 3 × 2, rank at most 2 and exactly 2 by the top identity block. Kernel {0}. Its plane is z = x + y.</p><p>2 · Xᵀ(y − Xw) = 0 gives rows (2,1) and (1,2) with targets (1,2). Thus w = (0,1).</p><p>3 · Projection (0,1,1), residual (1,1,−1). Both column dot products vanish. Changing w by d adds ‖Xd‖² to squared error.</p><p>4 · The plane stays fixed. Weights (−1000,1000) cancel the duplicated first column and recover the original second. Small changes along that second direction now require large changes in coefficients.</p>",
        )
      );
    case "resource":
      return (
        "<p>" +
        [
          "Use §3.8 to reconstruct the projector onto a line. Show that projecting twice changes nothing.",
          "Watch the lecture on column space and nullspace. Pause before elimination and predict the number of free variables.",
          "Watch the change of basis explanation. Draw the same vector in the standard and machine bases from lesson 02.",
        ][i] +
        "</p>"
      );
  }
}
export function mountAlgebra(paper, s, url, id) {
  const ai = !!aiRows[id];
  if (ai) url = aima;
  const content = courses[id] || lessons;
  const root = document.createElement("section");
  root.className = "algebra";
  paper.querySelector("#answer")?.previousElementSibling.before(root);
  if (!root.isConnected) paper.querySelector(".actions").before(root);
  if (s.kind !== "topic") {
    root.innerHTML = id === "m1" ? support(s) : extra(id, s, reveal);
    return;
  }
  const i = s.k;
  paper.querySelector("h1 + p")?.remove();
  root.innerHTML =
    `<div class="pace"></div>${ai && i === 0 ? '<button class="iris warmup">Start with pre-math · 20 min →</button>' : ""}${i === 0 && id !== "m1" ? reveal("Plan your study time", plan(id)) : i === 0 ? "<p>I want to show you how two people can train a model, disagree on every single weight and still make identical predictions. We’ll get there. First, we need a couple of machines.</p>" + reveal("Plan your 14 hours", "Allow 15 min for prep, 6 h for four topics, 1 h for book exercises, 3 h for coding, 90 min for derivations, 1 h for selected videos, 1 h for checkpoints and 15 min for the test. Use the notes pane for predictions.") : ""}<div class="experiment"></div>` +
    content[i]
      .map(
        ([title, sec, read, why, work, formula, ai, q, hint, answer], j) =>
          `<details class="lesson" ${j ? "" : "open"}><summary><span class="iris">${String(3 * i + j + 1).padStart(2, "0")}</span> &nbsp; ${title}</summary><p>${why}</p><div class="assignment"><a target="_blank" rel="noopener" href="${url}">${ai ? "AIMA · 4th US ed." : "Mathematics for Machine Learning"} §${sec} ↗</a><br>${read}</div><p>${work}</p><div class="formula">${formula}</div><p>${ai}</p><div class="label">TRY IT WITHOUT NOTES</div><p>${q}</p>${reveal("Hint", hint)}${reveal("Worked answer", answer)}<button class="checkLesson"></button></details>`,
      )
      .join("") +
    "<p>Close the book. Can you explain what happened when you moved the sliders and solve all three problems again? If yes, mark the topic complete.</p>";
  const warm = root.querySelector(".warmup");
  if (warm)
    warm.onclick = () =>
      document.querySelector("#outlinePane .chapter").click();
  if (id !== "m1") demo(root.querySelector(".experiment"), id, i);
  else experiment(root.querySelector(".experiment"), i);
  track(root, i, content, id);
}

// Practice is independent of the catalog's graded steps.
let ticker;
export function stopClockDisplay() {
  clearInterval(ticker);
}
function track(root, i, lessons, id) {
  const panel = root.querySelector(".pace");
  const cards = [...root.querySelectorAll(".lesson")];
  const checks = [...root.querySelectorAll(".checkLesson")];
  const key = "descent." + id + ".practice.";
  const clockKey = key + "timer." + i;
  const duration = 1800000;
  let end = Number(localStorage.getItem(clockKey)) || 0;
  panel.innerHTML = `<div class="flex"><strong></strong><button class="auto start"></button><button class="reset" aria-label="Reset timer">↺</button></div><div class="segments"></div><button class="jump"></button>`;
  const start = panel.querySelector(".start"),
    reset = panel.querySelector(".reset"),
    jump = panel.querySelector(".jump");
  function clock() {
    const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    reset.hidden = !end;
    start.textContent = !end
      ? "Start 30 min"
      : end < 0
        ? "Resume · " + format(Math.ceil(-end / 1000))
        : seconds
          ? "Pause · " + format(seconds)
          : "Time’s up · Go again";
    if (end <= Date.now()) stopClockDisplay();
  }
  function format(s) {
    return [Math.floor(s / 60), s % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":");
  }
  function save(value) {
    stopClockDisplay();
    end = value;
    localStorage.setItem(clockKey, String(end));
    clock();
    if (end > Date.now()) ticker = setInterval(clock, 1000);
  }
  start.onclick = () => {
    const now = Date.now();
    save(end > now ? now - end : now + (end < 0 ? -end : duration));
  };
  reset.onclick = () => save(0);
  function paint() {
    const done = lessons
      .flat()
      .map((_, j) => localStorage.getItem(key + j) === "1");
    const next = checks.findIndex((_, j) => !done[i * 3 + j]);
    const count = done.filter(Boolean).length;
    panel.querySelector("strong").textContent = "Practice · " + count + "/12 unaided";
    panel.querySelector(".segments").innerHTML = done
      .map(
        (ok, j) =>
          `<span class="${ok ? "solved" : Math.floor(j / 3) === i ? "here" : ""}"></span>`,
      )
      .join("");
    jump.textContent =
      next < 0
        ? "✓ All three solved · Finish topic ↓"
        : "Up next · " + lessons[i][next][0] + " ↓";
    jump.onclick = () => {
      if (next >= 0) cards[next].open = true;
      (cards[next] || root.nextElementSibling).scrollIntoView({
        block: "start",
      });
    };
    checks.forEach((btn, j) => {
      const index = i * 3 + j,
        ok = done[index];
      btn.textContent = ok
        ? "✓ Solved unaided · Undo"
        : "I solved this unaided";
      btn.setAttribute("aria-pressed", String(ok));
      btn.onclick = () => {
        localStorage.setItem(key + index, ok ? "0" : "1");
        document.dispatchEvent(new Event("practicechange"));
        const pending = paint();
        if (!ok) {
          if (end) save(0);
          if (pending >= 0) cards[pending].open = true;
        }
      };
      let status = btn.nextElementSibling;
      if (!status) {
        status = document.createElement("div");
        status.role = "status";
        btn.after(status);
      }
      status.textContent = ok
        ? count === 12
          ? "12 out of 12. Ready for the closed-book test?"
          : next < 0
            ? "Three for three. Explain the experiment, then mark the topic complete."
            : count + " of 12 solved · Next up, " + lessons[i][next][0]
        : "";
    });
    return next;
  }
  const first = paint();
  cards.forEach((card, j) => (card.open = j === Math.max(0, first)));
  save(end);
}
