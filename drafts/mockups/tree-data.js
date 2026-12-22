/* Shared mockup dataset. Mirrors drafts/course-catalog-v2.md.
   Not part of the app: nothing here is loaded by index.html or cached by sw.js. */
const TREE = {
  courses: [
    { id:'100', title:'Mathematics for Machine Learning', short:'Mathematics for ML',
      seq:'core', tier:1, cost:0, maps:'MML Parts I–II',
      perk:'Fluency', perkText:'Matrix calculus and probability no longer stall you in a paper.',
      modules:[{id:'m1',t:'Linear algebra foundations',h:14},{id:'m2',t:'Eigenvectors, SVD & representations',h:10},
               {id:'m3',t:'Calculus & optimization',h:18},{id:'m4',t:'Probability & statistical reasoning',h:18}],
      projects:[] },
    { id:'101', title:'Artificial Intelligence: Principles & Techniques', short:'AI: Principles & Techniques',
      seq:'core', tier:2, cost:2, maps:'CS221',
      perk:'Formulation', perkText:'State a new problem as search, CSP or MDP and defend the choice.',
      modules:[{id:'m5',t:'Search, games & constraints',h:14},{id:'m7',t:'Logic & probabilistic inference',h:14},
               {id:'m10',t:'MDPs & dynamic programming',h:16}],
      projects:[] },
    { id:'102', title:'Machine Learning', short:'Machine Learning',
      seq:'core', tier:2, cost:2, maps:'CS229',
      perk:'Measurement', perkText:'No number enters your notes without an interval.',
      modules:[{id:'m6',t:'Learning from data',h:18},{id:'m8',t:'Information theory & estimation',h:12},
               {id:'m18',t:'Evaluation, calibration & uncertainty',h:14}],
      projects:[] },
    { id:'201', title:'Deep Learning', short:'Deep Learning',
      seq:'core', tier:3, cost:3, maps:'CS230 + CS224N',
      perk:'Architecture', perkText:'Rebuild masked multi-head attention from an empty file.',
      modules:[{id:'m9',t:'Neural networks & PyTorch',h:22},{id:'m13',t:'Attention & transformer architectures',h:18},
               {id:'m14',t:'Representation learning & embeddings',h:14}],
      projects:[] },
    { id:'202', title:'Deep Reinforcement Learning', short:'Deep RL',
      seq:'core', tier:4, cost:4, maps:'CS224R + CS234',
      perk:'Policy', perkText:'Derive the policy gradient and the KL-regularized optimum cold.',
      modules:[{id:'m11',t:'Learning values from experience',h:18},{id:'m12',t:'Policy gradients & CS224R readiness',h:22},
               {id:'m17',t:'Preference learning & post-training',h:18}],
      projects:[{id:'p8',t:'Off-policy evaluation harness',h:36},{id:'p9',t:'AlphaZero-lite',h:60}] },
    { id:'203', title:'Deep Generative Models', short:'Deep Generative Models',
      seq:'core', tier:4, cost:3, maps:'CS236',
      perk:'Distribution', perkText:'Place any generative family on the trilemma and justify it.',
      modules:[{id:'m15',t:'Generative modeling, likelihood & decoding',h:16},
               {id:'m30',t:'Latent-variable, flow & score-based models',h:20}],
      projects:[] },
    { id:'301', title:'Language Modeling from Scratch', short:'LM from Scratch',
      seq:'sys', tier:4, cost:4, maps:'CS336 + CS324',
      perk:'Scale', perkText:'Cost a training run before you start it, within an order of magnitude.',
      modules:[{id:'m16',t:'Scaling, compute budgets & training economics',h:12}],
      projects:[{id:'p1',t:'Distributed training miniature',h:60},{id:'p11',t:'LLM from scratch',h:72}] },
    { id:'302', title:'Machine Learning Systems Engineering', short:'ML Systems Engineering',
      seq:'sys', tier:5, cost:4, maps:'CS329S',
      perk:'Service', perkText:'Size a serving tier from a traffic spec and defend every number.',
      modules:[{id:'m20',t:'Inference serving & the economics of tokens',h:18},
               {id:'m22',t:'Retrieval & knowledge systems',h:18}],
      projects:[{id:'p2',t:'LLM inference server',h:60},{id:'p3',t:'ANN index from scratch',h:48},
                {id:'p4',t:'Two-tower retrieval',h:48},{id:'p5',t:'Point-in-time feature store',h:36}] },
    { id:'303', title:'Distributed Systems Practicum', short:'Distributed Systems',
      seq:'sys', tier:6, cost:3, maps:'CS244B, CS245, MIT 6.5840', gap:true,
      perk:'Consensus', perkText:'Break your own system and prove it still agrees.',
      modules:[],
      projects:[{id:'p6',t:'Raft with a fault injector',h:72},{id:'p7',t:'Cost-based query optimizer',h:48}] },
    { id:'401', title:'Designing Agentic Systems', short:'Designing Agentic Systems',
      seq:'sys', tier:6, cost:5, maps:'no equivalent',
      perk:'Design', perkText:'Requirements to failure modes in 30 minutes, with numbers.',
      modules:[{id:'m19',t:'Systems with a model in the loop',h:12},{id:'m21',t:'Context engineering & memory',h:16},
               {id:'m23',t:'Tools, actions & effects',h:16},{id:'m24',t:'Orchestration & durability',h:18}],
      projects:[{id:'p10',t:'Paper-to-reproduction agent',h:60}] },
    { id:'402', title:'Operating Agentic Systems', short:'Operating Agentic Systems',
      seq:'sys', tier:7, cost:5, maps:'no equivalent',
      perk:'Operation', perkText:'Attack, measure and price your own system — then fix what you found.',
      modules:[{id:'m25',t:'Reliability, failure & degradation',h:16},{id:'m26',t:'Evaluation & observability',h:18},
               {id:'m27',t:'Security & trust boundaries',h:16},{id:'m28',t:'Cost, capacity & unit economics',h:12},
               {id:'m29',t:'Design reviews under constraint',h:20}],
      projects:[] }
  ],
  edges: [['100','101'],['100','102'],['102','201'],['101','202'],['201','202'],
          ['201','203'],['201','301'],['301','302'],['302','303'],['302','401'],['401','402']],
  // A plausible mid-game save.
  save: {
    done:   ['m1','m2','m3','m4','m6','m8','m18','m5','m7','m9'],
    active: ['m10','m13'],
    claimed:['100','102'],      // master skills taken
    unlocked:['100','101','102','201'],
    sp: 3, spEarned: 10, spSpent: 7
  }
};

