import { aiRows, aiDemos, aiLabs, aiGuide, warmups, aima } from "./cs221.2c2baa81c8.js";
// Each row follows the ten lesson fields used by Linear Algebra Foundations.
function course(text) {
  const rows = text
    .trim()
    .split("\n")
    .map((row) => row.split("|"));
  return [0, 3, 6, 9].map((i) => rows.slice(i, i + 3));
}
export const courses = {
  ...Object.fromEntries(
    Object.entries(aiRows).map(([id, text]) => [id, course(text)]),
  ),
  m2: course(`
The directions that survive|4.2|Draw a vector before and after multiplying by a matrix. What exactly has to stay put?|I rotate your photograph by 90 degrees. Find me a nonzero arrow in the picture that still points along its old line. Take your time. We’re going to be here a while.|A real eigenvector stays on the same line. It can grow, flip or even collapse to zero. A quarter turn has no such real direction. Try A with rows (3,1) and (1,3) instead. Add the columns, then subtract them.|A(1,1) = 4(1,1)   •   A(1,−1) = 2(1,−1)|Repeatedly apply A to (1,0). The two components start equal in the eigenbasis. Their ratio doubles each round. Normalize between rounds and you’ve got the beginnings of power iteration.|For A with rows (3,1),(1,3), what happens if power iteration starts at (1,−1)?|Which component has coefficient zero?|It stays on the second line. Multiplying zero by four a hundred times still gives zero. Exact arithmetic never discovers the leading direction. 
Finding the stretch|4.1–4.2|Find the step where the determinant enters. Why can’t we simply invert A − λI?|I’ve very generously handed you the eigenvectors. What happens when I stop doing that?|Move λv to the left. We need a nonzero vector in the kernel, so A − λI must be singular. With diagonal entries 3 and off-diagonals 1, expand the two-by-two determinant.|(3 − λ)² − 1 = 0   ⇒   λ = 4 or 2|Check the sum against the trace and product against the determinant. Cheap sanity checks are lovely when your covariance code has quietly swapped two axes. They won’t catch every bug.|Find both eigenvalues for rows (5,2),(2,5). Which direction grows fastest?|Try the sum and difference of the columns.|The polynomial is (5 − λ)² − 4. Roots 7 and 3 sum to 10 and multiply to 21. The sum direction (1,1) grows by seven.
Throwing away an axis|4.4|Explain why the transpose undoes the change of basis for a symmetric matrix’s orthonormal eigenbasis.|Suppose I let you keep one number per photograph. You get to choose what the number means. Suddenly the choice of axes matters quite a bit.|For a real symmetric matrix choose orthonormal eigenvectors as columns of Q. Then AQ = QΛ. Multiply by Qᵀ. Reading right to left, we change coordinates, scale each one and come home.|A = QΛQᵀ   •   x̂ = q₁(q₁ᵀx)|With q₁ = (1,1)/√2, the code for (3,1) is 4/√2. Decoding gives (2,2). We’ve lost (1,−1). Whether that was noise or the only interesting bit depends on the task.|Project (3,1) onto the line through (1,1). How much squared error did you buy?|Square the length of the discarded vector.|The projection is (2,2). The squared distance is 1² + (−1)² = 2. The discarded part is orthogonal to the kept direction.
A suspiciously nice matrix|4.3|Locate the positive definite assumption. Try weakening it to semidefinite.|Can a matrix full of negative entries in its off-diagonal positions still be positive semidefinite? Absolutely. The adjective is doing rather specific work here.|For a real symmetric A ask whether xᵀAx is nonnegative for every x. Take rows (1,−1),(−1,1). Expand the quadratic and complete the square.|xᵀAx = x₁² − 2x₁x₂ + x₂² = (x₁ − x₂)²|Use this as a loss on two model scores. We penalize disagreement. We could add a million to both scores and the loss wouldn’t notice.|For loss (x₁ − x₂)² give a nonzero zero-cost vector. Is its quadratic form positive definite?|Make the two scores agree.|Try (7,7). The cost vanishes, so the form is semidefinite. Strict positivity would require positive cost for every nonzero input.
Gram matrices|4.3 and 4.5|Write down the shape of XᵀX before computing any entries.|We’ve got 100 features and six examples. Someone would like to invert XᵀX. I have some unfortunate news.|X sends a 100-vector into six dimensions. At least 94 independent directions disappear. Multiplying by Xᵀ afterwards won’t resurrect them. Also, the quadratic form has a wonderfully boring interpretation.|zᵀXᵀXz = (Xz)ᵀ(Xz) = ‖Xz‖²|Ridge adds λI. Every unit direction now costs at least λ for λ positive. We’ve chosen a preference for smaller weights. We haven’t collected 94 more observations.|For X with six rows and 100 columns, how many zero eigenvalues must XᵀX have at minimum?|Bound the rank before subtracting from 100.|At least 94. The two matrices have identical kernels by the squared norm identity. Equality holds when all six rows are independent.
The shape of a loss|4.4 and 5.7|Read a quadratic form in its eigenbasis. What does the sign of each coefficient tell you?|You’ve found a point where the gradient is zero. Do we celebrate? Give me a minute to check the floor.|For f = ½xᵀHx with H symmetric, substitute x = Qz. Orthogonality cancels the rotations. Along eigenvector i the loss is a one-variable parabola with curvature λᵢ.|f = ½ Σᵢ λᵢ zᵢ²|If one direction climbs and another falls, we’re on a saddle. Two positive but wildly different curvatures give a narrow valley. Remember that valley when we get to learning rates.|At the origin classify f = 2x² − 3y² and identify its Hessian eigenvalues.|Differentiate twice along each axis.|The diagonal Hessian has entries 4 and −6. Moving along x increases loss and moving along y decreases it. The origin is a saddle.
Rectangles welcome|4.5|Track the input and output spaces of U and V. Write the thin shapes.|A 5 × 2 matrix takes a pair and gives me five numbers. Asking whether its output points along its input is a slightly awkward question. They don’t even live in the same room.|Diagonalize XᵀX. For each positive eigenvalue σ², take a unit eigenvector v and set u = Xv/σ. Squaring its length gives one. Different v’s give orthogonal u’s because vᵢᵀXᵀXvⱼ vanishes.|Xvᵢ = σᵢuᵢ   •   X = UΣVᵀ|For full column rank here, thin U is 5 × 2, Σ and V are 2 × 2. The right vectors describe feature directions and the left vectors describe patterns across examples.|For a rank-three 8 × 5 matrix give the compact SVD shapes and number of positive singular values.|Keep just the positive modes.|U is 8 × 3, Σ is 3 × 3 and Vᵀ is 3 × 5. Three singular values are positive. A thin five-column U would also include two zero modes.
The price of compression|4.6|Compare the spectral and Frobenius errors after truncation.|You’re allowed two terms. The singular values are 9, 4 and 3. How much damage will throwing out the last one do?|Each unit outer product uᵢvᵢᵀ has Frobenius norm one. Their pairwise inner products are zero. Pythagoras therefore applies to the entire matrix. Truncated SVD achieves the smallest possible Frobenius error at rank k.|‖X − Xₖ‖²_F = Σᵢ₍ᵢ>ₖ₎ σᵢ²|Our squared error is 9 out of 106. The ordinary error is 3. Mixing those two numbers makes for a very impressive and entirely fictitious improvement in a compression benchmark.|Singular values are 9, 4, 3. At rank one find Frobenius error and spectral error.|One measures the entire tail. The other looks at its biggest stretch.|The tail contributes 16 + 9 = 25. Frobenius error is 5. The worst discarded stretch is 4.
PCA in three lines|10.1–10.3|Derive the connection between variance retained and squared error discarded.|Suppose everybody in our dataset earns a million rupees plus or minus ten. Does a million tell you much about how people differ?|Subtract the training mean from every row to form Z. Project onto a unit v. The scores Zv have mean zero, so their sample variance is the sum of their squares divided by n − 1. Expand v in the eigenbasis of S.|S = ZᵀZ/(n − 1)   •   vᵀSv = Σᵢ λᵢcᵢ² ≤ λ₁|The squared coefficients sum to one. Putting all the weight on the largest eigenvalue hits the bound. The first right singular vector of Z does exactly that.|For five centered observations with singular values 6 and 2, find the top sample variance and fraction retained.|Divide squared singular values by four.|The variances are 9 and 1. The first component retains 9/10. Its sign can flip without changing the reconstruction.
Read the ellipse|6.4–6.5|Find the covariance of a projection onto a unit direction.|We measured two features. Both have variance five. Apparently we can’t prefer either axis. Could a diagonal do better?|Let S have rows (5,4),(4,5). For a weight vector w expand Var(wᵀx) including the cross term. Equal positive weights add the shared variation. Opposite weights cancel it.|Var(wᵀx) = 5w₁² + 8w₁w₂ + 5w₂²|Unit sum and difference directions yield 9 and 1. A Gaussian contour has semiaxes proportional to standard deviations, so it stretches three times as far in the first direction.|For covariance rows (5,−4),(−4,5), which way does the long axis tilt? Give its variance.|Reverse the sign of the cross term.|The unit difference direction now has variance 9. The ellipse slopes down to the right. The coordinate variances haven’t changed.
The centimetre scandal|6.4 and 10.2|Check what scaling one column does to covariance and cross-covariance.|I’ve discovered a remarkably cheap way of making height dominate PCA. Measure it in millimetres.|Changing units multiplies one feature by a factor c. Its variance picks up c twice. A covariance with an unchanged feature picks it up once. In matrix form apply the diagonal scaling D on both sides.|Cov(Dx) = DSDᵀ|Independent features with variances 1 and 4 switch order if we multiply the first by ten. Standardizing each feature to unit variance removes this units effect. It can also promote a very noisy feature.|Scale feature one by 3. Starting covariance rows are (2,1),(1,4). Give the new matrix.|Count how many times feature one appears in each entry.|The rows become (18,3),(3,4). Correlation remains 1/√8 because the standard deviation of feature one also triples.
Whitening and its discontents|4.4 and 6.5|Use the covariance transformation rule to undo both rotation and scaling.|We’ve turned the ellipse into a circle. Before we congratulate ourselves, what happened to the really thin axis?|Rotate centered observations into the eigenbasis, where covariance is Λ. Divide each coordinate by its standard deviation. Multiplication on both sides gives identity on the positive modes.|z = Λ⁻¹ᐟ²Qᵀ(x − μ)   •   Cov(z) = I|Variance 0.0001 means multiplying by 100. If that coordinate was sensor noise, we just gave it a microphone. Drop tiny modes or add a floor and accept imperfect whitening.|With variances 9 and 0.01 in the eigenbasis, whiten the centered coordinates (6,0.2). What if the second variance vanishes?|Use standard deviations.|Divide by 3 and 0.1 to get (2,2). A zero mode cannot be rescaled to unit variance. Drop it and whiten on the remaining subspace.
`),
  m3: course(`
Which knob do I turn?|5.1–5.2|Derive a directional derivative by substituting x + tv and differentiating in t.|The model has two knobs. I’ll let you turn them both, but your total move has length one. Which way gives the steepest immediate drop?|Take f(x,y) = x² + 4y² at (2,1). Holding one variable still at a time gives partials 4 and 8. A tiny move h along v changes the loss by approximately h times their dot product with v.|Dᵥf = ∇fᵀv = ‖∇f‖ cos θ for unit v|The smallest cosine is −1. Walk opposite the gradient. The word immediate is doing a fair amount of work. Take a sufficiently enormous step and you can end up considerably worse off.|At (2,1) for f = x² + 4y², find a unit direction of zero first-order change. Is the actual change zero?|Find a vector perpendicular to (4,8).|Take (2,−1)/√5. The linear term cancels. The quadratic term is 8h²/5, positive for every nonzero h.
A matrix of small promises|5.3–5.4|Write one row per output and one column per input. Check the convention against a matrix product.|We’ve graduated from one loss to a whole vector of predictions. If I nudge input two, which predictions move?|For F(x,y) = (xy, x² + y), perturb both inputs. The first component changes by yΔx + xΔy + ΔxΔy. Drop the product of tiny changes. Do the same for the second and stack the coefficients.|J = [[y,x],[2x,1]]   •   ΔF ≈ JΔx⃗|At (2,3) the second column is (2,1). A nudge of 0.1 in y changes the outputs by (0.2,0.1). Here it’s exact because both expressions are linear in y with x fixed.|For F = (xy,x²+y) at (2,3), predict the change for Δx = 0.1 and Δy = 0. Compare with the exact result.|Keep the square of the increment on your second pass.|The first column gives (0.3,0.4). Direct substitution gives (0.3,0.41). The missing 0.01 is the discarded square.
Backprop by hand|5.5–5.6|Trace a scalar loss backwards through two operations. Where do the transposes come from?|The forward pass happily used the same parameter twice. If the backward pass forgets one of those uses, your code will still run. Lovely.|Let u = (x²,3x) and L = (u₁ + u₂)². At x = 2, u = (4,6). The loss sends a derivative of 20 down each branch. One branch multiplies by 4 and the other by 3. Add them.|∇ₓL = Jᵀ∇ᵤL   ⇒   4·20 + 3·20 = 140|The transpose comes from moving J across the dot product in dL = ∇ᵤLᵀJdx. Reverse mode reuses the upstream gradient. A network with a million weights can still start from one scalar loss.|For u = (x²,3x), L = (u₁ − u₂)², compute dL/dx at 2.|The subtraction flips one upstream sign.|The difference is −2. The upstream pair is (−4,4). Dot with (4,3) to get −16 + 12 = −4.
How local is local?|5.8|Compare the linear and quadratic Taylor polynomials. Identify the expansion point.|You know the value and slope of exp(x) at zero. Would you trust your prediction at 0.1? How about at 10?|Every derivative at zero is one. Start at one, add the tangent term h, then add half the curvature times h². At 0.1 these estimates are 1.1 and 1.105. The actual value is about 1.10517.|f(x+h) ≈ f(x) + f′(x)h + ½f″(x)h²|A local model of training loss can be excellent inside a small neighborhood and disastrous outside it. At 10 our quadratic gives 61. The exponential has already sailed past 22,000.|For x³ around x = 2, predict f(2.1) to second order. What remains?|Expand (2 + h)³.|8 + 12h + 6h² gives 9.26. The missing h³ is 0.001. Halving the step cuts this error by eight.
Curvature has directions|5.7–5.8|Write the Hessian and identify which terms appear twice in the quadratic form.|Two models have identical gradients here. One lives in a gently sloping valley. The other lives at the bottom of a very narrow drainpipe. Should we use the same step?|For f = x² + 2xy + 3y² the gradient is (2x + 2y, 2x + 6y). Differentiate each component again. Both off-diagonal entries are 2. Along a unit direction v, differentiate f(x + tv) twice.|H = [[2,2],[2,6]]   •   directional curvature = vᵀHv|The coordinate axes have curvatures 2 and 6. The unit sum direction gives 6 as well. The largest curvature can exceed both diagonal entries because the coordinates interact.|For H with rows (2,2),(2,6), find the curvature along (1,−1)/√2.|Keep both cross terms.|(2 − 2 − 2 + 6)/2 = 2. Compare the sum direction, where those cross terms contribute positively.
The flat spot|5.7 and 7.3|Separate sufficient and necessary second-order conditions at a stationary point.|The gradient is zero. The Hessian is zero. I can now give you a minimum, a maximum and neither, all with those exact readings.|At zero compare x⁴, −x⁴ and x³. The first two derivatives vanish in every case. The first function stays above zero, the second below and the third changes sign. Higher-order terms decided the entire question.|∇f = 0 and H positive definite ⇒ strict local minimum for smooth f|In many dimensions a negative curvature direction at a stationary point rules out a local minimum. A zero eigenvalue alone leaves the question open. Flat neural network directions can also arise from redundant parameters.|Classify the origin of x² − y⁴. What does its Hessian miss?|Walk along each coordinate axis separately.|H = diag(2,0) at zero. Along x the value increases and along y it decreases. That’s a saddle despite the positive semidefinite Hessian.
How to blow up a parabola|7.1|Substitute a quadratic gradient into the update and solve the recurrence.|We have one parameter, an exact gradient and a perfectly convex loss. Surely we can’t mess this up. Pick a learning rate of one.|Take f = 3x². The derivative is 6x. With rate η every update multiplies x by 1 − 6η. At η = 1 we multiply by −5. The loss grows twenty-fivefold per step.|xₜ = (1 − 6η)ᵗ x₀   •   convergence for all starts requires 0 < η < 1/3|A sign flip can be fine. At η = 1/4, the sign alternates and the distance halves. Watch the magnitude before declaring that training has exploded.|For f = 3x² and x₀ = 4, find the first two iterates at η = 1/3 and at η = 1/6.|Compute the multiplier first.|At 1/3 the multiplier is −1, giving −4 and 4 forever. At 1/6 it is zero, so both iterates are zero.
A very opinionated minibatch|7.1 and 8.2|Differentiate a finite average and compare it with a sampled gradient.|Two examples want the parameter to be 0 and 10 respectively. Our compromise is 5. Show either example the compromise and it will immediately ask us to move.|Use loss ½(w − y)² per example. At w = 5 the gradients are 5 and −5. Sample uniformly and the expected gradient is zero. The variance is 25. Average B independent draws and the cross terms cancel.|E[ḡ] = ∇L   •   Var(ḡ) = 25/B|A fixed learning rate can leave SGD bouncing near a minimum. A larger batch quiets the noise. Sampling the easy cases more often can also change the average direction, which is a different problem entirely.|With gradients 5 and −5, sample the first 80% of the time. Find the expected gradient and an unbiased weighting for the uniform objective.|Divide the desired probability by the actual probability.|The expectation is 4 − 1 = 3. Multiply the first gradient by 0.5/0.8 and the second by 0.5/0.2. The expected weighted contributions are 2.5 and −2.5.
Why momentum helps|7.1|Sketch the gradient path in an elongated bowl. Then add the previous update to the recurrence.|Picture our optimizer crossing the same little valley six times and making almost no progress down it. An impressive amount of exercise, all things considered.|Use vₜ = βvₜ₋₁ + gₜ and subtract ηvₜ. With β = 0.9 and gradients 1,1,1 the velocities are 1,1.9,2.71. With 1,−1,1 they’re 1,−0.1,0.91.|vₜ = Σⱼ₌₀ᵗ βʲgₜ₋ⱼ   for zero initial velocity|Persistent components accumulate. Alternating components partly cancel. A large stored velocity can carry us past the minimum, so borrowing the old learning rate deserves a check.|With constant gradient 2, zero initial velocity and β = 0.8, what does velocity approach?|At a fixed point v = 0.8v + 2.|It approaches 10. At the same learning rate the eventual step is five times the plain gradient step. This convention omits the factor 1 − β.
A guarantee worth having|7.3|Turn the tangent inequality into a proof about stationary points.|I’d like to check a single point and announce that nowhere else in the universe is better. Convexity occasionally lets us get away with this.|For differentiable convex f on a convex domain, the tangent plane at x lies below the graph everywhere. If the gradient vanishes there, the plane is horizontal. Every other value must be at least f(x).|f(y) ≥ f(x) + ∇f(x)ᵀ(y − x)|Least squares has Hessian 2XᵀX. Its quadratic form is twice a squared norm, so the loss is convex. Redundant columns can give an entire family of equally good global solutions.|Is f(x,y) = (x+y)² convex? Is its minimizer unique?|Find the zero set before computing any derivatives.|It’s a square of a linear function, with Hessian eigenvalues 4 and 0. Every pair on x + y = 0 minimizes it. Convexity allows ties.
The cheapest feasible move|7.2|Draw a constraint and a level set touching it. Which two vectors line up?|You have to spend exactly six units across two knobs. The second knob costs twice as much in squared effort. How much goes where?|Minimize x² + 2y² under x + y = 6. Along the feasible direction (1,−1), the directional derivative must vanish at the optimum. That gives 2x − 4y = 0. Combine with the constraint.|L = x² + 2y² + λ(x + y − 6)   ⇒   (x,y,λ) = (4,2,−8)|The gradient is perpendicular to feasible motion. A multiplier expresses that fact using the normal to the constraint. Substitute y = 6 − x to check the remaining parabola opens upwards.|Change the budget in x² + 2y² to x + y = 9. Find the optimum and multiplier with +λ(x+y−9).|The ratio stays fixed.|x = 2y gives (6,3). The first stationarity equation is 12 + λ = 0, so λ = −12. The minimum value is 54.
When the fence matters|7.2–7.3|Compare an equality multiplier with the sign restriction for an inequality.|I’ve put a fence at x = 2. If your favorite point is already on the right side of it, how much should you care?|Minimize (x − a)² subject to x ≤ 2. Add λ(x − 2) with λ ≥ 0. Stationarity says 2(x − a) + λ = 0. Complementary slackness says a strictly slack constraint must have zero multiplier.|λ(x − 2) = 0   •   x* = min(a,2)|For a = 5 the fence binds and λ = 6. For a = 1 we sit at 1 and λ = 0. Projecting an update onto a feasible interval uses precisely this closest-point calculation.|Minimize (x − 3)² with x ≤ 3. Is the constraint active? Is the multiplier positive?|Active just means equality holds.|The optimum is 3, on the boundary. Stationarity gives λ = 0. A binding constraint can have a zero multiplier.
`),
  m4: course(`
Pick the denominator|6.1–6.3|Distinguish an outcome, an event and the number a random variable assigns to that outcome.|Ten people clicked. I’d like to announce that our click rate is excellent. You’d quite reasonably like to know how many people saw the thing.|Of 100 visits, 40 were mobile. Eight mobile visitors and two desktop visitors clicked. Let M mean mobile and C mean click. For P(C given M) throw away the desktop rows. For P(M given C) throw away the non-clicks.|P(C given M) = 8/40   •   P(M given C) = 8/10|Same eight people. Completely different answers. A recommender trained only on exposed items sees a conditional distribution. The missing rows haven’t magically become negative examples.|Of 100 visits, 40 mobile, eight mobile clicks and two desktop clicks, find the desktop click rate and P(desktop given click).|Make the two-by-two table.|There are 60 desktop visits and ten clicks overall. The requested fractions are 2/60 = 1/30 and 2/10 = 1/5.
Reverse the question|6.3|Derive Bayes’ rule by factoring the same joint event in two orders.|A filter catches 95% of spam. It flags your email. Would you bet that the email is spam? I’ll happily take the other side if only one message in a hundred is spam and 5% of legitimate emails get flagged.|Imagine 10,000 messages. Of 100 spam messages, 95 are flagged. Of the other 9,900 messages, 495 are flagged. Our denominator is the full pile of 590 flagged messages.|P(S given F) = P(F given S)P(S)/P(F) = 95/590 ≈ 0.161|The denominator sums over both ways to get flagged. A detector can behave identically within each class and still have very different precision after deployment if the class mix changes.|Keep 95% sensitivity and a 5% false alarm rate. What prevalence makes half the flagged emails spam?|Set expected true and false flag counts equal.|0.95p = 0.05(1 − p), giving p = 0.05. Out of 2,000 messages expect 95 flags of each kind.
Independence can disappear|6.4 and 8.5|Write down both the ordinary and conditional factorization. Decide which distribution each one describes.|Flip two independent fair coins. I peek and tell you at least one landed heads. Now I tell you the first was tails. How mysterious is the second coin looking? |Before the announcement, the second coin has probability 1/2 of heads regardless of the first. After it, the possible pairs are HH, HT and TH. Two of three have the second head. Given a first tail, only TH survives.|P(H₂ given at least one head) = 2/3   •   P(H₂ given T₁, at least one head) = 1|Conditioning on selection created dependence. Imagine admitting applicants with an excellent test score or an excellent interview. Study only the admitted pool and the two qualities can appear to trade off.|Two independent fair coins are known to agree. Find the marginal probability of a first head and the joint probability of two heads in this pool. Are they independent here?|Cross out HT and TH.|HH and TT remain equally likely. Each marginal is 1/2, but the joint is 1/2 rather than the product 1/4. They are conditionally dependent given agreement.
The average nobody got|6.4|Expand the expectation of a sum using a joint table. Notice which assumption never appears.|A toy game pays zero or ten with equal probability. You should expect five. You will never, ever get five.|Expectation is a weighted average over possible outcomes. For two rewards, sum (x+y)p(x,y) over the joint table. Split the sum and marginalize the other variable in each part. Dependence never entered the argument.|E[X + Y] = E[X] + E[Y]|In an RL episode the second reward can depend on everything you did to get the first one. You can still add their expectations. With discount 0.9 and two expected rewards of five, the expected return is 9.5.|With probability 1/2 each, rewards are (10,0) or (0,10). Find expected discounted return at γ = 0.8 and both possible returns.|Discount only the second reward.|Returns are 10 and 8. The mean is 9. Equivalently 5 + 0.8 × 5 = 9 despite perfect negative dependence.
Risk comes in pairs|6.4|Derive variance from the centered square, then expand the variance of a sum.|You hire a second model to reduce noise. It makes exactly the same mistakes as the first. I’m sure it has other redeeming qualities.|Center the errors X and Y. Squaring their sum leaves two squares and twice a cross product. That cross product is why a second model can be priceless or completely useless.|Var((X+Y)/2) = (Var X + Var Y + 2Cov(X,Y))/4|For equal variance 4 and correlation ρ, the average has variance 2 + 2ρ. At ρ = 1 nothing improves. At zero correlation the variance halves. Systematic bias can survive either way.|X is uniform on −1,0,1 and Y = X². Find their covariance. Are they independent?|Odd powers cancel in pairs.|E[X] and E[X³] are zero, so covariance is zero. Knowing X = 0 forces Y = 0, whereas its marginal probability is 1/3. Zero covariance missed a deterministic relationship.
Where the variance went|6.4|Apply the expectation formula twice, first inside a group and then across groups.|One server always takes 10 ms. Another always takes 90 ms. The dashboard says each server has zero latency variance. Our users may have a small objection.|Route half the traffic to each. The grand mean is 50. Each request is 40 away from the mean. Inside each server there’s no variation at all. Across servers the means vary enormously.|Var(Y) = E[Var(Y given G)] + Var(E[Y given G])|Subtract and add the group mean inside Y − E[Y]. The cross term disappears because the within-group residual averages to zero in each group. The two surviving squares measure two different sources of noise.|Servers average 10 and 90 ms, each with within-server variance 9. Send 25% to the slow server. Find total variance.|Compute the weighted mean before squaring deviations.|Mean 30. Between-group variance is 0.75 × 400 + 0.25 × 3600 = 1200. Add 9 to get 1209 ms².
Counting successes|6.2 and 6.4|Write a Bernoulli variable as an indicator. Derive its second moment without summing anything.|I have a coin that lands heads 30% of the time. If I flip it ten times, what exactly am I promising you? Certainly not three heads.|For indicator X, X² = X. Thus E[X] = p and Var(X) = p − p². Sum n independent copies. Exactly k successes can occupy any k positions, each arrangement having the same probability.|P(K = k) = C(n,k)pᵏ(1 − p)ⁿ⁻ᵏ|The binomial count has mean np and variance np(1 − p). If the same user clicks ten times, independence is a substantive assumption. The count alone can’t tell us whether it holds.|For ten independent trials at p = 0.3, find the probability of zero successes and variance of the success fraction.|Scale the count by 1/10. Variance scales quadratically.|Zero successes has probability 0.7¹⁰ ≈ 0.02825. The count variance is 2.1. Divide by 100 to get 0.021.
A density taller than one|6.2 and 6.5|Compare probability mass with area under a density. Standardize a Gaussian.|Here’s a perfectly respectable probability density with height ten. Before calling the probability police, ask how wide it is.|Uniform on [0,0.1] has height 10 over width 0.1. The total area is one. An individual point has zero mass. A Gaussian also assigns probabilities to intervals by integration. Subtract the mean and divide by the standard deviation to use one common scale.|Z = (X − μ)/σ   •   P(a ≤ X ≤ b) = Φ((b−μ)/σ) − Φ((a−μ)/σ)|Φ denotes the standard normal cumulative distribution. A model can legitimately report positive log density on continuous data. Changing units changes the density value even when the same physical interval has the same probability.|If X is Gaussian with mean 10 and variance 4, express P(8 ≤ X ≤ 12) using Φ. What is P(X = 10)?|Variance four means standard deviation two.|The interval becomes [−1,1], giving Φ(1) − Φ(−1), about 0.683. The exact point has probability zero.
Manufacturing randomness|6.7|Read the inverse CDF construction and draw a horizontal line from a uniform sample.|Your computer hands you a uniform number between zero and one. You wanted a waiting time. Conveniently, you can turn one into the other.|For a continuous strictly increasing CDF F, set X = F⁻¹(U). The event X ≤ x is the event U ≤ F(x). A uniform variable falls below F(x) with probability F(x), which is exactly what we needed.|F(x) = 1 − exp(−λx) for x ≥ 0   ⇒   X = −log(1 − U)/λ|For an exponential clock with rate two, U = 0.5 gives a wait of log(2)/2. A simulator can reuse the same uniforms across two policies to isolate how a parameter changes the outcome.|For an exponential clock of rate 2, which uniform value produces a wait of log(2)?|Plug the desired wait into the CDF.|U = 1 − exp(−2log 2) = 1 − 1/4 = 0.75. Doubling the rate with U fixed halves the wait.
The coin on trial|8.3|Write the likelihood with the data held fixed. Check both endpoints before differentiating.|We flip a coin three times and get three heads. Maximum likelihood would now like us to announce that tails is impossible.|For k heads in n trials, take logs of the likelihood. Inside (0,1), the slope is k/p − (n−k)/(1−p). Multiplying through and rearranging gives k = np. The second derivative is negative. With all heads, pⁿ rises all the way to one.|ℓ(p) = k log p + (n−k) log(1−p)   •   p̂ = k/n|A fitted probability of one gives infinite log loss if the next outcome is tails. Small datasets have an irritating habit of failing to exhibit every possible event.|For three heads in four tosses compare the likelihood of the observed sequence under p = 0.75 and p = 0.5. What is their ratio?|Count the factors for heads and tails.|0.75³ × 0.25 divided by 0.5⁴ is 27/16. The evidence favors the first setting by that factor. A posterior odds calculation would also need prior odds.
Give tails a chance|6.6 and 8.3–8.4|Multiply a Beta density by a Bernoulli likelihood. Track the minus ones in both exponents.|Let’s give our apparently one-sided coin a second opinion. Start with a Beta(2,2) prior and observe the same three heads.|The prior density is proportional to p(1−p). Multiply by p³ to get p⁴(1−p), a Beta(5,2) posterior. The mode maximizes that density. The mean averages p over the entire density.|MAP = 4/5   •   posterior mean = 5/7   •   MLE = 1|For one future toss, the posterior predictive probability of heads is the posterior mean. The most plausible single setting and the average prediction answer different questions.|Start with Beta(2,2) and observe one head in four trials. Give posterior, mode and predictive probability of heads.|Update both shape parameters, then subtract one from each for the interior mode.|Posterior Beta(3,5). The mode is 2/(2+4) = 1/3. The predictive probability is the mean 3/8.
What does 95% cover?|6.4 and 8.3|Derive the variance of a sample average. Use it to investigate the interval in the lab.|Ten flips. Zero heads. Our estimated standard error is zero. Apparently we know the answer with absolute certainty. This seems like a good time to distrust the interval.|For independent Bernoulli draws, Var(p̂) = p(1−p)/n. Chebyshev bounds the chance of an error at least ε by this variance divided by ε². That tends to zero, giving a law of large numbers. A normal approximation goes further and suggests a quick interval.|Wald interval ≈ p̂ ± 1.96√(p̂(1−p̂)/n)|The 95% target describes repeated use of the procedure at fixed p. Plugging in zero collapses the interval. Run the coverage experiment with p = 0.3 and count how many intervals actually contain it.|For independent Bernoulli(0.3) observations compare n = 10 and n = 1000. How much smaller are variance and standard error? Is p̂ biased?|Take a square root only for standard error.|Variance goes from 0.021 to 0.00021, a factor of 100. Standard error shrinks tenfold. E[p̂] = p by linearity at both sizes. An unbiased estimate can still give a lousy interval.
`),
};
const demos = {
  ...aiDemos,
  m2: [
    [
      "Find the eigenline",
      "Rotate a unit arrow through A = [[3,1],[1,3]]. When do the original and transformed arrows line up?",
      0,
      180,
      15,
      1,
      (t) => {
        let x = Math.cos((t * Math.PI) / 180),
          y = Math.sin((t * Math.PI) / 180);
        return [
          "Stretch",
          Math.hypot(3 * x + y, x + 3 * y),
          "Cross product",
          x * x - y * y,
        ];
      },
    ],
    [
      "Is it still PSD?",
      "For A = [[1,t],[t,1]], push t past one. Which eigenvalue crosses zero?",
      -2,
      2,
      0.5,
      0.05,
      (t) => ["Sum direction", 1 + t, "Difference direction", 1 - t],
    ],
    [
      "Spend a dimension",
      "Singular values are 9, 4 and 3. Predict the marginal gain from retaining each additional component.",
      0,
      3,
      1,
      1,
      (t) => {
        let e = [106, 25, 9, 0][t];
        return [
          "Retained %",
          100 * (1 - e / 106),
          "Discarded %",
          (100 * e) / 106,
        ];
      },
    ],
    [
      "Rotate the cloud",
      "For covariance [[5,t],[t,5]], find the point where neither diagonal is preferred.",
      -5,
      5,
      2,
      0.1,
      (t) => ["Sum variance", 5 + t, "Difference variance", 5 - t],
    ],
  ],
  m3: [
    [
      "Follow both branches",
      "For (x² + 3x)² find where the two contributions to the derivative cancel despite a nonzero loss.",
      -3,
      1,
      -1,
      0.05,
      (x) => ["Via x²", 4 * x * (x * x + 3 * x), "Via 3x", 6 * (x * x + 3 * x)],
    ],
    [
      "How far can we extrapolate?",
      "Compare exp(h) with its quadratic expansion around zero. Which way does the error go for negative h?",
      -3,
      3,
      1,
      0.05,
      (h) => ["Exact", Math.exp(h), "Quadratic", 1 + h + (h * h) / 2],
    ],
    [
      "Break gradient descent",
      "Start at 1 on f = 3x². Slide the rate η through 1/3. Compare distances after one and six steps.",
      0,
      0.5,
      0.25,
      0.001,
      (t) => ["One step", Math.abs(1 - 6 * t), "Six steps", (1 - 6 * t) ** 6],
    ],
    [
      "Split six units",
      "Choose x. The other knob gets 6 − x. Find the minimum of x² + 2(6 − x)² and verify it with the multiplier.",
      0,
      6,
      3,
      0.1,
      (x) => ["Your cost", x * x + 2 * (6 - x) ** 2, "Optimal cost", 24],
    ],
  ],
  m4: [
    [
      "Who gets flagged?",
      "Vary spam prevalence in percent. Per 10,000 messages, compare true and false flags at 95% sensitivity and 5% false positives.",
      0,
      20,
      1,
      0.1,
      (p) => ["True flags", 95 * p, "False flags", 5 * (100 - p)],
    ],
    [
      "Should we ensemble?",
      "Two errors each have variance 4. Change their correlation. When does averaging eliminate all the variance?",
      -1,
      1,
      0.5,
      0.05,
      (r) => ["One model", 4, "Average", 2 + 2 * r],
    ],
    [
      "Will we see a single head?",
      "Change the number of independent flips of a coin with p = 0.3. When does the chance of no heads drop below 1%?",
      1,
      20,
      5,
      1,
      (n) => ["None %", 100 * 0.7 ** n, "One or more %", 100 * (1 - 0.7 ** n)],
    ],
    [
      "Prior versus data",
      "Out of ten flips choose the head count. Compare the fitted probability with the Beta(2,2) posterior mode.",
      0,
      10,
      3,
      1,
      (k) => ["MLE", k / 10, "MAP", (k + 1) / 12],
    ],
  ],
};
export function demo(root, id, i) {
  const [name, text, min, max, x, step, calc] = demos[id][i];
  root.innerHTML = `<b>${name}</b><p>${text}</p><div class="bench"><div></div><div><label>Input <output></output><input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${x}"></label><div class="result" aria-live="polite"></div></div></div>`;
  const rows = Array.from({ length: 121 }, (_, j) =>
    calc(min + ((max - min) * j) / 120),
  );
  const values = rows.flatMap((r) => [r[1], r[3]]),
    lo = Math.min(0, ...values),
    hi = Math.max(...values),
    Y = (y) => 159 - (140 * (y - lo)) / (hi - lo);
  root.oninput = () => {
    const t = +root.querySelector("input").value,
      r = calc(t),
      u = 15 + (270 * (t - min)) / (max - min);
    root.querySelector("output").value = t;
    let svg = `<path d="M15 ${Y(0)}H285 M${u} 12V160" stroke="#555668"/><g fill="#abb0c0" font-size="12"><text x="12" y="179">${min}</text><text x="285" text-anchor="end" y="179">${max}</text></g>`,
      key = "";
    for (const j of [1, 3]) {
      const c = j === 1 ? "#b3a5ff" : "#65debb";
      svg += `<polyline points="${rows.map((v, n) => [15 + 2.25 * n, Y(v[j])].join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="2"/><circle cx="${u}" cy="${Y(r[j])}" r="4" fill="${c}"/>`;
      key += `<div style="color:${c}">${r[j - 1]} · ${+r[j].toFixed(4)}</div>`;
    }
    root.querySelector(".bench div").innerHTML =
      `<svg viewBox="0 0 300 190" aria-label="${name}">${svg}</svg>`;
    root.querySelector(".result").innerHTML = key;
  };
  root.oninput();
}
export const labs = {
  ...aiLabs,
  m2: [
    `import numpy as np
from sklearn.decomposition import PCA
rng = np.random.default_rng(3)
X = rng.normal(size=(500,2)) @ [[3,4],[-.8,.6]] + [10,20]
Z = X-X.mean(axis=0)
U,s,Vt = np.linalg.svd(Z, full_matrices=False)
ratio = s**2/(s@s)
ref = PCA().fit(X)
np.testing.assert_allclose(ratio, ref.explained_variance_ratio_)
np.testing.assert_allclose(ratio.sum(), 1.)
errors = [np.linalg.norm(Z-(U[:,:k]*s[:k])@Vt[:k]) for k in range(3)]
assert np.all(np.diff(errors) <= 0)
np.testing.assert_allclose(errors[1], s[1])
print(ratio,errors)`,
    `import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(42)
X = rng.normal(size=(200,8))*np.arange(8,0,-1)
X -= X.mean(axis=0)
_,s,V = np.linalg.svd(X,full_matrices=False)
Q,_ = np.linalg.qr(rng.normal(size=(8,8)))
def errors(B):
    return [np.linalg.norm(X-X@B[:,:k]@B[:,:k].T) for k in range(9)]
best, random = errors(V.T), errors(Q)
assert np.all(np.array(best) <= np.array(random)+1e-10)
print(s)
plt.plot(best,label="SVD")
plt.plot(random,label="Random")
plt.xlabel("Rank")
plt.ylabel("Frobenius error")
plt.legend()
plt.show()`,
  ],
  m3: [
    `import numpy as np
rng = np.random.default_rng(5)
X = rng.normal(size=(20,4))
y = rng.integers(2,size=20)
def ridge(w):
    r = X@w-y
    return r@r + .1*(w@w), 2*X.T@r+.2*w
def logistic(w):
    z = X@w
    return np.sum(np.logaddexp(0,z)-y*z), X.T@(1/(1+np.exp(-z))-y)
for f in (ridge,logistic):
    for w in rng.normal(size=(5,4)):
        g = f(w)[1]
        h = 1e-5
        fd = [(f(w+d)[0]-f(w-d)[0])/(2*h) for d in h*np.eye(4)]
        err = np.linalg.norm(g-fd)/np.linalg.norm(g)
        print(err)
        assert err < 1e-5`,
    `import numpy as np
import matplotlib.pyplot as plt
for k in (1,10,100):
    H = np.diag([1.,k])
    for label,eta,beta in [('GD',1/k,0),('Momentum',1/k,.8),('Diverges',2.1/k,0)]:
        w,v = np.ones(2),np.zeros(2)
        losses = []
        for _ in range(100):
            losses.append(.5*w@H@w)
            v = beta*v+H@w
            w -= eta*v
        assert (losses[-1]>losses[0]) == (label=='Diverges')
        plt.semilogy(np.maximum(losses,1e-15),label=label)
    plt.title(f"Condition number {k}")
    plt.legend()
    plt.show()
    plt.close()`,
  ],
  m4: [
    `import numpy as np
rng = np.random.default_rng(42)
event = rng.random(1000000) < .01
flag = rng.random(event.size) < np.where(event,.95,.05)
estimate = event[flag].mean()
exact = .0095/(.0095+.0495)
se = np.sqrt(exact*(1-exact)/flag.sum())
print(estimate,exact,se)
assert abs(estimate-exact) < 5*se`,
    `import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(7)
sizes = np.array([10,100,1000])
variance,coverage = [],[]
for n in sizes:
    p = rng.binomial(n,.3,50000)/n
    half = 1.96*np.sqrt(p*(1-p)/n)
    variance.append(p.var())
    coverage.append(np.mean(abs(p-.3)<=half))
np.testing.assert_allclose(variance,.21/sizes,rtol=.04)
fig,(a,b) = plt.subplots(1,2)
a.loglog(sizes,variance,'o-',label="Variance")
a.loglog(sizes,.21/sizes,label="Theory")
a.legend()
b.semilogx(sizes,coverage,'o-',label="Coverage")
b.axhline(.95,ls="--")
b.legend()
print(variance,coverage)
plt.show()`,
  ],
};
const guide = {
  ...aiGuide,
  m2: {
    plan: "10 hours · Four 90-minute topics, two one-hour labs, one hour for proofs and one hour for prep, resources and assessment.",
    prep: [
      "Take u = (3,4)/5 and v = (−4,3)/5. Build Q with these columns. What are QᵀQ and QQᵀ?",
      "Both give identity. Each column has squared length one and their dot product is zero. A square matrix with a left inverse has the same right inverse.",
    ],
    read: [
      "Work the same centered matrix through both chapters. Use rows (1,2), (−1,−2). Predict the rank, compute the singular value and explain why one component is enough.",
    ],
    tips: [
      "Use orthogonal directions (3,4) and (−0.8,0.6). Add a large offset. Compare variance ratios before comparing vectors, whose signs can flip.",
      "Give both methods exactly k orthonormal directions. Draw a single random basis with QR so that increasing k preserves every previous direction.",
    ],
    results: [
      "Expect roughly 25/26 of variance on the first axis. Remove centering and explain why the offset now dominates.",
      "The curves should meet at full rank. Compare squared optimal errors with the cumulative discarded squared singular values.",
    ],
    proof: [
      [
        "Turn the quadratic form into a squared norm.",
        "For any z, zᵀXᵀXz = ‖Xz‖² ≥ 0. If XᵀXz = 0 this norm vanishes, hence Xz = 0. The reverse follows by multiplying by Xᵀ. Strict positivity for nonzero z is equivalent to independent columns.",
      ],
      [
        "Constrain the norm before maximizing. Otherwise I can win by multiplying my vector by a billion.",
        "With centered Z set S = ZᵀZ/(n−1). Differentiate vᵀSv − λ(vᵀv−1) to get 2Sv − 2λv = 0. The objective equals λ at stationarity. In an orthonormal eigenbasis it’s a weighted average of eigenvalues, so the largest wins. Subtract the training mean at inference to keep a fixed origin. Recentring a single test point on itself would erase it entirely.",
      ],
    ],
    gate: [
      "A centered 6 × 2 matrix has Gram rows (5,4),(4,5). Give thin SVD shapes. Derive its first principal direction. Find the rank-one reconstruction error and both curvatures of ½‖Xw‖².",
      "U is 6 × 2, Σ and Vᵀ are 2 × 2. Maximizing vᵀXᵀXv under unit norm gives the eigenproblem. Unit (1,1)/√2 wins with eigenvalue 9. The remaining eigenvalue is 1, so Frobenius error is 1. Hessian XᵀX has curvatures 9 and 1.",
    ],
    video:
      "Pause the SVD lecture before the factorization. Draw the two spaces and label every vector.",
  },
  m3: {
    plan: "18 hours · Four 2½-hour topics, two two-hour labs, two hours for derivations and two for prep, resources and assessment.",
    prep: [
      "Differentiate log(1 + exp(2x)). If X is 7 × 3 and w has three entries, how many outputs does Xw have?",
      "Work outside in. The derivative is 2exp(2x)/(1+exp(2x)). Xw has seven entries. Its Jacobian is X.",
    ],
    read: [
      "Use f(x,y) = (x+2y)². Derive the gradient by expansion and again by the chain rule. Check both at (1,1).",
      "Use Boyd chapters 3–5 to write the dual lower bound for the two-knob problem. Substitute the minimizing x and y back into the Lagrangian.",
    ],
    tips: [
      "Use summed losses and ridge penalty 0.1‖w‖². For logistic loss use log(1+exp(z)) − yz with labels zero and one. Perturb one coordinate at a time.",
      "Choose H = diag(1,κ). Start at (1,1) so both modes are present. Compare η = 1/κ with 2.1/κ. Keep the initial velocity zero.",
    ],
    results: [
      "Sweep the perturbation from 0.1 down to 10⁻¹². At the small end you’re subtracting nearly identical floating-point numbers.",
      "The unstable mode multiplies by −1.1. At κ = 1 the ordinary stable update wins in one step. Momentum doesn’t get a participation trophy.",
    ],
    proof: [
      [
        "Start from the differential of rᵀr, where r = Xw − y.",
        "With X of shape n × d, w in ℝᵈ and r,y in ℝⁿ, dr = Xdw. Thus df = 2rᵀXdw is scalar, ∇f = 2Xᵀr has d entries and H = 2XᵀX is d × d. For positive definite H, diagonalize the error update I − ηH. Every multiplier must lie strictly between −1 and 1, giving 0 < η < 2/λmax(H).",
      ],
      [
        "Try substituting y = 1 − x as an independent check.",
        "L = x²+y²+λ(x+y−1). Stationarity gives 2x = 2y = −λ, so x = y = 1/2 and λ = −1. The segment from zero to this point is perpendicular to (1,−1), so every other feasible point is farther by Pythagoras. In general x³ has a stationary point at zero and no minimum.",
      ],
    ],
    gate: [
      "Set u = (x²,2x) and L = (u₁+u₂)². Compute the Jacobian and upstream gradient at x = 1. Combine them. For a separate quadratic with Hessian diag(1,8), diagnose η = 0.3.",
      "The Jacobian is column (2,2). The upstream gradient is (6,6). Reverse multiplication gives 24, adding both branches. The stable interval is (0,0.25). The steep multiplier is −1.4, so any initial error in that direction grows.",
    ],
    video:
      "Watch the chain rule explanation and redraw the computation graph for one shared parameter.",
  },
  m4: {
    plan: "18 hours · Four 2½-hour topics, two two-hour simulations, two hours for derivations and two for prep, resources and assessment.",
    prep: [
      "Roll a fair die. Give the event “even”, define its indicator and compute its expectation. Integrate density 2x on [0,1].",
      "The event is {2,4,6}. Its indicator takes value one there and zero elsewhere, so its expectation is 1/2. The integral is [x²] from zero to one, giving one.",
    ],
    read: [
      "Rebuild the spam table from chapter 6’s product rule. Use chapter 8 to distinguish estimating the filter’s sensitivity from predicting a particular label.",
      "In AIMA’s Quantifying Uncertainty chapter, find the joint distribution example. Marginalize once and condition twice. Explain why the denominators change.",
    ],
    tips: [
      "Simulate the hidden state first. Generate a fresh uniform for the observation. Keep only flagged rows when estimating the posterior.",
      "Draw binomial counts directly. Each of 50,000 repetitions needs its own plug-in standard error. Check whether the fixed truth falls inside each interval.",
    ],
    results: [
      "Expect about 16.1%. Compare the observed error with its sampling standard error. Reusing the same random draw for both stages would silently change the conditional probabilities.",
      "Variance should fall like 1/n. Inspect all-zero batches at n = 10. The Wald interval collapses to zero, so every such batch misses the truth.",
    ],
    proof: [
      [
        "Write Y as a group mean plus a residual whose group average vanishes.",
        "Let M = E[Y given G]. Summing group means weighted by group probabilities gives E[M] = E[Y]. Expand (Y−M + M−E[Y])². The cross term averages to zero because E[Y−M given G] = 0. The squares yield E[Var(Y given G)] + Var(M). Two equally likely groups with means 0 and 10 and variance 1 each give total variance 1 + 25 = 26.",
      ],
      [
        "Collect powers of p and 1−p. Inspect the endpoints before setting the derivative to zero.",
        "For n positive and k successes the likelihood is proportional to pᵏ(1−p)ⁿ⁻ᵏ. Its log derivative vanishes at k/n for interior counts. All failures give 0 and all successes give 1. A Beta(α,β) prior gives posterior shapes A = α+k and B = β+n−k. For both above one the mode is (A−1)/(A+B−2). For A ≤ 1 and B ≥ 1 favor zero, and reverse for one. If both equal one every point ties. Both below one give divergent peaks at both ends. Likelihood holds data fixed. A probability distribution over p needs a prior and normalization.",
      ],
    ],
    gate: [
      "Counts for X = 0 are (12,8) and X = 1 are (3,17), columns Y = 0,1. Compute P(X=1 given Y=1), E[Y] and test independence. Explain how stratifying by X changes the independence question. Is (sum Y + 1)/42 unbiased for 40 iid draws?",
      "17/25 and 25/40. The joint 17/40 differs from (1/2)(25/40). Given X, X is constant and hence conditionally independent of Y. The estimator has expectation (40p+1)/42, giving bias (1−2p)/42.",
    ],
    video:
      "Pause the Stat 110 conditional probability lecture before each reveal. Write down the restricted sample space first.",
  },
};
export function extra(id, s, reveal) {
  const g = guide[id],
    j = s.k;
  const pair = ([q, a]) =>
    "<p>" + q + "</p>" + reveal("Check your reasoning", a);
  switch (s.kind) {
    case "pre":
      if (warmups[id])
        return (
          "<p>Give yourself 20 minutes. Try all three on paper before opening the answers. Redo any misses with different numbers.</p>" +
          warmups[id]
            .map(([title, q, a]) => "<h2>" + title + "</h2>" + pair([q, a]))
            .join("")
        );
      return pair(g.prep);
    case "reading":
      return (
        (aiRows[id]
          ? `<a href="${aima}" target="_blank" rel="noopener">AIMA · Fourth US edition · Contents ↗</a>`
          : "") +
        "<p>" +
        g.read[j] +
        "</p>"
      );
    case "resource":
      return (
        "<p>" +
        (s.rkind === "Video" ? g.video : g.read[j] || g.read[0]) +
        "</p>"
      );
    case "coding":
      return (
        reveal("Implementation hint", g.tips[j]) +
        reveal(
          "Reference Python",
          "<pre>" +
            labs[id][j].replaceAll("<", "&lt;") +
            "</pre>" +
            g.results[j],
        )
      );
    case "written":
      return (
        reveal("Hint", g.proof[j - 2][0]) +
        reveal("Worked solution", g.proof[j - 2][1])
      );
    case "gate":
      return (
        "<h2>Closed book · 15 minutes</h2>" +
        pair(g.gate) +
        "<p>Score each of the four parts out of two. One for the result and one for the argument. Retry anything short of eight tomorrow.</p>"
      );
    case "milestone":
      return (
        "<p>" +
        [
          "Redo the opening diagnostic and teach the first experiment without touching the slider.",
          g.results.join(" "),
          "In a week redo the four-part test with one changed input. Predict which answers will change first.",
        ][j] +
        "</p>"
      );
  }
}
export const plan = (id) => guide[id].plan;
