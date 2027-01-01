export const aima = "https://aima.cs.berkeley.edu/contents.html";
export const aiRows = {
  m5: `
What counts as the same place?|3.1–3.3|Find the state, action, transition and cost in the route example. Which details disappear?|I got you to the airport in twenty minutes. Unfortunately your passport is still at home. Was the airport really our goal state?|A search state has to retain whatever changes the legal moves, their costs or the goal test. Two paths can end at the same location and have entirely different futures. Give each location a bit for “has passport”.|n locations × 2 passport states = at most 2n states|The search node also records how we got here. Keep that parent pointer to recover a route. Putting the entire route in the state would stop us merging equivalent arrivals.|A maze has 12 rooms and two reusable keys, each present or absent in your inventory. Bound the state count. When can you drop a bit?|List the four inventories.|At most 48. Drop a key bit if it cannot affect any future action, cost or goal, for example after every relevant door is permanently open.
The first goal is a trap|3.4|Locate the goal test in uniform-cost search. What is removed from the queue first?|A cab will take us straight there for ₹900. Or we can spend ₹100 getting to the station and another ₹200 on a train. I’ve already found a route. Shall I stop?|Uniform-cost search prioritizes accumulated cost g. After expanding home, the queue holds station at 100 and airport at 900. Pop station. The improved airport entry costs 300. The old entry is stale.|g(child) = g(parent) + edge cost|For nonnegative edges a cheaper path to the popped minimum would have needed a cheaper frontier prefix. That prefix should have been popped first. This is the reason the queue order matters.|S→G costs 8, S→A costs 3, A→B costs 2 and B→G costs 1. Give the UCS pop order and cost. What would breadth-first search choose?|Breadth-first search counts edges.|S, A, B, G at costs 0, 3, 5, 6. Breadth-first takes the one-edge route at cost 8. It solves a different objective.
Paying for a guess|3.5|Trace A* alongside greedy best-first search. Circle the term greedy drops.|The station is a kilometre away. The airport is twenty. If we’re measuring rupees, what exactly am I supposed to do with those kilometres?|A* adds cost already paid to a lower estimate of the remaining cost in the same units. A has g = 6 and h = 1. B has g = 2 and h = 4. Greedy picks A. A* gives B a chance first.|f(A) = 7   •   f(B) = 6|For a delivery agent, distance times a valid minimum cost per kilometre can work. A free shuttle ruins that argument. Set h to zero and we’re back to uniform-cost search.|A has (g,h) = (5,2), B has (2,6). Which does A* pop? Which does UCS pop? Can you certify the winning route yet?|Rank the prefixes twice.|A* pops A at 7, UCS pops B at 2. Neither prefix alone certifies a complete solution. A lower bound can be very optimistic.
Cheating productively|3.6|Read the relaxed problem construction. Locate the direction of the inequality.|I’ve solved your maze. I did have to walk through a couple of walls.|Remove walls on a four-neighbor unit grid. A route from (1,2) to (4,6) still needs three horizontal and four vertical steps. Every real route is legal in the easier world, so its optimum cannot be cheaper than the relaxed optimum.|h = abs(Δx) + abs(Δy) ≤ true remaining cost|That’s admissibility. We can afford optimism. Overestimating the cost of a promising branch can let a worse goal get popped before we even look down it.|On an eight-neighbor unit grid, test Manhattan distance from (0,0) to (2,2). Repair the heuristic.|Take two diagonal steps.|Manhattan says four, the route costs two. Use max(abs(Δx), abs(Δy)). Each move can change either coordinate by at most one and the wall-free diagonal route achieves this bound.
The local promise|3.5–3.6|Derive monotonicity of f along one edge from consistency.|My estimate drops by ten minutes after you walk for thirty seconds. Either you’re unbelievably quick or my estimates deserve a closer look.|Consistency asks that the estimate at u be no more than the edge cost plus the estimate at v. Add g(u) to both sides. Since g(v) along this path is g(u) plus that cost, the right side becomes f(v).|h(u) ≤ c(u,v) + h(v)   ⇒   f(u) ≤ f(v)|With zero goal estimates, chaining the inequalities down any solution gives admissibility. The reverse can fail because two individually optimistic estimates needn’t agree with each other.|U→V costs 1 and V→G costs 5. These are the only edges. Set h(U)=5, h(V)=1, h(G)=0. Which promises hold?|Compare with true costs, then with neighbors.|Both estimates are admissible since 5 ≤ 6 and 1 ≤ 5. Consistency fails at U because 5 exceeds 1 + 1.
Reopen the case|3.5|Look for the reached table. What happens when a cheaper path arrives late?|We’ve expanded A. I’d like to expand A again. Yes, I know we have a visited set. That’s the problem.|Edges S→A, S→B, B→A, A→G cost 4, 1, 1, 4. Only h(B) is nonzero at 5. A pops at 4, offering G at 8. Then B pops at 6, offering A at 2. Discard that offer and we pay eight.|Reopen A at g = 2   ⇒   G improves to 6|The estimate at B is exact, yet inconsistent with A. Store best known costs and enqueue strict improvements. Skip stale entries on pop. This is a useful regression test for a planner.|In that four-edge graph, what is the largest consistent h(B) when every other estimate is zero? How does the pop order change?|Use B→A first.|At most 1. With h(B)=1, B pops at f=2, improves A to g=2, and the improved A expands before its stale entry. Goal cost is 6.
Your opponent gets a vote|5.1–5.2|Identify whose utility is written at the leaves. Keep the perspective fixed.|I’ve found a line where I win by a hundred points. All it requires is for you to make a spectacularly stupid move.|MAX chooses between two MIN nodes. Left offers leaves 100 and −2. Right offers 4 and 5. A rational zero-sum opponent hands us the smaller payoff in each pair. We choose after anticipating both replies.|max(min(100,−2), min(4,5)) = 4|At a depth cutoff an evaluation function replaces exact terminal utility. If the next move loses your queen, stopping one ply too early can make your position look wonderful.|MAX chooses between MIN pairs (8,3) and (7,4). Find the value. Change one leaf so the first move strictly wins.|Identify the limiting leaf in each pair.|The value is 4. Raise the 3 to 5 and the first branch guarantees 5. Raising the 8 accomplishes precisely nothing.
The reply we can skip|5.2–5.3|Track the best lower and upper bounds as each child returns.|We already have a move worth five. Your first reply to my brilliant alternative leaves me with two. Do I care what your other seventeen replies do?|At MAX, α tracks the best guarantee already found. At MIN, β bounds what this branch can offer MAX. Once β ≤ α, further replies can only make this option equally good or worse.|α = 5, β = 2   ⇒   prune remaining replies|Good move ordering can cut an exponential search dramatically. Poor ordering can leave us visiting the full tree. The returned root value stays the same for an identical evaluation horizon.|Search MIN pairs (6,5), (8,4), (3,9) left to right under MAX. Which leaves are visited? How can you save one more?|Try the worse reply first at MIN.|Visit 6,5,8,4,3. The 9 is pruned. Swap 8 and 4 and the second pair cuts off at 4 too. The root still guarantees 5.
Dice have no vendetta|5.5|Compare a chance backup with a MIN backup. Where do the probabilities come from?|If a die consistently picked the worst outcome for me, I’d have some fairly pointed questions for the casino.|A safe action pays 4. A risky one pays 10 with probability p and −2 otherwise. A chance node takes a weighted average. Set it equal to four to find the switch.|10p − 2(1−p) = 12p − 2   ⇒   p = ½|Expectimax assumes the probabilities describe the process and leaf numbers measure utility. Arbitrary increasing transformations preserve minimax choices but can reverse rankings of lotteries.|A sure 4 competes with equal chances of 0 and 10. Compare expected money and expected square-root utility.|Transform the leaves before averaging.|Money favors the gamble, 5 versus 4. Utility favors safety, 2 versus √10/2 ≈ 1.58. Applying the square root after averaging would miss this.
A timetable is a graph|6.1|Separate variables, domains and constraints. Which assignments are complete? |Three exams, two slots, and one unfortunate student taking all three. We could write a scheduling engine. Or we could count.|Give each exam a variable with domain {morning, afternoon}. Shared students create inequality edges. A triangle needs three different values. No order of clever guesses will manufacture a third slot.|3 variables × 2 choices each ⇒ 2³ = 8 complete assignments before constraints|A search formulation can waste work assigning the same exams in different orders. Fix one variable per depth and branch on its values. For a CSP the final assignment is what matters.|Change the triangle to a chain A≠B≠C with two colors and no A–C edge. How many assignments survive? What if A is fixed?|Pick B first.|Two. The endpoints both use the color opposite B. Fix A and every other value follows, leaving one.
Fail while it’s cheap|6.3|Distinguish choosing the next variable from ordering its values.|Would you rather schedule the seminar that can run any day or the one whose instructor has given us a generous window of Tuesday at 9?|Minimum remaining values picks the smallest live domain. After assigning a value, forward checking removes inconsistent choices from unassigned neighbors. An empty domain ends this branch immediately.|D(B) = {1,2}, A ≠ B, A = 1   ⇒   D(B) = {2}|Among values for the chosen variable, try one that leaves neighbors the most options. Keep a trail of deletions or copy domains per branch. Otherwise one failed guess can quietly sabotage the next.|A has {1,2}, B has {1}, C has {2,3}. Require A≠B and A≠C. Use MRV and forward checking. What is forced?|Start with the singleton.|B=1 removes 1 from A. A=2 then removes 2 from C. Only C=3 remains. A failed branch must restore both domains before trying another value.
Local peace, global disaster|6.2|Trace REVISE in both directions. What counts as support for a value?|Every pair of exams assures me it can fit into two slots. Individually, they’re all telling the truth.|For each value of X look for at least one compatible value in Y. Delete unsupported values. A changed domain can invalidate support elsewhere, so requeue affected incoming arcs until nothing changes.|X < Y, D(X) = D(Y) = {1,2}   ⇒   X = 1, Y = 2|A two-color triangle is already arc consistent. Each color has a different color available next door. Those local witnesses can’t all coexist. We still need search or a stronger constraint.|For X < Y < Z with domains {1,2,3}, propagate to a fixed point. Why revisit X after revising Y?|Start at the right end.|Y loses 3, so X loses 2 and 3. Y must exceed 1, leaving 2, and Z must then be 3. A previously valid witness can disappear.
`,
  m7: `
A promise with a loophole|7.3–7.4|Read implication as a restriction on possible worlds. Find the one forbidden row.|If it rains, I’ll bring an umbrella. It doesn’t rain. I bring one anyway. Which part of my promise have I broken?|Let R mean rain and U mean umbrella. R ⇒ U rules out exactly R true and U false. When R is false the promise places no restriction on U. List the other three worlds before simplifying.|R ⇒ U ≡ ¬R ∨ U|A rule engine can fire from rain to umbrella. Observing an umbrella alone leaves two possible rain values. Reversing the arrow smuggles in a new rule.|Given R ⇒ U and ¬U, which worlds survive? What changes if the evidence is U instead?|Cross out rows violating either statement.|Only (false,false) survives ¬U. With U true, both (true,true) and (false,true) survive. The first inference is modus tollens. The reverse fails.
Objects with opinions|8.1–8.2|Locate constants, predicates, variables and interpretations. What makes a sentence closed?|“Everybody likes somebody” sounds harmless until I ask you to name the lucky person everybody likes.|Take two people, A and B. Each likes only themselves. For each person we can pick a witness. If we have to choose one witness before we know the person, we’re stuck.|∀x ∃y Likes(x,y)   versus   ∃y ∀x Likes(x,y)|Predicate arguments retain relationships that a single proposition would hide. In a recommender, “every user has a relevant item” gives us no universal recommendation.|Build a two-person relation where everyone likes someone else but nobody likes themselves. Is there a universal favorite?|Draw a directed cycle.|Use Likes(A,B) and Likes(B,A) only. Each person likes the other. Neither is liked by both because neither likes themselves.
Negate the whole claim|8.2–8.3|Follow the scope of each quantifier. Identify the domain restriction.|Every student submitted every assignment. I’d like to dispute this. Do I need to find a student who submitted absolutely nothing?|For each student and assignment pair, submission must hold. A single bad pair defeats the claim. Move negation through the universal quantifiers, swapping each to an existential. Negating an implication keeps the premise and denies its conclusion.|¬∀x(P(x) ⇒ Q(x)) ≡ ∃x(P(x) ∧ ¬Q(x))|For a verification task, the right-hand side is a concrete request for a counterexample. Restricting the domain matters. An empty class makes the universal statement vacuously true.|Negate “every user has at least one recommendation” using predicates User and Rec over a mixed domain.|Pick one neglected user. How many items may work for them?|∃u(User(u) ∧ ∀i ¬Rec(u,i)). This assumes Rec already relates users to items. A single missing user–item pair would be insufficient.
A very small courtroom|7.3 and 7.5|Compare truth in a model with entailment by a knowledge base.|I found a world in which my theory is right. I’d like my Nobel Prize now, please.|Entailment asks whether every model satisfying KB also satisfies the query. Take KB = (A ∨ B) ∧ ¬A. Of four rows only A false, B true survives. No counterexample to B remains.|KB ⊨ q   exactly when   KB ∧ ¬q has no model|Truth-table enumeration is expensive at 2ⁿ worlds but makes an excellent oracle for small inference engines. An inconsistent classical KB has no models, so every query passes this test. Check satisfiability separately.|Does A ∨ B entail A? Does adding B settle it? Give a countermodel if possible.|Try satisfying B alone.|A false, B true satisfies both versions and refutes A. Adding ¬B instead would force A.
Proof by running out of options|7.5|Translate implications to clauses. What does the empty clause assert?|There’s something pleasantly petty about proving a statement by giving its opposite every chance to work.|Suppose A, A ⇒ B and B ⇒ C. Add ¬C. Resolve ¬B ∨ C against ¬C to get ¬B. Resolve against ¬A ∨ B to get ¬A. The fact A now produces the empty clause.|(P ∨ X), (¬P ∨ Y)  ⟹  X ∨ Y|Whichever truth value P takes, at least one remaining disjunct must hold. Cancel one complementary pair at a time. Cancelling two at once can turn perfectly consistent facts into a fabricated contradiction.|Resolve (A ∨ B) and (¬A ∨ ¬B) on A. Can you infer contradiction?|Keep both B literals.|The resolvent is B ∨ ¬B, always true. A true and B false satisfies both original clauses. Deleting both pairs would be unsound.
Matching names without cheating|9.1–9.2|Trace a substitution through every occurrence of a variable. Find the occurs check.|My pattern says the sender and recipient are the same person. Your matcher has just happily accepted Alice sending Bob a message.|To unify Send(x,x) with Send(Alice,Bob), position one binds x to Alice. Apply the binding everywhere before checking position two. Distinct constants now clash. Repeated variables impose equality.|Send(x,f(y)) and Send(Alice,f(Bob))  ⇒  {x ↦ Alice, y ↦ Bob}|Standardize variables apart across rules before matching. Otherwise unrelated local names can accidentally become a shared constraint. Finite first-order terms also forbid x = f(x).|Unify P(x,g(x)) with P(f(y),g(f(A))). Give the most general substitution.|After the first match, replace the inner x too.|x = f(y). Matching the second arguments forces y = A. Compose the bindings to obtain x = f(A), y = A.
A joint distribution on a budget|13.1–13.2|Write the product of local conditionals for a directed acyclic graph.|Five binary variables give us 32 rows. Ten give us 1,024. I’d like to stop this little trend before we reach the interesting problems.|For a chain A→B→C use the probability chain rule. The graph asserts that once we know B, C needs no further information from A. Replace P(C given A,B) by P(C given B).|P(A,B,C) = P(A)P(B given A)P(C given B)|A binary root needs one free parameter. A binary child with one binary parent needs two. The chain needs five rather than seven. We paid for that saving with a conditional independence assumption.|Count free parameters in binary A→C←B with independent roots. How many in the unrestricted joint?|Count parent configurations for each node.|One each for A and B plus four for C gives six. The eight joint cells sum to one, leaving seven free values without restrictions.
Do I still need yesterday?|13.2|Trace a chain and a fork with and without evidence at the middle node.|Your train is late. My train is late. We live on opposite sides of town. Did your train somehow manage to delay mine?|Let rain R cause both delays. Conditional on R, suppose delays are independent with probability 0.8 each in rain and 0.1 each in dry weather. Both weather states are equally likely. Average products inside weather groups.|P(both) = ½(0.8² + 0.1²) = 0.325   •   P(one specified delay) = 0.45|The product of marginals is 0.2025. Observing one delay changes what we believe about rain. Once weather is known, that route closes. Chains and forks block on an observed middle node.|In this rain model, find P(rain given the first delay). What is the chance of the second delay once rain and the first delay are known?|Divide the rainy delayed mass by all delayed mass.|0.4/0.45 = 8/9. Given rain, the second delay probability stays 0.8 because the model asserts conditional independence.
Two perfectly good excuses|13.2|Find the exception for two arrows meeting head to head. Check what observing a descendant does.|The alarm went off. I suspect a burnt toast incident. You show me a photograph of a rather large fire. Suddenly I’m less interested in the toaster.|Let two independent causes A and B each have probability 0.1. Alarm C is their deterministic OR. Its probability is 1 − 0.9². Seeing C makes A plausible. Learning B already explains C removes that boost.|P(A given C) = 0.1/0.19   •   P(A given B,C) = 0.1|A collider blocks the path until we observe it or one of its descendants. Opening a path permits dependence. The actual size and sign still depend on the parameters.|In the OR alarm model find P(A given C,¬B). Are A and B independent before observing the alarm?|Which cause is left?|It’s one. A must have triggered the alarm. Before any evidence the roots are independent by construction.
Make the table smaller|13.3|Follow the factors containing a hidden variable. Which factors stay outside the sum?|You can enumerate every possible explanation for an observation. You can also spend your entire weekend doing that.|In A→B→C with C observed, fix A and sum over B. Suppose P(B=1 given A)=0.7 and C’s likelihoods for B=1 and 0 are 0.9 and 0.2. Multiply compatible entries, then add.|m(A) = 0.7·0.9 + 0.3·0.2 = 0.69|Multiply this message by the prior on A and normalize over A. Cost depends on the largest intermediate factor. Eliminating a common hub too early can tie all its neighbors together.|For equally likely A values with evidence likelihoods 0.69 and 0.31, compute the first posterior. Repeat with first prior 0.2.|Normalize the two weighted masses.|Equal priors give 0.69. With unequal priors the result is 0.138/(0.138 + 0.248) ≈ 0.358. Likelihoods alone aren’t posterior probabilities.
The samples we throw away|13.4|Compare rejection sampling with likelihood weighting. Where does evidence enter?|Our evidence turns up once in ten thousand samples. I’ve generated ten thousand samples. Surely I’ve got at least one match.|Independent trials miss every time with probability (1−0.0001)¹⁰⁰⁰⁰, about 37%. Rejection sampling wastes most draws here. Likelihood weighting fixes the observed nodes and multiplies the probability of each observation given its sampled parents.|Estimated P(A given e) = Σ wᵢ 1[Aᵢ] / Σ wᵢ|A few large weights can dominate a large sample. Inspect the effective sample size (Σw)²/Σw². Ten thousand draws can carry surprisingly little independent information.|Weights are 8,1,1. Only the first sample satisfies A. Compute the weighted estimate and effective sample size.|Normalize once for the estimate and square the sum for the numerator of ESS.|The estimate is 0.8. ESS is 100/66 ≈ 1.52. A single sample is making most of the decision.
The umbrella returns|14.1–14.3|Separate the prediction step from the sensor update in HMM filtering.|Remember the umbrella from lesson one? This time people occasionally forget it. Our beautifully crisp implication has had a rough morning.|Yesterday’s rain probability was 0.6. Rain persists with probability 0.7 and starts from dry with probability 0.3. Predict 0.6·0.7 + 0.4·0.3 = 0.54. An umbrella appears with likelihood 0.9 in rain and 0.2 otherwise.|P(rain today given umbrella) = 0.486/(0.486 + 0.092) ≈ 0.841|Filtering summarizes the past using the current belief. Prediction rolls forward without new evidence. Smoothing revises a past belief after later evidence arrives. They answer three distinct time-indexed questions.|Starting from predicted rain 0.54, update on no umbrella using likelihoods 0.9 in rain and 0.2 in dry weather for an umbrella.|Complement each likelihood separately.|Rain mass is 0.054, dry mass 0.368. Normalize to 0.054/0.422 ≈ 0.128. A missing observation, by contrast, would leave the prediction unchanged.
`,
  m10: `
What can we afford to forget?|17.1|Write the transition law and identify everything it conditions on.|You and I are in the same square of a maze. I have the key. You have a charming personality. The door has a fairly strong preference.|A Markov state summarizes everything in the history that changes the distribution of the next state and reward given the action. Position alone fails when opening the door depends on a past pickup. Append a key bit.|P(s′,r given history,a) = P(s′,r given s,a)|If the key is hidden from us, appending its true status to the simulator doesn’t make it observable. A belief over possible states may be needed. This distinction matters when training an agent on privileged simulator inputs.|A robot’s next position depends on its current velocity. Can a policy observing only position distinguish braking from accelerating toward a wall?|Imagine two histories ending at the same coordinate.|No. Opposite velocities can require opposite actions at the same position. Add velocity, assuming the remaining dynamics and rewards depend only on that pair and the action.
When did we get paid?|17.1|Translate a reward assigned to a state into a reward paid on a transition. Write down the first three terms.|I’ve offered you ten rupees. Somewhere between the whiteboard and the code, the offer has become nine. Where did the rupee go?|We’ll use the reward after the current action as the first term. With γ = 0.9, entering a terminal state for 10 now is worth 10. Inserting a zero-reward step first makes it worth nine.|Gₜ = Rₜ₊₁ + γRₜ₊₂ + γ²Rₜ₊₃ + …|A terminal state has zero future value under this convention. Paying on arrival and giving the terminal state a further value of ten counts the prize twice. Texts vary, so draw a timeline before translating formulas.|Rewards are 2,0,8 and then termination. Compute return at γ = 0.5. What is the value one step later?|Start at the last reward and work backwards.|The last return is 8. One step earlier it’s 4. Initially it’s 2 + 0.5·4 = 4. The equal answers are a coincidence of these numbers.
The infinite subscription|17.1|Bound the tail of a discounted sum using a geometric series.|A subscription pays one unit every step, forever. I’d like to pay you nine units for it today. Would you take the deal?|With 0 ≤ γ < 1, call the stream S. Peeling off the first payment gives S = 1 + γS. At γ = 0.9 that’s ten. At 0.5 it’s two. Your answer depends rather dramatically on the discount.|S = 1/(1−γ)   •   tail after H payments ≤ Rmax γᴴ/(1−γ)|The bound assumes absolute rewards at most Rmax. Near one, distant estimates still matter and iterative planning slows down. Discounting is a modeling choice with computational consequences.|At γ = 0.8 and absolute rewards bounded by 2, bound the error after keeping only three rewards.|The omitted tail starts with γ³.|2·0.8³/0.2 = 5.12. The maximum total magnitude is ten, so three terms can still miss over half the bound.
Evaluate the habit|17.1–17.2|Separate the action average from the next-state average.|Before we tell the robot how to improve, how well does its current, mildly questionable routine work?|At a single state a policy quits for 4 half the time and otherwise earns 1 and returns. The policy flips a fresh coin on each visit. Conditioning on the first action gives one equation with the same unknown on both sides.|V = ½·4 + ½(1 + 0.8V)   ⇒   V = 25/6|The outer average is over actions sampled from the policy. Each action may itself have several stochastic outcomes. Collapsing those two sources of randomness into a single deterministic path loses information.|In that quit-or-loop model let the loop probability be 3/4. Compute V with γ = 0.8.|Collect the terms multiplying V.|V = 1 + 0.75 + 0.6V, so V = 4.375. Always looping earns five. The changed policy has improved.
Choose before the coin lands|17.2|Locate the maximum in the optimality equation. Which randomness remains inside it?|You have to call heads or tails before I flip. Your planning code wins every single time. I have questions.|For a fair coin each correct call pays 1 and each wrong call 0. The best expected payoff is 0.5. Maximizing separately for each outcome gives 1 because that calculation gets to see the future.|maxₐ E[R + γV(S′) given s,a]   versus   E[maxₐ payoff(a,coin)]|Bellman optimality takes a maximum over available actions, then averages their possible outcomes inside each candidate value. The next state’s value may choose again because by then the state has been observed.|A pays 8 or 0 with equal chances. B pays 5 for sure. Compute the real optimum and the value with perfect information.|Pick once, then pick separately in each world.|Commit to B for 5. With advance information choose A in the first world and B in the second, averaging 6.5. The extra 1.5 is the value of knowing.
Why a fixed point exists|17.2|Read the convergence argument with the max norm written beside it.|I start every state at a million. You start at zero. Somehow we’re supposed to agree in the end.|Let the largest statewise disagreement be D. For any fixed action, averaging next values changes its estimate by at most γD because probabilities sum to one. The maximum can’t increase that bound. Compare using the first estimate’s winning action, then reverse roles.|‖TV − TW‖∞ ≤ γ‖V − W‖∞|On a finite discounted MDP the contraction has a unique fixed point. After k synchronous sweeps the gap is at most γᵏD. This is a guarantee about repeated exact backups, not every neural approximation.|At γ = 0.5 two estimates differ by at most 64. After how many sweeps is the guaranteed gap strictly below one?|Check the word strictly.|Six sweeps give the bound one. Seven give 0.5. Actual agreement could happen earlier.
Solve the policy twice|17.2|Compare iterative evaluation with solving a simultaneous linear system.|For a tiny world I’d like two independent answers. It’s much harder for a transposed matrix to get away with murder that way.|Policy A→B pays 2. B→B pays 1 forever. With γ = 0.5, V(B) = 1 + 0.5V(B) = 2 and V(A) = 3. Starting from zero, simultaneous sweeps give (2,1) then (2.5,1.5).|V = r + γPV   ⇒   (I − γP)V = r|Row i of P gives next-state probabilities from i. Use a linear solve for small systems. For a large sparse grid, repeated matrix-vector products may be cheaper. Compare residuals under the same reward convention.|For A→B paying 2 and B→B paying 1, change γ to 0.75. Solve and check by substitution.|Start with B.|B = 4 and A = 2 + 3 = 5. Substitution gives (5,4). Using Pᵀ would move mass in the wrong direction for this column of values.
Improve the policy|17.2|Identify where policy iteration holds the policy fixed and where it changes it.|Our current policy quits immediately for 4. Suppose I give you permission to disobey it exactly once.|Instead earn 1 and return, then follow the old policy. At γ = 0.8 this yields 1 + 0.8·4 = 4.2. That single deviation improves the estimate. Make it permanent and reevaluate. Now we get five.|Tπ′Vπ ≥ Vπ   ⇒   Vπ′ ≥ Vπ|A greedy policy π′ can always imitate the old choice. Applying its monotone evaluation operator repeatedly preserves the inequality and converges to its value. Keep an existing action on ties to avoid pointless switching.|At which discount does quitting for 4 tie with earning 1 and coming back to quit? What happens below it?|Solve 1 + 4γ = 4.|The tie is at 0.75. Below it quitting wins. At the tie looping forever is also worth 1/(1−0.75) = 4.
How wrong are we?|17.2|Distinguish a Bellman residual from distance to the unknown optimum.|The last update moved by 0.01. Wonderful. Are we within 0.01 of the answer? At γ = 0.99 I wouldn’t bet on it.|Insert TV between V and V*. The triangle inequality gives the residual plus the distance from TV to TV*. Contract that second distance and move it to the left.|‖V − V*‖∞ ≤ ‖TV − V‖∞/(1−γ)|A residual of 0.01 permits error as large as one at 0.99. Stop according to the tolerance you actually need. Compute the residual on the vector you plan to return.|At γ = 0.9 how small must the residual be to certify max error at most 0.02?|Multiply the desired error by 1−γ.|At most 0.002. That’s a sufficient condition. A larger residual means this bound alone cannot certify the target.
One move left|17.1–17.2|Find where the finite horizon enters the decision rule.|I’ll pay you 3 to leave now. Or spend a move unlocking a chest worth 10 on the following move. You may want to ask when the episode ends.|With one action left, opening the lock earns zero and leaves no time to collect. With two moves and γ = 0.8, unlocking is worth eight. Same physical state, different best action. Give the policy the remaining budget.|V₀ = 0   •   Vₕ(s) = maxₐ E[R + γVₕ₋₁(S′)]|Backward induction works even with γ = 1 for a bounded finite horizon. Each layer depends on a previous layer. Updating in place can accidentally give some states an extra move.|A chest pays 10 one step after unlocking. Quitting pays 3 immediately. At γ = 0.2 which action wins with two moves? What if the chest pays 20?|Discount exactly once.|The first chest is worth two so quit. The second is worth four so unlock. A longer horizon merely makes collection possible.
The episode didn’t end|17.1|Separate a terminal outcome from a cutoff imposed by the simulator.|The simulator stopped at step 200 because somebody had to pay the cloud bill. Did the robot die?|If the underlying task continues, the missing tail still has value. Suppose the last reward is 2 and the next state is worth 10. At γ = 0.9 a one-step target includes another nine. If the transition actually ended the task, it doesn’t.|continuing target = 2 + 0.9·10 = 11   •   terminal target = 2|A time limit that is part of the objective belongs in the state. A sampling cutoff is different. Confusing them creates artificial drops near the end of recorded trajectories.|A logging cutoff follows reward −1 with next value 5 and γ = 0.8. What target would a terminal mask produce? How large is the error?|Compare with a continuing target.|The mask gives −1. The continuing target is 3. The underestimate is four. With a genuine final transition −1 would be correct.
The last modeling decision|17.1–17.2|Compare the assumptions behind a stationary discounted policy and a time-indexed policy.|We’ve spent all this time optimizing the return. I have one mildly inconvenient question. Did we pick the right return?|Option A pays 20 once and ends. Option B pays 1 forever starting now. At γ = 0.9 the stream is worth ten. At 0.99 it’s a hundred. Neither policy changed. Our definition of success did.|1/(1−γ) = 20   ⇒   γ = 0.95|At γ = 1 the continuing sum diverges. A long-run average reward objective can make sense for ongoing service systems, but the discounted contraction proof no longer applies automatically. Specify the criterion before choosing the solver.|Treat the one-off option as entering a zero-reward absorbing state. Compare long-run average rewards. Which wins over a ten-step undiscounted horizon?|Divide cumulative reward by the number of steps before taking the limit.|The one-off average tends to zero. The stream averages one. Over ten steps the one-off pays 20 versus ten, reversing the choice. Same dynamics, different question.
`,
};
export const aiDemos = {
  m5: [
    [
      "Which route wins?",
      "A direct trip costs 8. A transfer costs 2 plus the fare you set. Find where the cheapest route changes without changing the fewest-hop route.",
      0,
      10,
      4,
      0.25,
      (t) => ["Direct", 8, "Transfer", 2 + t],
    ],
    [
      "Break consistency",
      "A→B costs 2. B is 6 from the goal but estimates 3. Slide h(A). Find the interval where h(A) is admissible yet inconsistent.",
      0,
      10,
      6,
      0.25,
      (t) => ["Admissibility slack", 8 - t, "Consistency slack", 5 - t],
    ],
    [
      "How lucky are you?",
      "Choose the chance of earning 10 instead of −2. Compare with a sure 4. Where does a rational gamble begin?",
      0,
      1,
      0.4,
      0.01,
      (t) => ["Gamble", 12 * t - 2, "Safe", 4],
    ],
    [
      "Color a triangle",
      "Choose the number of colors. Count all assignments and then require distinct colors at the three vertices. Why can two colors pass pairwise support checks?",
      1,
      5,
      2,
      1,
      (t) => ["All assignments", t ** 3, "Legal", t * (t - 1) * (t - 2)],
    ],
  ],
  m7: [
    [
      "How much did the rule say?",
      "Choose n independent Boolean symbols including A and B. Compare worlds satisfying A ⇒ B with worlds satisfying A and B.",
      2,
      9,
      4,
      1,
      (t) => ["Implication", 3 * 2 ** (t - 2), "Conjunction", 2 ** (t - 2)],
    ],
    [
      "Proof by exhaustion",
      "Choose n symbols. For KB = A ∨ B count worlds refuting query A before and after adding ¬B. Why is one counterexample enough?",
      2,
      9,
      4,
      1,
      (t) => ["Before", 2 ** (t - 2), "After", 0],
    ],
    [
      "Explain away an alarm",
      "Cause A has probability 0.1. Vary independent cause B’s probability. The alarm fires when either occurs. What changes if we learn B happened?",
      0.01,
      1,
      0.1,
      0.01,
      (t) => [
        "A given alarm",
        0.1 / (0.1 + 0.9 * t),
        "A given B and alarm",
        0.1,
      ],
    ],
    [
      "One more umbrella",
      "Choose yesterday’s rain belief. Rain persists with probability 0.7 and starts with 0.3. Umbrella likelihoods are 0.9 and 0.2. Compare prediction and correction.",
      0,
      1,
      0.6,
      0.01,
      (t) => {
        let p = 0.3 + 0.4 * t;
        return [
          "Prediction",
          p,
          "Posterior",
          (0.9 * p) / (0.9 * p + 0.2 * (1 - p)),
        ];
      },
    ],
  ],
  m10: [
    [
      "What is forever worth?",
      "Set γ for a stream paying 1 every step. Compare with cashing out for 10 now. Find indifference.",
      0,
      0.96,
      0.8,
      0.01,
      (t) => ["Stream", 1 / (1 - t), "Cash", 10],
    ],
    [
      "One Bellman backup",
      "Set your guess V. You can quit for 4 or earn 1 and return at γ = 0.8. Find the intersection of the guess and its optimal update.",
      0,
      10,
      2,
      0.1,
      (t) => ["Guess", t, "Backup", Math.max(4, 1 + 0.8 * t)],
    ],
    [
      "The cost of patience",
      "Starting at zero, evaluate a loop paying one per step. Slide the sweep count. Compare remaining absolute error for two discounts.",
      0,
      40,
      6,
      1,
      (t) => ["γ = 0.5", 2 * 0.5 ** t, "γ = 0.9", 10 * 0.9 ** t],
    ],
    [
      "Last call",
      "Choose the number of moves left. A stream pays 1 per move at γ = 0.8. A one-off exit pays 3. When should the policy switch?",
      1,
      15,
      2,
      1,
      (t) => ["Stream", 5 * (1 - 0.8 ** t), "Exit", 3],
    ],
  ],
};
export const warmups = {
  m5: [
    [
      "Paths and queues",
      "Write two S→G paths with edge costs (1,6) and (4,1). Which first edge leaves a minimum heap first? Which complete path wins?",
      "The prefix costing 1 pops first. The other path costs 5 versus 7. Sorting prefixes doesn’t commit us to their final routes. A binary heap inserts and removes a minimum in O(log n).",
    ],
    [
      "Counting and induction",
      "A tree branches three ways through depth four. Count nodes including the root. Prove the number at depth d.",
      "Depth zero has one node. Each level triples the last, so induction gives 3ᵈ. Sum 1+3+9+27+81 = 121. The frontier alone can contain 81 nodes.",
    ],
    [
      "Minima and expectations",
      "An opponent or a fair coin chooses between −2 and 8. Compare the guaranteed and average payoff.",
      "An adversary can force −2. A fair coin gives (−2+8)/2 = 3. If the weights are rusty, revisit probability lesson 04.",
    ],
  ],
  m7: [
    [
      "Truth tables as sets",
      "Write all worlds for A,B. Intersect the worlds of A ∨ B with those of ¬B.",
      "00,01,10,11. The first set excludes 00, the second contains 00 and 10. The intersection is 10. Entailment is set inclusion.",
    ],
    [
      "Conditioning",
      "Of 20 messages, six are flagged and two flagged messages are spam. Four are spam overall. Reverse the conditional.",
      "P(spam given flag) = 2/6. P(flag given spam) = 2/4. The numerator stays fixed. The denominator follows the evidence.",
    ],
    [
      "Multiplying tables",
      "For binary X, multiply prior (0.8,0.2) by evidence likelihoods (0.1,0.9). Sum out X and then normalize the products.",
      "Products 0.08 and 0.18 sum to 0.26. The posterior is (4/13,9/13). Match rows by variable value before multiplying.",
    ],
  ],
  m10: [
    [
      "A row of probabilities",
      "A transition row is (0.25,0.75). Successor values are (8,4). Compute expected value and add reward 2 with discount 0.8.",
      "The dot product is 5. Discount only the future term. The backup gives 2 + 0.8·5 = 6.",
    ],
    [
      "Infinite sums",
      "Write three terms of a stream paying 2 with γ = 0.75. Solve for its entire value.",
      "2 + 1.5 + 1.125. The remaining tail repeats the stream with a scale factor. S = 2 + 0.75S gives S = 8.",
    ],
    [
      "Max norm and contraction",
      "Find the max norm of (3,−5). If an operator halves distances, bound a gap of 5 after three applications.",
      "Take the largest absolute coordinate, 5. Three halvings give at most 5/8. A row of nonnegative weights summing to one cannot amplify the maximum absolute error.",
    ],
  ],
};
export const aiGuide = {
  m5: {
    plan: "14 hours · 1 h pre-math, 6 h for the four topics with AIMA, 4 h coding, 2 h written work and 1 h for review and the exam.",
    read: [
      "Read AIMA chapters 3, 5 and 6. Take the same map and give it a toll, a hostile gatekeeper and a scheduling constraint. Write down what each formulation has to remember.",
      "After AIMA, trace one CS221 search example with a priority queue. Compare tie handling with your implementation.",
    ],
    tips: [
      "Use identical maps and successor order. Store g separately from priority. Check the cost even when both searches return no path.",
      "Cache exact minimax values. Never label a cutoff bound as an exact value. For Sudoku recompute the remaining domains after each guess. An empty domain ends that branch.",
    ],
    results: [
      "Compare expansion totals. On open grids equal f values make tie-breaking surprisingly important.",
      "There are 5,478 legal boards including the empty one. Stop generating moves after a win. Remove one clue and see if the solver still finds a legal completion.",
    ],
    proof: [
      [
        "Track a frontier prefix of an optimal route.",
        "Assume finite branching, a reachable optimum, edge costs bounded below by ε > 0 and h ≥ 0 with h(goal)=0. Until an optimal goal pops, a prefix on its path remains queued. Its f ≤ C* by admissibility. A suboptimal goal has f = g > C* and cannot pop first. Only finitely many prefixes can have f ≤ C*. Zero-cost infinite branches require an extra termination argument. Graph search may discard the cheaper prefix on a repeated state. Consistency makes first expansion final, or reopen on improvements.",
      ],
      [
        "Force an equality to propagate one edge beyond the assigned variable.",
        "MAX chooses a sure 3 or a fair chance between 0 and 8. The chance backup is 4, so choose it. For the CSP set A=B, B=C and A≠C on binary domains. Assign A=0. Forward checking leaves B={0}, C={1}, both nonempty. Revising B against C removes its only value.",
      ],
    ],
    gate: [
      "S→G costs 9. S→A costs 2 and A→G costs 4. Give UCS cost, A* cost with h(A)=8 and other estimates zero, a valid repair and finite-graph UCS complexity.",
      "UCS returns 6. A* sees f(A)=10 and pops the goal at 9. Use h(A)=4 or zero. With adjacency lists and an indexed binary heap, UCS takes O((V+E) log V) time and O(V) extra space.",
    ],
    video:
      "Pause before the first cutoff in the games lecture. Record both bounds and the exact leaf you expect to skip.",
  },
  m7: {
    plan: "14 hours · 1 h pre-math, 6 h reading and lessons, 4 h coding, 2 h written proofs and 1 h recall and assessment.",
    read: [
      "Start with AIMA chapters 7–9 and 12–14. Write the umbrella example first as a rule and then as a noisy sensor. Give one possible world the rule forbids.",
      "Optional MML chapter 11 bridge. Treat a mixture label as a hidden variable. Identify where the likelihood sums over its possible values.",
    ],
    tips: [
      "Encode positive and negative literals by signed integers. Add the negated query and saturate under single-pivot resolution.",
      "Use a tiny factor table keyed by tuples. Keep evidence fixed, multiply factors containing the eliminated variable, then sum over that variable alone.",
    ],
    results: [
      "Try a KB with no models. Classical entailment now returns true for both polarities of every query.",
      "Change the elimination order. The normalized answer should agree even if the largest temporary table changes size.",
    ],
    proof: [
      [
        "Use one witness per person, then try a single witness for everybody.",
        "Everyone reads a book gives ∀x(Person(x) ⇒ ∃y(Book(y) ∧ Reads(x,y))). Some book is read by everyone gives ∃y(Book(y) ∧ ∀x(Person(x) ⇒ Reads(x,y))). Nobody reads everything gives ∀x(Person(x) ⇒ ∃y(Book(y) ∧ ¬Reads(x,y))). Give Alice and Bob one different book each, with no sharing. The first and third hold, the second fails.",
      ],
      [
        "Use independent causes and a deterministic OR.",
        "Let A and B each occur with probability 0.2. P(C)=1−0.8²=0.36. P(A given C)=5/9 drops to 0.2 given B and C. Eliminate B via m(a)=Σᵦ P(b)P(C given a,b), yielding 0.2 for a false and 1 for true. Weight by the prior and normalize. In a star with d binary leaves, eliminating the center first can create a 2ᵈ-entry factor. Eliminating leaves first sends unary messages.",
      ],
    ],
    gate: [
      "For binary A,B the counts for A=0 are (6,2) and for A=1 are (1,3), columns B=0,1. Find P(A=1 given B=1). Does B entail A if every observed row is possible? Are they independent? In A→C←B with independent roots, what can observing C change?",
      "Three of five. No, two counterexamples exist. The table is dependent since 3/5 differs from 4/12. In the separate collider model, observing C can make the independent roots dependent.",
    ],
    video:
      "Pause before each variable elimination step. Write the scope of the resulting factor before computing its entries.",
  },
  m10: {
    plan: "16 hours · 1 h pre-math, 8 h for lessons with AIMA, 4 h for gridworld labs, 2 h for proofs and 1 h for recall and assessment.",
    read: [
      "Read AIMA §§17.1–17.2. Annotate each reward with its payment time. Convert one example to the arrival-reward convention used here.",
      "Use Sutton & Barto chapters 3–4 after AIMA. Translate one stochastic policy into a transition matrix. Check its row sums.",
    ],
    tips: [
      "Use states 0 and 15 as absorbing terminals. Pay −1 per move, including entry. Hold position at walls. The second lab reuses this environment.",
      "Run lab one first in the same notebook. Compare full sets of maximizing actions. A different tie break needn’t imply a different policy value.",
    ],
    results: [
      "Every transition row should sum to one. Verify both terminal values are zero before trusting the comparison.",
      "A log residual plot can hit zero. Floor the plotted values only. Compare decisions across discounts before assuming the policies must differ.",
    ],
    proof: [
      [
        "Condition on the next state, then move the discounted term to the left.",
        "For a finite stationary policy, bounded rewards and 0 ≤ γ < 1, v = r + γPv by total expectation. P is stochastic, so its induced infinity norm is one. The series Σₖ (γP)ᵏ converges and inverts I−γP. Solve the system numerically. For any action the backup difference is bounded by γ‖v−w‖∞. At each state compare the maximizing action under v with the same action under w, then reverse the roles. Taking the largest absolute difference proves contraction.",
      ],
      [
        "Use simultaneous updates with a zero initial vector.",
        "States A,B,T with T terminal. At A quit for 1 or go to B for 0. B goes to T for 4. With γ=0.5 the first sweep gives (1,4,0), the second (2,4,0). Delaying the 4 by one extra step discounts it again. Setting V(T)=4 as well as paying 4 on entry would count the prize twice.",
      ],
    ],
    gate: [
      "At A quit for 3 or go to B for 1. B returns to A for 4. Use γ=0.5. Give two synchronous sweeps from zero, solve the optimal values and bound error at residual 0.1.",
      "First (3,4), then (3,5.5). Following the loop gives A=1+0.5(4+0.5A), so A=4 beats quitting and B=6. Error is at most 0.1/(1−0.5)=0.2.",
    ],
    video:
      "Pause a dynamic programming lecture at a grid sweep. Predict one corner update, including the probability of staying put.",
  },
};
export const aiLabs = {
  m5: [
    `import heapq, random
def solve(blocked, guided):
    start, goal = (0,0), (9,9)
    best, queue, expanded = {start:0}, [(0,0,start)], 0
    while queue:
        _,g,u = heapq.heappop(queue)
        if best[u] != g: continue
        if u == goal: return g, expanded
        expanded += 1
        for dx,dy in [(0,1),(0,-1),(1,0),(-1,0)]:
            x,y = u[0]+dx,u[1]+dy
            v = x,y
            if not (0<=x<10 and 0<=y<10) or v in blocked: continue
            if g+1 >= best.get(v,float('inf')): continue
            best[v] = g+1
            h = 18-x-y if guided else 0
            heapq.heappush(queue,(g+1+h,g+1,v))
    return None, expanded
for seed in range(30):
    rng = random.Random(seed)
    walls = {(i,j) for i in range(10) for j in range(10)
             if rng.random()<.22} - {(0,0),(9,9)}
    u,a = solve(walls,False),solve(walls,True)
    assert u[0]==a[0]
    print(seed,u,a)
for guided in [False,True]:
    assert solve({(0,1),(1,0)},guided)[0] is None`,
    `from functools import cache
lines = ['012','345','678','036','147','258','048','246']
seen = set()
def children(s):
    mark = 'X' if s.count('X')==s.count('O') else 'O'
    for i,c in enumerate(s):
        if c=='.': yield s[:i]+mark+s[i+1:]
def terminal(s):
    for line in lines:
        t = ''.join(s[int(i)] for i in line)
        if t in ('XXX','OOO'): return -1
    if '.' not in s: return 0
@cache
def minimax(s):
    seen.add(s)
    v = terminal(s)
    if v is not None: return v
    return max(-minimax(t) for t in children(s))
def ab(s,a=-2,b=2):
    v = terminal(s)
    if v is not None: return v
    best = -2
    for t in children(s):
        best = max(best,-ab(t,-b,-a))
        a = max(a,best)
        if a>=b: break
    return best
assert minimax('.'*9)==0 and len(seen)==5478
assert all(ab(s)==minimax(s) for s in list(seen))

def units(i):
    return i//4,i%4,(i//8)*2+i%4//2
def peers(i,j):
    return any(x==y for x,y in zip(units(i),units(j)))
def sudoku(s):
    domains = {}
    for i,c in enumerate(s):
        used = {v for j,v in enumerate(s) if j!=i and peers(i,j)}
        if c!='.' and c in used: return None
        if c=='.':
            domains[i] = set('1234')-used
            if not domains[i]: return None
    if not domains: return s
    i = min(domains,key=lambda j:len(domains[j]))
    for value in sorted(domains[i]):
        result = sudoku(s[:i]+value+s[i+1:])
        if result: return result
answer = sudoku('1..4.4.22.4.4..1')
assert answer and sudoku(answer)==answer
print(answer)`,
  ],
  m7: [
    `from itertools import product
def worlds(kb):
    for bits in product([False,True], repeat=3):
        w = {i+1 if v else -i-1 for i,v in enumerate(bits)}
        if all(w.intersection(c) for c in kb): yield w
def resolution(kb,q):
    clauses = set(map(frozenset,kb+[{ -q }]))
    while frozenset() not in clauses:
        new = {(a-{x}) | (b-{-x}) for a in clauses
               for b in clauses for x in a if -x in b}
        if new <= clauses: return False
        clauses.update(new)
    return True
for kb in [[{1},{-1,2},{-2,3}],[{1,2},{-2,3}],[{1},{-1}]]:
    for q in [1,2,3,-1,-2,-3]:
        assert all(q in w for w in worlds(kb)) == resolution(kb,q)`,
    `from itertools import product
from math import prod
def rows(scope):
    for bits in product([0,1],repeat=len(scope)):
        yield dict(zip(scope,bits))
def factor(scope,f):
    return scope,{tuple(row.values()):f(row) for row in rows(scope)}
def value(F,row):
    s,t = F
    return t[tuple(row[k] for k in s)]
def prob(x,p): return p if x else 1-p
# A and B cause C. C influences D and E. Observe E=1.
fs = [factor('A',lambda w:prob(w['A'],.2)),
      factor('B',lambda w:prob(w['B'],.4)),
      factor('ABC',lambda w:prob(w['C'],.1+.3*w['A']+.4*w['B'])),
      factor('CD',lambda w:prob(w['D'],.2+.6*w['C'])),
      factor('CE',lambda w:prob(w['E'],.1+.8*w['C'])),
      factor('E',lambda w:w['E'])]
def joint(row): return prod(value(f,row) for f in fs)
exact = sum(joint(w)*w['A'] for w in rows('ABCDE'))/sum(
    joint(w) for w in rows('ABCDE'))
def eliminate(order):
    work = fs.copy()
    for x in order:
        hit = [f for f in work if x in f[0]]
        work = [f for f in work if x not in f[0]]
        scope = sorted(set().union(*(set(s) for s,t in hit))-{x})
        def marginal(w):
            return sum(prod(value(f,{**w,x:i}) for f in hit) for i in [0,1])
        work.append(factor(scope,marginal))
    p = [prod(value(f,w) for f in work) for w in rows('A')]
    return p[1]/sum(p)
for order in ('EDCB','CBDE'):
    assert abs(exact-eliminate(order))<1e-10
rain = .6
for umbrella in (True,False,True):
    prior = .7*rain+.3*(1-rain)
    a,b = (.9,.2) if umbrella else (.1,.8)
    rain = a*prior/(a*prior+b*(1-prior))
    print(rain)`,
  ],
  m10: [
    `import numpy as np
P = np.zeros((16,4,16))
R = -np.ones((16,4))
moves = [(0,1),(1,0),(0,-1),(-1,0)]
for s in range(16):
    if s in (0,15):
        P[s,:,s] = 1
        R[s] = 0
        continue
    for a in range(4):
        for offset,p in [(0,.8),(-1,.1),(1,.1)]:
            dx,dy = moves[(a+offset)%4]
            x,y = s//4+dx,s%4+dy
            t = 4*x+y if 0<=x<4 and 0<=y<4 else s
            P[s,a,t] += p
np.testing.assert_allclose(P.sum(axis=2),1)
M,r = P.mean(axis=1),R.mean(axis=1)
exact = np.linalg.solve(np.eye(16)-.9*M,r)
v = np.zeros(16)
for _ in range(500): v = r+.9*M@v
assert np.max(abs(v-exact)) < 1e-8
print(v.reshape(4,4))`,
    `# Continue in the same notebook after lab one.
import matplotlib.pyplot as plt
I = np.arange(16)
for gamma in (.5,.9,.99):
    def q(v): return R+gamma*(P@v)
    def greedy(v):
        Q = q(v)
        return Q >= Q.max(axis=1,keepdims=True)-1e-9
    v = np.zeros(16)
    history = []
    for _ in range(10000):
        new = q(v).max(axis=1)
        history.append(np.max(abs(new-v)))
        if history[-1]<1e-12: break
        v = new
    pi = np.zeros(16,dtype=int)
    for _ in range(100):
        w = np.linalg.solve(np.eye(16)-gamma*P[I,pi],R[I,pi])
        keep = greedy(w)[I,pi]
        if keep.all(): break
        pi = np.where(keep,pi,q(w).argmax(axis=1))
    assert keep.all() and history[-1]<1e-12
    assert np.max(abs(v-w))<1e-8
    assert np.array_equal(greedy(v),greedy(w))
    plt.semilogy(np.maximum(history,1e-16),label=str(gamma))
plt.xlabel("Sweep")
plt.ylabel("Bellman residual")
plt.legend()
plt.show()`,
  ],
};