TREE.byId = Object.fromEntries(TREE.courses.map(c => [c.id, c]));
TREE.prereqs = id => TREE.edges.filter(e => e[1] === id).map(e => e[0]);
TREE.moduleState = (cid, mid) => {
  const s = TREE.save;
  if (s.done.includes(mid)) return 'done';
  if (s.active.includes(mid)) return 'active';
  return s.unlocked.includes(cid) ? 'ready' : 'locked';
};
TREE.courseState = c => {
  const s = TREE.save;
  if (!s.unlocked.includes(c.id)) return 'locked';
  const done = c.modules.filter(m => s.done.includes(m.id)).length;
  if (c.modules.length && done === c.modules.length) return s.claimed.includes(c.id) ? 'mastered' : 'claimable';
  return 'open';
};
TREE.courseProgress = c => {
  const done = c.modules.filter(m => TREE.save.done.includes(m.id)).length;
  return { done, total: c.modules.length };
};
TREE.hours = c => c.modules.reduce((a, m) => a + m.h, 0);
TREE.totals = (() => {
  const mods = TREE.courses.flatMap(c => c.modules);
  const h = mods.reduce((a, m) => a + m.h, 0);
  const doneH = mods.filter(m => TREE.save.done.includes(m.id)).reduce((a, m) => a + m.h, 0);
  return { modules: mods.length, done: TREE.save.done.length, hours: h, doneHours: doneH,
           projects: TREE.courses.flatMap(c => c.projects).length };
})();
