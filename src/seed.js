const { hashPassword } = require('./auth');

function createRng(seed = 421337) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DOMAINS = [
  'AI & Machine Learning',
  'Full-Stack Engineering',
  'Data Engineering & Big Data',
  'Cloud & DevOps',
  'Product Management',
  'FinTech & Quant',
  'Cybersecurity',
  'Consulting & Strategy',
  'UI/UX Design',
  'Marketing & Growth'
];

const CITIES = [
  'Bengaluru', 'Hyderabad', 'Mumbai', 'New Delhi', 'Pune',
  'Chennai', 'Gurugram', 'Noida', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Remote'
];

const MODES = ['Online', 'In Office', 'Hybrid', 'Work from Home'];

const ORGS = [
  ['ApexTech Systems', 'AT'], ['CloudScale AI', 'CS'], ['FinVerse Labs', 'FV'],
  ['QuantumLabs', 'QL'], ['NexaCorp', 'NC'], ['NovaRetail', 'NR'],
  ['VeloDrive Mobility', 'VD'], ['BluePeak Consulting', 'BP'], ['HyperGrid Data', 'HG'],
  ['PixelForge Studio', 'PF'], ['SphereRoot Tech', 'SR'], ['IndiStox Analytics', 'IX'],
  ['ByteCraft Global', 'BC'], ['Aether Robotics', 'AR'], ['Stratos Cloud', 'SC']
];

const COLLEGES = [
  'IIT Delhi', 'IIT Bombay', 'IIT Madras', 'IIT Kanpur', 'IIT Roorkee',
  'NIT Trichy', 'NIT Surathkal', 'BITS Pilani', 'IIIT Hyderabad',
  'DTU Delhi', 'VIT Vellore', 'NSUT Delhi', 'SRCC Delhi', 'IIM Ahmedabad', 'Jadavpur University'
];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Ishaan', 'Diya', 'Ananya', 'Riya', 'Kavya',
  'Rohan', 'Siddharth', 'Meera', 'Pranav', 'Neha', 'Tanvi', 'Kabir', 'Arjun'
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Verma', 'Kulkarni', 'Nair', 'Iyer', 'Gupta', 'Mehta',
  'Reddy', 'Chatterjee', 'Deshmukh', 'Joshi', 'Malhotra', 'Singh', 'Bansal', 'Rao'
];

const SKILLS_POOL = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'Spark',
  'Kafka', 'Kubernetes', 'Docker', 'AWS', 'System Design', 'Machine Learning',
  'PyTorch', 'Product Strategy', 'Financial Modeling', 'DSA', 'Go', 'Redis', 'Figma'
];

const CURATED_OPPORTUNITIES = [
  {
    slug: 'global-brandstorm-challenge-2027',
    title: 'Global Brandstorm Innovation Challenge 2027',
    org_name: 'NovaRetail Global',
    org_logo: 'NR',
    category: 'competition',
    sub_type: 'Case & Innovation',
    domain: 'Consulting & Strategy',
    mode: 'Online',
    location: 'Online',
    stipend_min: 0,
    stipend_max: 1000000,
    reward_label: '₹10,00,000 + PPIs',
    is_paid: 1,
    is_featured: 1,
    difficulty: 'Intermediate',
    team_size_min: 2,
    team_size_max: 3,
    eligibility: 'Undergraduate & MBA Students across all streams',
    daysLeft: 14,
    tags_text: 'Innovation Strategy Case Study Retail AI Marketing PPI',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Online Strategy Quiz', status: 'Live', window: 'Day 1 - Day 14' },
      { round: 2, name: '3-Slide Executive Pitch Deck', status: 'Upcoming', window: 'Day 16 - Day 24' },
      { round: 3, name: 'National Jury Finale (Mumbai)', status: 'Upcoming', window: 'Day 30' }
    ]),
    description: 'Design next-generation omnichannel commerce experiences powered by real-time personalization and sustainable supply chains. Top teams unlock Pre-Placement Interviews (PPIs) and ₹10L prize pool.'
  },
  {
    slug: 'aiforce-cloud-bigdata-hackathon',
    title: 'AIforce Distributed Big-Data Hackathon 2027',
    org_name: 'CloudScale AI',
    org_logo: 'CS',
    category: 'hackathon',
    sub_type: '48-Hour Buildathon',
    domain: 'Data Engineering & Big Data',
    mode: 'Hybrid',
    location: 'Bengaluru',
    stipend_min: 0,
    stipend_max: 500000,
    reward_label: '₹5,00,000 + Cloud Credits',
    is_paid: 1,
    is_featured: 1,
    difficulty: 'Hard',
    team_size_min: 1,
    team_size_max: 4,
    eligibility: 'Engineering Students & Early Career Developers (0-2 yrs)',
    daysLeft: 9,
    tags_text: 'Hackathon Big Data Streaming Kafka SQLite Spark LLM Vector Search',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Architecture & Dataset Proposal', status: 'Live', window: 'Day 1 - Day 9' },
      { round: 2, name: '48-Hour Live Prototype Build', status: 'Upcoming', window: 'Day 12 - Day 14' },
      { round: 3, name: 'Live Demo & Load-Test Audit', status: 'Upcoming', window: 'Day 15' }
    ]),
    description: 'Architect low-latency streaming ingestion and semantic search pipelines handling 100K+ events/sec. Showcase real benchmarks, fault tolerance, and interactive telemetry.'
  },
  {
    slug: 'ideationx-product-sprint-3',
    title: 'IdeationX Product Management Sprint 3.0',
    org_name: 'FinVerse Labs',
    org_logo: 'FV',
    category: 'competition',
    sub_type: 'Product Teardown',
    domain: 'Product Management',
    mode: 'Online',
    location: 'Online',
    stipend_min: 0,
    stipend_max: 250000,
    reward_label: '₹2,50,000 + PM Internship',
    is_paid: 1,
    is_featured: 1,
    difficulty: 'Intermediate',
    team_size_min: 1,
    team_size_max: 3,
    eligibility: 'Open to all B.Tech, MBA, and Design students',
    daysLeft: 18,
    tags_text: 'Product Management PRD Funnel Metrics FinTech Payments UPI',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Product Sense & Metrics MCQ', status: 'Live', window: 'Day 1 - Day 18' },
      { round: 2, name: 'Detailed PRD & Wireframe Deck', status: 'Upcoming', window: 'Day 20 - Day 28' },
      { round: 3, name: 'VP Product Panel Defense', status: 'Upcoming', window: 'Day 33' }
    ]),
    description: 'Reimagine cross-border student micro-investing and credit scoring with actionable KPI trees, retention loops, and compliance guardrails.'
  },
  {
    slug: 'fintech-quant-pitchfest-2027',
    title: 'FinTech Algorithmic & Quant Pitchfest',
    org_name: 'IndiStox Analytics',
    org_logo: 'IX',
    category: 'competition',
    sub_type: 'Quant Finance',
    domain: 'FinTech & Quant',
    mode: 'Online',
    location: 'Mumbai',
    stipend_min: 0,
    stipend_max: 350000,
    reward_label: '₹3,50,000 + Trading Desk PPO',
    is_paid: 1,
    is_featured: 1,
    difficulty: 'Hard',
    team_size_min: 1,
    team_size_max: 2,
    eligibility: 'Quantitative & CS/Mathematics Undergraduates & Postgraduates',
    daysLeft: 11,
    tags_text: 'Quant Trading Backtesting Time Series Python Statistics Equities',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Probability & Market Microstructure Test', status: 'Live', window: 'Day 1 - Day 11' },
      { round: 2, name: 'Historical Alpha Backtest Submission', status: 'Upcoming', window: 'Day 14 - Day 21' }
    ]),
    description: 'Build statistically robust alpha signals on 5 years of intraday equity bars while controlling turnover, drawdown, and regime shifts.'
  },
  {
    slug: 'webiz-fullstack-buildathon',
    title: 'Webiz Full-Stack Distributed Systems Buildathon',
    org_name: 'ApexTech Systems',
    org_logo: 'AT',
    category: 'hackathon',
    sub_type: 'Full-Stack Challenge',
    domain: 'Full-Stack Engineering',
    mode: 'Online',
    location: 'Online',
    stipend_min: 0,
    stipend_max: 200000,
    reward_label: '₹2,00,000 + Fast-Track SDE-1',
    is_paid: 1,
    is_featured: 1,
    difficulty: 'Intermediate',
    team_size_min: 1,
    team_size_max: 4,
    eligibility: 'All College Students & Fresh Graduates',
    daysLeft: 7,
    tags_text: 'Node.js React SQLite REST API WebSockets Caching Rate Limiting',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Timed Coding Screening', status: 'Live', window: 'Day 1 - Day 7' },
      { round: 2, name: 'Full-Stack App & Backend Stress Test', status: 'Upcoming', window: 'Day 9 - Day 11' }
    ]),
    description: 'Ship a resilient web platform with FTS indexing, LRU caching, rate limiting, and live telemetry dashboards.'
  },
  {
    slug: 'data-engineering-intern-hypergrid',
    title: 'Data Engineering & Big-Data Pipeline Intern',
    org_name: 'HyperGrid Data',
    org_logo: 'HG',
    category: 'internship',
    sub_type: 'Summer / 6-Month Intern',
    domain: 'Data Engineering & Big Data',
    mode: 'Hybrid',
    location: 'Bengaluru',
    stipend_min: 45000,
    stipend_max: 60000,
    reward_label: '₹45K - 60K / month',
    is_paid: 1,
    is_featured: 0,
    difficulty: 'Intermediate',
    team_size_min: 1,
    team_size_max: 1,
    eligibility: 'Pre-final & Final Year B.Tech / M.Tech CS/IT',
    daysLeft: 16,
    tags_text: 'SQL Spark Kafka ETL Parquet Python Data Warehouse Big Data',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Resume & SQL Screening', status: 'Live', window: 'Rolling' },
      { round: 2, name: 'Data Modeling Technical Interview', status: 'Upcoming', window: 'Week 2' }
    ]),
    description: 'Work on distributed CDC ingestion pipelines processing 40TB/day, partition pruning, and columnar query optimization.'
  },
  {
    slug: 'backend-systems-intern-apextech',
    title: 'Backend Systems & Distributed API Intern',
    org_name: 'ApexTech Systems',
    org_logo: 'AT',
    category: 'internship',
    sub_type: '6-Month Intern + PPO',
    domain: 'Full-Stack Engineering',
    mode: 'In Office',
    location: 'Pune',
    stipend_min: 35000,
    stipend_max: 50000,
    reward_label: '₹35K - 50K / month',
    is_paid: 1,
    is_featured: 0,
    difficulty: 'Intermediate',
    team_size_min: 1,
    team_size_max: 1,
    eligibility: '2026 / 2027 Batch CS/ECE Students',
    daysLeft: 19,
    tags_text: 'Node.js Go PostgreSQL Redis REST Microservices Concurrency',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Online DSA Coding Round', status: 'Live', window: 'Rolling' },
      { round: 2, name: 'Backend Architecture Pairing', status: 'Upcoming', window: 'Week 2' }
    ]),
    description: 'Build high-concurrency microservices, idempotent payment webhooks, and distributed rate limiters.'
  },
  {
    slug: 'ml-research-intern-quantumlabs',
    title: 'Applied ML & LLM Evaluation Intern',
    org_name: 'QuantumLabs',
    org_logo: 'QL',
    category: 'internship',
    sub_type: 'Research Intern',
    domain: 'AI & Machine Learning',
    mode: 'Work from Home',
    location: 'Remote',
    stipend_min: 50000,
    stipend_max: 75000,
    reward_label: '₹50K - 75K / month',
    is_paid: 1,
    is_featured: 0,
    difficulty: 'Hard',
    team_size_min: 1,
    team_size_max: 1,
    eligibility: 'Strong Python, PyTorch, and Retrieval Evaluation experience',
    daysLeft: 12,
    tags_text: 'AI LLM RAG Embeddings Python PyTorch Evaluation',
    rounds_json: JSON.stringify([
      { round: 1, name: 'ML Take-Home Notebook', status: 'Live', window: 'Day 1 - Day 12' },
      { round: 2, name: 'Research Deep-Dive Interview', status: 'Upcoming', window: 'Day 16' }
    ]),
    description: 'Design automated evaluation harnesses, hybrid BM25 + semantic retrieval pipelines, and latency-optimized rerankers.'
  },
  {
    slug: 'sde1-platform-engineering-cloudscale',
    title: 'Software Development Engineer I — Platform & Data',
    org_name: 'CloudScale AI',
    org_logo: 'CS',
    category: 'job',
    sub_type: 'Full-Time',
    domain: 'Cloud & DevOps',
    mode: 'Hybrid',
    location: 'Hyderabad',
    stipend_min: 1800000,
    stipend_max: 2400000,
    reward_label: '₹18 - 24 LPA',
    is_paid: 1,
    is_featured: 0,
    difficulty: 'Hard',
    team_size_min: 1,
    team_size_max: 1,
    eligibility: '0 - 2 Years Experience / 2025-2026 Graduates',
    daysLeft: 21,
    tags_text: 'Kubernetes Distributed Systems Go Node.js Observability SRE',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Coding & Systems Assessment', status: 'Live', window: 'Rolling' },
      { round: 2, name: 'Low-Level & High-Level Design', status: 'Upcoming', window: 'Week 2' },
      { round: 3, name: 'Hiring Manager Bar Raiser', status: 'Upcoming', window: 'Week 3' }
    ]),
    description: 'Own multi-region telemetry ingestion clusters, autoscaling controllers, and P99 latency SLO tooling.'
  },
  {
    slug: 'product-analyst-finverse',
    title: 'Product & Growth Data Analyst',
    org_name: 'FinVerse Labs',
    org_logo: 'FV',
    category: 'job',
    sub_type: 'Full-Time',
    domain: 'Product Management',
    mode: 'In Office',
    location: 'Bengaluru',
    stipend_min: 1200000,
    stipend_max: 1600000,
    reward_label: '₹12 - 16 LPA',
    is_paid: 1,
    is_featured: 0,
    difficulty: 'Intermediate',
    team_size_min: 1,
    team_size_max: 1,
    eligibility: 'Graduates with SQL, Experimentation & Product Analytics skills',
    daysLeft: 15,
    tags_text: 'SQL Funnel Retention A/B Testing Cohort Analytics Product',
    rounds_json: JSON.stringify([
      { round: 1, name: 'SQL & Case Screening', status: 'Live', window: 'Rolling' },
      { round: 2, name: 'Product Analytics Panel', status: 'Upcoming', window: 'Week 2' }
    ]),
    description: 'Partner with PMs to instrument clickstream funnels, design Bayesian A/B tests, and uncover activation bottlenecks.'
  },
  {
    slug: 'national-bigdata-architecture-quiz',
    title: 'National Big-Data & Distributed Systems Treasure Quiz',
    org_name: 'HyperGrid Data',
    org_logo: 'HG',
    category: 'quiz',
    sub_type: 'Speed Quiz',
    domain: 'Data Engineering & Big Data',
    mode: 'Online',
    location: 'Online',
    stipend_min: 0,
    stipend_max: 75000,
    reward_label: '₹75,000 + Certs',
    is_paid: 1,
    is_featured: 0,
    difficulty: 'Beginner',
    team_size_min: 1,
    team_size_max: 1,
    eligibility: 'Open to All Learners',
    daysLeft: 6,
    tags_text: 'Quiz CAP Theorem Sharding Indexing FTS5 Caching SQL',
    rounds_json: JSON.stringify([
      { round: 1, name: '20-Minute Rapid Quiz', status: 'Live', window: 'Day 1 - Day 6' }
    ]),
    description: 'Test your grasp of B-Trees, LSM-Trees, FTS5 inverted indexes, cursor pagination, and consistent hashing.'
  },
  {
    slug: 'merit-tech-innovators-scholarship-2027',
    title: 'Merit Tech Innovators Grant & Scholarship 2027',
    org_name: 'ByteCraft Global',
    org_logo: 'BC',
    category: 'scholarship',
    sub_type: 'Academic Grant',
    domain: 'AI & Machine Learning',
    mode: 'Online',
    location: 'New Delhi',
    stipend_min: 0,
    stipend_max: 150000,
    reward_label: '₹1,50,000 Grant',
    is_paid: 1,
    is_featured: 0,
    difficulty: 'Beginner',
    team_size_min: 1,
    team_size_max: 1,
    eligibility: 'Undergraduate STEM students maintaining CGPA >= 7.5',
    daysLeft: 25,
    tags_text: 'Scholarship Grant Open Source STEM Students Fellowship',
    rounds_json: JSON.stringify([
      { round: 1, name: 'Statement of Purpose & Project Portfolio', status: 'Live', window: 'Day 1 - Day 25' },
      { round: 2, name: '15-Min Scholarship Committee Chat', status: 'Upcoming', window: 'Day 30' }
    ]),
    description: 'Supporting ambitious builders creating open-source educational tooling and impactful engineering projects.'
  }
];

const CODING_PROBLEMS = [
  {
    slug: 'day-01-two-sum-indices',
    title: 'Day 01 · Two Sum Target Indices',
    difficulty: 'Easy',
    topic: 'Arrays & Hashing',
    sprint_day: 1,
    tags_json: JSON.stringify(['Arrays', 'HashMap', 'O(n)']),
    description: 'Given an integer array `nums` and an integer `target`, return indices `[i, j]` (`i < j`) of the two numbers such that they add up to `target`. Assume exactly one valid solution exists.',
    examples_json: JSON.stringify([
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' }
    ]),
    function_name: 'twoSum',
    starter_code: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    test_cases_json: JSON.stringify([
      { input: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { input: [[3, 2, 4], 6], expected: [1, 2] },
      { input: [[3, 3], 6], expected: [0, 1], hidden: true },
      { input: [[-5, 1, 8, 12, 4], 7], expected: [0, 3], hidden: true }
    ])
  },
  {
    slug: 'day-02-sliding-window-max-sum',
    title: 'Day 02 · Maximum Subarray Sum (Kadane)',
    difficulty: 'Medium',
    topic: 'Dynamic Programming',
    sprint_day: 2,
    tags_json: JSON.stringify(['Arrays', 'Kadane', 'DP']),
    description: 'Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum.',
    examples_json: JSON.stringify([
      { input: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]', output: '6' },
      { input: 'nums = [5, 4, -1, 7, 8]', output: '23' }
    ]),
    function_name: 'maxSubArray',
    starter_code: `function maxSubArray(nums) {\n  // Write your O(n) Kadane solution\n  let cur = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    best = Math.max(best, cur);\n  }\n  return best;\n}`,
    test_cases_json: JSON.stringify([
      { input: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { input: [[5, 4, -1, 7, 8]], expected: 23 },
      { input: [[-4, -2, -9]], expected: -2, hidden: true },
      { input: [[1]], expected: 1, hidden: true }
    ])
  },
  {
    slug: 'day-03-valid-parentheses-stack',
    title: 'Day 03 · Balanced Brackets Validator',
    difficulty: 'Easy',
    topic: 'Stacks',
    sprint_day: 3,
    tags_json: JSON.stringify(['Stack', 'Strings']),
    description: 'Given a string `s` containing just `(`, `)`, `{`, `}`, `[` and `]`, return `true` if the input string is valid and properly nested, otherwise `false`.',
    examples_json: JSON.stringify([
      { input: 's = "({[]})"', output: 'true' },
      { input: 's = "([)]"', output: 'false' }
    ]),
    function_name: 'isValidBrackets',
    starter_code: `function isValidBrackets(s) {\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  const stack = [];\n  for (const ch of s) {\n    if (ch === '(' || ch === '{' || ch === '[') {\n      stack.push(ch);\n    } else if (stack.pop() !== pairs[ch]) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}`,
    test_cases_json: JSON.stringify([
      { input: ['({[]})'], expected: true },
      { input: ['([)]'], expected: false },
      { input: ['()[]{}'], expected: true, hidden: true },
      { input: ['((('], expected: false, hidden: true }
    ])
  },
  {
    slug: 'day-04-merge-overlapping-intervals',
    title: 'Day 04 · Merge Overlapping Time Windows',
    difficulty: 'Medium',
    topic: 'Intervals & Sorting',
    sprint_day: 4,
    tags_json: JSON.stringify(['Intervals', 'Sorting', 'Big-Data Windows']),
    description: 'Given an array of intervals `intervals[i] = [start, end]`, merge all overlapping intervals and return an array of the non-overlapping intervals sorted by start time.',
    examples_json: JSON.stringify([
      { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' }
    ]),
    function_name: 'mergeIntervals',
    starter_code: `function mergeIntervals(intervals) {\n  if (!intervals.length) return [];\n  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);\n  const res = [sorted[0]];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = res[res.length - 1];\n    if (sorted[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], sorted[i][1]);\n    } else {\n      res.push(sorted[i]);\n    }\n  }\n  return res;\n}`,
    test_cases_json: JSON.stringify([
      { input: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
      { input: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
      { input: [[[6, 8], [1, 9], [2, 4], [4, 7]]], expected: [[1, 9]], hidden: true }
    ])
  },
  {
    slug: 'day-05-top-k-frequent-events',
    title: 'Day 05 · Top-K Frequent Stream Events',
    difficulty: 'Medium',
    topic: 'Heaps & Buckets',
    sprint_day: 5,
    tags_json: JSON.stringify(['HashMap', 'Bucket Sort', 'Telemetry']),
    description: 'Given an array of event IDs `nums` and integer `k`, return the `k` most frequent elements (order does not matter). Ideal for heavy-hitter detection in clickstreams.',
    examples_json: JSON.stringify([
      { input: 'nums = [1,1,1,2,2,3], k = 2', output: '[1, 2]' }
    ]),
    function_name: 'topKFrequent',
    starter_code: `function topKFrequent(nums, k) {\n  const freq = new Map();\n  for (const n of nums) freq.set(n, (freq.get(n) || 0) + 1);\n  return [...freq.entries()]\n    .sort((a, b) => b[1] - a[1])\n    .slice(0, k)\n    .map(([val]) => val);\n}`,
    test_cases_json: JSON.stringify([
      { input: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2], unordered: true },
      { input: [[4, 4, 4, 6, 6, 7, 7, 7, 7], 2], expected: [7, 4], unordered: true },
      { input: [[9], 1], expected: [9], unordered: true, hidden: true }
    ])
  },
  {
    slug: 'code-conquest-lru-eviction-sim',
    title: 'Code Conquest · Cache Hit Counter Simulator',
    difficulty: 'Hard',
    topic: 'Caching & System Design',
    sprint_day: null,
    tags_json: JSON.stringify(['LRU Cache', 'System Design', 'Simulation']),
    description: 'Given cache `capacity` and a sequence of integer keys `requests`, simulate an LRU Cache and return `[hits, misses]` across all requests.',
    examples_json: JSON.stringify([
      { input: 'capacity = 2, requests = [1, 2, 1, 3, 2]', output: '[1, 4]' }
    ]),
    function_name: 'simulateLRU',
    starter_code: `function simulateLRU(capacity, requests) {\n  const map = new Map();\n  let hits = 0, misses = 0;\n  for (const key of requests) {\n    if (map.has(key)) {\n      hits++;\n      map.delete(key);\n      map.set(key, true);\n    } else {\n      misses++;\n      if (capacity > 0) {\n        if (map.size >= capacity) {\n          const oldest = map.keys().next().value;\n          map.delete(oldest);\n        }\n        map.set(key, true);\n      }\n    }\n  }\n  return [hits, misses];\n}`,
    test_cases_json: JSON.stringify([
      { input: [2, [1, 2, 1, 3, 2]], expected: [1, 4] },
      { input: [3, [1, 2, 3, 1, 2, 3]], expected: [3, 3] },
      { input: [1, [5, 5, 6, 5]], expected: [1, 3], hidden: true }
    ])
  }
];

const MOCK_TESTS = [
  {
    slug: 'tech-ai-bigdata-engineer',
    title: 'AI & Big-Data Engineer Assessment',
    category: 'Tech',
    role_name: 'AI & Big-Data Engineer',
    description: 'Assess distributed SQL indexing, FTS5 BM25 retrieval, vector embeddings, and LLM inference optimization.',
    companies_json: JSON.stringify(['CloudScale AI', 'HyperGrid Data', 'QuantumLabs']),
    skills_json: JSON.stringify(['SQLite FTS5', 'Distributed Systems', 'RAG', 'Python']),
    duration_min: 15,
    questions_json: JSON.stringify([
      {
        id: 1,
        topic: 'Indexing & Search',
        prompt: 'Why does cursor (keyset) pagination outperform large OFFSET pagination on 10M+ row tables?',
        options: [
          'It skips scanning and discarding offset rows using an indexed seek predicate',
          'It disables ACID transactions during reads',
          'It stores the entire table inside browser localStorage',
          'It forces a full sequential table scan on every request'
        ],
        answerIndex: 0,
        explanation: 'Keyset pagination uses WHERE (score, id) < (?, ?) with an index seek, keeping lookup O(log N) regardless of page depth.'
      },
      {
        id: 2,
        topic: 'Full-Text Search',
        prompt: 'What ranking function does SQLite FTS5 use by default to score document relevance?',
        options: ['Cosine Euclidean', 'Okapi BM25', 'PageRank', 'Levenshtein Distance'],
        answerIndex: 1,
        explanation: 'FTS5 implements BM25 which weighs term frequency saturation and inverse document frequency.'
      },
      {
        id: 3,
        topic: 'SQLite Concurrency',
        prompt: 'Which SQLite journal mode enables concurrent readers alongside a single writer without blocking reads?',
        options: ['DELETE', 'TRUNCATE', 'WAL (Write-Ahead Logging)', 'MEMORY'],
        answerIndex: 2,
        explanation: 'WAL writes changes to a separate -wal file so readers continue reading consistent snapshots concurrently.'
      },
      {
        id: 4,
        topic: 'Caching',
        prompt: 'What happens if you cache search results in an LRU cache without invalidating on writes?',
        options: [
          'Memory leaks immediately',
          'Stale results may be served until TTL expiration',
          'SQLite triggers stop firing',
          'Indexes become corrupted'
        ],
        answerIndex: 1,
        explanation: 'Cache invalidation (prefix delete or event-driven busting) ensures new writes reflect promptly before TTL expires.'
      },
      {
        id: 5,
        topic: 'AI Retrieval',
        prompt: 'In Hybrid RAG pipelines, combining BM25 lexical search with dense vector search helps primarily with:',
        options: [
          'Exact keyword/SKU matching alongside semantic conceptual matching',
          'Eliminating the need for databases',
          'Reducing prompt context length to zero',
          'Replacing HTTP with FTP'
        ],
        answerIndex: 0,
        explanation: 'BM25 excels at exact identifiers and rare tokens while dense vectors capture semantic meaning.'
      }
    ])
  },
  {
    slug: 'tech-fullstack-architect',
    title: 'Full-Stack Systems & API Architect Test',
    category: 'Tech',
    role_name: 'Full-Stack Developer',
    description: 'Test REST API design, token-bucket rate limiting, SQL query optimization, and state synchronization.',
    companies_json: JSON.stringify(['ApexTech', 'FinVerse Labs', 'NovaRetail']),
    skills_json: JSON.stringify(['Node.js', 'SQL', 'Caching', 'Security']),
    duration_min: 15,
    questions_json: JSON.stringify([
      {
        id: 1,
        topic: 'Security',
        prompt: 'Why should password verification use timingSafeEqual alongside scrypt/Argon2 hashes?',
        options: [
          'To compress database storage',
          'To prevent timing side-channel leaks when comparing digests',
          'To bypass HTTPS requirements',
          'To cache passwords in plaintext'
        ],
        answerIndex: 1,
        explanation: 'Constant-time comparison prevents attackers from inferring matching prefix bytes via response time differences.'
      },
      {
        id: 2,
        topic: 'Rate Limiting',
        prompt: 'Which rate-limiting algorithm naturally supports controlled short bursts while enforcing a steady average refill rate?',
        options: ['Fixed Window Counter', 'Token Bucket', 'Bubble Sort', 'Round Robin DNS'],
        answerIndex: 1,
        explanation: 'Token bucket accumulates tokens up to burst capacity and refills linearly over time.'
      },
      {
        id: 3,
        topic: 'Real-Time Streams',
        prompt: 'Compared to WebSockets, when is Server-Sent Events (SSE) often preferred?',
        options: [
          'For unidirectional server-to-client live telemetry feeds over standard HTTP',
          'For binary peer-to-peer video calls',
          'When HTTP/1.1 is unavailable',
          'For uploading 10GB files'
        ],
        answerIndex: 0,
        explanation: 'SSE uses standard HTTP with built-in automatic reconnection and works great for live feeds and job updates.'
      },
      {
        id: 4,
        topic: 'Database Design',
        prompt: 'Why maintain a materialized rollup table (like daily_aggregates) in analytics backends?',
        options: [
          'To avoid scanning millions of raw rows repeatedly for dashboard summaries',
          'Because SQL GROUP BY does not work on integers',
          'To replace primary keys',
          'To double disk usage deliberately'
        ],
        answerIndex: 0,
        explanation: 'Pre-aggregated summary tables reduce dashboard latency from hundreds of milliseconds to sub-millisecond lookups.'
      }
    ])
  },
  {
    slug: 'mgmt-product-analyst-sprint',
    title: 'Product Analytics & Funnel Mastery',
    category: 'Management',
    role_name: 'Product Analyst',
    description: 'Solve product metrics, cohort retention, North Star diagnostics, and A/B test pitfalls.',
    companies_json: JSON.stringify(['NovaRetail', 'FinVerse Labs', 'ApexTech']),
    skills_json: JSON.stringify(['Product Strategy', 'A/B Testing', 'SQL', 'KPIs']),
    duration_min: 12,
    questions_json: JSON.stringify([
      {
        id: 1,
        topic: 'Experimentation',
        prompt: 'What is "peeking" in A/B testing and why is it dangerous?',
        options: [
          'Stopping a test as soon as p < 0.05 before reaching sample size, inflating false positives',
          'Running the control group on mobile only',
          'Logging clickstream events in SQLite',
          'Testing dark mode vs light mode'
        ],
        answerIndex: 0,
        explanation: 'Repeated significance testing without sequential correction drastically inflates Type I error.'
      },
      {
        id: 2,
        topic: 'Funnels',
        prompt: 'If Opportunity Views rise 40% but Application Submissions stay flat, which metric is most diagnostic first?',
        options: [
          'View-to-Apply clickthrough & eligibility drop-off by step',
          'Total server RAM',
          'Footer newsletter signups',
          'Font loading speed alone'
        ],
        answerIndex: 0,
        explanation: 'Decomposing the funnel step between view, eligibility check, and submit pinpoints where friction occurs.'
      },
      {
        id: 3,
        topic: 'Marketplace Liquidity',
        prompt: 'In a two-sided talent marketplace like Unstop, what best measures healthy liquidity?',
        options: [
          'Time-to-first-qualified-applicant and applicant shortlist conversion rate',
          'Total CSS lines deployed',
          'Number of static images on homepage',
          'Password reset count'
        ],
        answerIndex: 0,
        explanation: 'Both sides succeed when organizers receive qualified matches quickly and candidates convert to shortlists.'
      }
    ])
  },
  {
    slug: 'mgmt-strategy-consultant',
    title: 'Strategy & Case Interview Readiness',
    category: 'Management',
    role_name: 'Strategy Consultant',
    description: 'Master market sizing, unit economics, GTM playbooks, and profitability trees.',
    companies_json: JSON.stringify(['BluePeak Consulting', 'NexaCorp', 'QuantumLabs']),
    skills_json: JSON.stringify(['Guesstimates', 'Unit Economics', 'Profitability']),
    duration_min: 12,
    questions_json: JSON.stringify([
      {
        id: 1,
        topic: 'Profitability',
        prompt: 'When revenue grows 20% YoY but EBITDA margin shrinks by 600 bps, what is the root-cause decomposition?',
        options: [
          'Break down COGS, CAC, and fixed vs variable OpEx per unit',
          'Increase logo font size',
          'Ignore variable costs',
          'Count total registered emails'
        ],
        answerIndex: 0,
        explanation: 'Margin compression despite top-line growth indicates rising unit variable costs, discounting, or unscaled CAC.'
      },
      {
        id: 2,
        topic: 'Unit Economics',
        prompt: 'A SaaS recruiting platform has LTV = ₹1,20,000 and CAC = ₹30,000. What is the LTV:CAC ratio?',
        options: ['2:1', '4:1', '0.25:1', '12:1'],
        answerIndex: 1,
        explanation: 'LTV / CAC = 120,000 / 30,000 = 4:1, generally considered a strong enterprise SaaS benchmark.'
      }
    ])
  },
  {
    slug: 'gen-business-ops-aptitude',
    title: 'Business Operations & Quantitative Aptitude',
    category: 'General',
    role_name: 'Business Operations Associate',
    description: 'Evaluate operational SLAs, throughput math, and structured stakeholder communication.',
    companies_json: JSON.stringify(['VeloDrive', 'NovaRetail', 'SphereRoot']),
    skills_json: JSON.stringify(['Operations', 'Excel Modeling', 'SLAs']),
    duration_min: 10,
    questions_json: JSON.stringify([
      {
        id: 1,
        topic: 'Little\'s Law',
        prompt: 'By Little\'s Law (L = λ × W), if a hiring queue receives 30 applications/hour and avg review time is 2 hours, avg WIP is:',
        options: ['15 applications', '60 applications', '32 applications', '120 applications'],
        answerIndex: 1,
        explanation: 'L = arrival rate (30/hr) × average wait/process time (2 hr) = 60 items in system.'
      },
      {
        id: 2,
        topic: 'Operations KPI',
        prompt: 'Which SLA best prevents candidate drop-off during multi-round hackathons?',
        options: [
          'Clear stage transition timestamps and automated status notifications within 48h',
          'Manual email once a quarter',
          'Hiding round deadlines',
          'Disabling team invites'
        ],
        answerIndex: 0,
        explanation: 'Timely stage transparency drastically increases round-2 submission completion rates.'
      }
    ])
  },
  {
    slug: 'gen-financial-analyst-core',
    title: 'Corporate Finance & Valuation Core Test',
    category: 'General',
    role_name: 'Financial Analyst',
    description: 'Test DCF fundamentals, working capital cycles, and financial statement ratios.',
    companies_json: JSON.stringify(['FinVerse Labs', 'IndiStox', 'BluePeak Consulting']),
    skills_json: JSON.stringify(['Valuation', 'Corporate Finance', 'Accounting']),
    duration_min: 10,
    questions_json: JSON.stringify([
      {
        id: 1,
        topic: 'Valuation',
        prompt: 'In a Discounted Cash Flow (DCF) model, raising the WACC (discount rate) causes Enterprise Value to:',
        options: ['Increase', 'Decrease', 'Remain unchanged', 'Become negative automatically'],
        answerIndex: 1,
        explanation: 'Higher discount rates reduce the present value of future cash flows and terminal value.'
      },
      {
        id: 2,
        topic: 'Working Capital',
        prompt: 'A negative Cash Conversion Cycle means a company:',
        options: [
          'Collects cash from customers before paying its suppliers',
          'Is always insolvent',
          'Has zero inventory turnover',
          'Pays taxes twice'
        ],
        answerIndex: 0,
        explanation: 'Platforms and efficient retailers often receive upfront cash before payables fall due.'
      }
    ])
  }
];

const MOCK_INTERVIEWS = [
  {
    slug: 'interview-ai-bigdata-engineer',
    title: 'AI & Big-Data Systems Interview',
    category: 'Tech',
    role_name: 'AI & Big-Data Engineer',
    description: 'Practice designing 100K+ row search engines, cache invalidation, and hybrid RAG pipelines.',
    companies_json: JSON.stringify(['CloudScale AI', 'HyperGrid Data', 'QuantumLabs']),
    skills_json: JSON.stringify(['FTS5 Search', 'Pagination', 'Caching', 'LLM Eval']),
    prompts_json: JSON.stringify([
      {
        id: 1,
        prompt: 'How would you scale an Unstop-like opportunity search engine from 25,000 rows to 50 million rows while keeping P95 latency under 30ms?',
        expectedKeywords: ['index', 'fts', 'partition', 'shard', 'cache', 'cursor', 'pagination', 'replica', 'bm25'],
        tip: 'Discuss inverted indexes (FTS5/Elasticsearch), keyset cursor pagination, read replicas, and Redis/LRU cache invalidation.'
      },
      {
        id: 2,
        prompt: 'Walk through how you avoid serving stale results from your cache layer when an organizer edits or closes a high-traffic hackathon.',
        expectedKeywords: ['ttl', 'invalidate', 'event', 'write-through', 'version', 'tag', 'cache', 'purge'],
        tip: 'Mention write-through updates, namespace/prefix invalidation, short TTL fallback, and pub/sub cache busting.'
      },
      {
        id: 3,
        prompt: 'Describe a production or project failure you debugged using metrics, logs, or query plans. Use STAR structure.',
        expectedKeywords: ['situation', 'task', 'action', 'result', 'latency', 'query', 'index', 'metric', 'reduced', '%'],
        tip: 'Include concrete numbers (e.g. reduced P95 latency from 420ms to 14ms using a composite index).'
      }
    ])
  },
  {
    slug: 'interview-fullstack-sde',
    title: 'Full-Stack Software Engineer Interview',
    category: 'Tech',
    role_name: 'Full-Stack Developer',
    description: 'Deep dive into backend API resilience, sandboxing code execution, and frontend rendering speed.',
    companies_json: JSON.stringify(['ApexTech', 'FinVerse Labs', 'NovaRetail']),
    skills_json: JSON.stringify(['REST APIs', 'Security', 'Node.js', 'SQL']),
    prompts_json: JSON.stringify([
      {
        id: 1,
        prompt: 'If you are building an online coding judge, how do you isolate untrusted user code and prevent infinite loops or memory exhaustion?',
        expectedKeywords: ['sandbox', 'timeout', 'vm', 'container', 'memory', 'cpu', 'isolate', 'limit', 'worker'],
        tip: 'Cover execution timeouts, process/container isolation (seccomp/cgroups or VM contexts), and strict input/output caps.'
      },
      {
        id: 2,
        prompt: 'How do you design idempotent application submission APIs so double-clicks or network retries never create duplicate candidate registrations?',
        expectedKeywords: ['unique', 'constraint', 'idempotency', 'key', 'transaction', 'status', '409', 'atomic'],
        tip: 'Discuss idempotency keys, DB unique constraints, and atomic transactions.'
      }
    ])
  },
  {
    slug: 'interview-product-analyst',
    title: 'Product & Growth Analyst Case Interview',
    category: 'Management',
    role_name: 'Product Analyst',
    description: 'Tackle marketplace drop-offs, search ranking evaluation, and experimentation strategy.',
    companies_json: JSON.stringify(['NovaRetail', 'FinVerse Labs', 'ApexTech']),
    skills_json: JSON.stringify(['Funnel Metrics', 'A/B Testing', 'Marketplace']),
    prompts_json: JSON.stringify([
      {
        id: 1,
        prompt: 'Hackathon registrations dropped 18% on mobile last week while desktop stayed flat. How do you systematically diagnose and verify the root cause?',
        expectedKeywords: ['segment', 'funnel', 'latency', 'release', 'browser', 'step', 'cohort', 'conversion', 'error'],
        tip: 'Segment by OS/app version, check funnel step drop-off, check API error rates/latency, and rule out seasonality.'
      },
      {
        id: 2,
        prompt: 'How would you measure whether a new personalized opportunity recommendation feed actually creates long-term value?',
        expectedKeywords: ['retention', 'apply', 'shortlist', 'ctr', 'guardrail', 'ab', 'control', 'treatment', 'quality'],
        tip: 'Balance CTR with downstream quality metrics like shortlist conversion and 30-day retention.'
      }
    ])
  },
  {
    slug: 'interview-strategy-consultant',
    title: 'Management Consulting & GTM Interview',
    category: 'Management',
    role_name: 'Strategy Consultant',
    description: 'Practice structured market entry, campus ambassador expansion, and B2B monetization.',
    companies_json: JSON.stringify(['BluePeak Consulting', 'NexaCorp']),
    skills_json: JSON.stringify(['MECE', 'Market Sizing', 'B2B GTM']),
    prompts_json: JSON.stringify([
      {
        id: 1,
        prompt: 'An enterprise talent platform wants to grow B2B SaaS revenue from campus hiring teams by 2x in 12 months. Structure your growth plan.',
        expectedKeywords: ['acquisition', 'retention', 'upsell', 'tier', 'cac', 'ltv', 'segment', 'enterprise', 'ats'],
        tip: 'Use a MECE tree: New Logo Acquisition × Expansion/Upsell × Churn Reduction.'
      }
    ])
  },
  {
    slug: 'interview-business-ops',
    title: 'Business Operations & Program Lead Interview',
    category: 'General',
    role_name: 'Business Operations Associate',
    description: 'Demonstrate SLA ownership, high-volume event orchestration, and escalation playbooks.',
    companies_json: JSON.stringify(['VeloDrive', 'SphereRoot']),
    skills_json: JSON.stringify(['SLAs', 'Escalation', 'Stakeholders']),
    prompts_json: JSON.stringify([
      {
        id: 1,
        prompt: 'Two hours before a national quiz for 40,000 participants, latency spikes 5x. Walk through your operational communication and mitigation plan.',
        expectedKeywords: ['triage', 'cache', 'communicate', 'status', 'rollback', 'scale', 'sla', 'postmortem'],
        tip: 'Pair technical mitigation (cache/scale/degrade non-critical endpoints) with proactive organizer & participant communication.'
      }
    ])
  },
  {
    slug: 'interview-financial-analyst',
    title: 'Financial Analyst & Treasury Interview',
    category: 'General',
    role_name: 'Financial Analyst',
    description: 'Explain SaaS revenue recognition, cash burn runway, and variance analysis cleanly.',
    companies_json: JSON.stringify(['FinVerse Labs', 'IndiStox']),
    skills_json: JSON.stringify(['DCF', 'SaaS Metrics', 'Variance Analysis']),
    prompts_json: JSON.stringify([
      {
        id: 1,
        prompt: 'Walk me through how a 12-month upfront enterprise subscription impacts the Income Statement, Balance Sheet, and Cash Flow Statement on Day 1.',
        expectedKeywords: ['deferred', 'revenue', 'cash', 'liability', 'asset', 'month', 'accrual', 'operating'],
        tip: 'Cash increases on Balance Sheet & Operating Cash Flow; Deferred Revenue (liability) rises on Day 1 and amortizes monthly into Revenue.'
      }
    ])
  }
];

const MENTORS_DATA = [
  {
    name: 'Rohan Verma',
    title: 'Staff ML & Search Architect',
    company: 'CloudScale AI',
    domain: 'AI & Big Data',
    rating: 4.9,
    sessions_count: 312,
    price_label: 'Free (Demo)',
    availability_json: JSON.stringify(['Today · 7:00 PM IST', 'Tomorrow · 11:00 AM IST', 'Sat · 4:00 PM IST']),
    bio: 'Built distributed search pipelines serving 20M+ student queries/day. Helps candidates crack SDE-2, Data Engineering, and ML System Design.',
    skills_json: JSON.stringify(['Big Data', 'Search Ranking', 'System Design', 'LLMs'])
  },
  {
    name: 'Ananya Deshmukh',
    title: 'Group Product Manager',
    company: 'FinVerse Labs',
    domain: 'Product Management',
    rating: 4.9,
    sessions_count: 248,
    price_label: '₹499 (Demo Free)',
    availability_json: JSON.stringify(['Tomorrow · 6:30 PM IST', 'Sun · 10:30 AM IST']),
    bio: 'Former PM at two unicorn fintechs. Coaches case competition finalists, PRD reviews, and APM/PM interview prep.',
    skills_json: JSON.stringify(['Product Sense', 'PRDs', 'Growth Loops', 'Case Competitions'])
  },
  {
    name: 'Vikramaditya Rao',
    title: 'Principal Backend Engineer',
    company: 'ApexTech Systems',
    domain: 'Backend & Distributed Systems',
    rating: 4.8,
    sessions_count: 190,
    price_label: 'Free (Demo)',
    availability_json: JSON.stringify(['Today · 9:00 PM IST', 'Fri · 8:00 PM IST']),
    bio: 'Specializes in high-throughput Node.js/Go services, database indexing, SQLite/Postgres internals, and concurrency.',
    skills_json: JSON.stringify(['Node.js', 'SQL Internals', 'Caching', 'Microservices'])
  },
  {
    name: 'Meera Krishnan',
    title: 'Engagement Manager',
    company: 'BluePeak Consulting',
    domain: 'Consulting & Strategy',
    rating: 4.9,
    sessions_count: 415,
    price_label: '₹799 (Demo Free)',
    availability_json: JSON.stringify(['Sat · 11:30 AM IST', 'Sun · 5:00 PM IST']),
    bio: 'IIM Ahmedabad alumna & national B-school case winner. Conducts 1:1 guesstimates, M&A cases, and CV reviews.',
    skills_json: JSON.stringify(['Case Interviews', 'Guesstimates', 'B-School Prep', 'CV Review'])
  },
  {
    name: 'Siddharth Malhotra',
    title: 'Lead Quant Researcher',
    company: 'IndiStox Analytics',
    domain: 'FinTech & Quant',
    rating: 4.7,
    sessions_count: 134,
    price_label: 'Free (Demo)',
    availability_json: JSON.stringify(['Tomorrow · 8:00 PM IST', 'Sat · 7:00 PM IST']),
    bio: 'Mentors quant finance applicants on probability puzzles, stochastic calculus intuition, and Python backtesting.',
    skills_json: JSON.stringify(['Quant', 'Probability', 'Time Series', 'Python'])
  },
  {
    name: 'Kavya Nair',
    title: 'Staff Product Designer',
    company: 'PixelForge Studio',
    domain: 'UI/UX Design',
    rating: 4.8,
    sessions_count: 165,
    price_label: 'Free (Demo)',
    availability_json: JSON.stringify(['Fri · 6:00 PM IST', 'Sun · 12:00 PM IST']),
    bio: 'Portfolio teardowns, design systems, and UX hackathon judging readiness.',
    skills_json: JSON.stringify(['Design Systems', 'Figma', 'Portfolio Review', 'UX Research'])
  }
];

const COURSES_DATA = [
  {
    slug: 'big-data-backend-architecture-mastery',
    title: 'Big-Data Web Architecture & Backend Engineering',
    track: 'Backend & Big Data',
    level: 'Intermediate',
    instructor: 'Rohan Verma (CloudScale AI)',
    duration_hours: 18,
    enrolled_count: 42810,
    is_pro: 0,
    syllabus_json: JSON.stringify([
      { id: 'm1', title: 'Storage Engines: B-Trees, WAL & Page Caches', duration: '45 min' },
      { id: 'm2', title: 'Inverted Indexes, FTS5 & BM25 Relevance Ranking', duration: '55 min' },
      { id: 'm3', title: 'Keyset Cursor Pagination vs OFFSET at 10M+ Scale', duration: '40 min' },
      { id: 'm4', title: 'LRU Cache Layering, TTLs & Write Invalidation', duration: '50 min' },
      { id: 'm5', title: 'Async Job Queues, SSE Streams & Rate Limiting', duration: '60 min' }
    ])
  },
  {
    slug: '100-days-dsa-interview-sprint',
    title: '100 Days Coding Sprint: DSA & Problem Solving',
    track: 'Competitive Coding',
    level: 'Beginner to Hard',
    instructor: 'Vikramaditya Rao (ApexTech)',
    duration_hours: 40,
    enrolled_count: 91300,
    is_pro: 0,
    syllabus_json: JSON.stringify([
      { id: 'm1', title: 'Arrays, Prefix Sums & Sliding Window Patterns', duration: '60 min' },
      { id: 'm2', title: 'Stacks, Monotonic Queues & Interval Merging', duration: '55 min' },
      { id: 'm3', title: 'Trees, Graphs, BFS/DFS & Shortest Paths', duration: '75 min' },
      { id: 'm4', title: 'Dynamic Programming State Compression', duration: '80 min' }
    ])
  },
  {
    slug: '5-day-product-case-prep',
    title: '5 Days Interview & Case Competition Prep',
    track: 'Product & Strategy',
    level: 'All Levels',
    instructor: 'Ananya Deshmukh (FinVerse)',
    duration_hours: 10,
    enrolled_count: 63400,
    is_pro: 1,
    syllabus_json: JSON.stringify([
      { id: 'm1', title: 'Day 1: Structuring Product Sense & Root-Cause Cases', duration: '45 min' },
      { id: 'm2', title: 'Day 2: SQL & North-Star Metric Trees', duration: '50 min' },
      { id: 'm3', title: 'Day 3: Executive Storyboarding for B-School Finales', duration: '45 min' },
      { id: 'm4', title: 'Day 4: Behavioral STAR Mastery & Mock Critique', duration: '40 min' }
    ])
  },
  {
    slug: 'applied-llm-rag-systems',
    title: 'Production RAG, Evals & AI Agents',
    track: 'AI & ML',
    level: 'Advanced',
    instructor: 'QuantumLabs Research Team',
    duration_hours: 22,
    enrolled_count: 35200,
    is_pro: 1,
    syllabus_json: JSON.stringify([
      { id: 'm1', title: 'Hybrid Lexical + Vector Retrieval Pipelines', duration: '55 min' },
      { id: 'm2', title: 'Automated LLM Judge & Regression Evals', duration: '50 min' },
      { id: 'm3', title: 'Streaming Tool-Use & Guardrails', duration: '60 min' }
    ])
  }
];

function generateSyntheticOpportunityBatch(count, startIndex, rng) {
  const categories = ['competition', 'hackathon', 'internship', 'job', 'quiz', 'scholarship', 'workshop'];
  const subTypes = {
    competition: ['Case Study', 'Innovation Challenge', 'Business Plan', 'Data Challenge'],
    hackathon: ['24h Hackathon', '48h Buildathon', 'AI Sprint', 'Campus Hack'],
    internship: ['Summer Intern', '6-Month Intern', 'Research Intern', 'Remote Intern'],
    job: ['Full-Time SDE', 'Associate Role', 'Analyst Full-Time', 'Graduate Trainee'],
    quiz: ['Tech Trivia', 'Treasure Hunt', 'Rapid MCQ', 'Domain Quiz'],
    scholarship: ['Merit Grant', 'STEM Fellowship', 'Women in Tech Grant'],
    workshop: ['Hands-on Bootcamp', 'System Design Lab', 'Masterclass']
  };
  const rolePrefixes = [
    'AI Systems', 'Big-Data Pipeline', 'Full-Stack Web', 'Cloud Platform', 'Product Strategy',
    'Quantitative Alpha', 'Backend API', 'Security Ops', 'Growth Analytics', 'Distributed SQL',
    'React & TypeScript', 'MLOps Infrastructure', 'FinTech Payments', 'UX Research'
  ];
  const difficulties = ['Beginner', 'Intermediate', 'Hard'];
  const rows = [];

  for (let i = 0; i < count; i++) {
    const seq = startIndex + i;
    const cat = categories[Math.floor(rng() * categories.length)];
    const subList = subTypes[cat];
    const subType = subList[Math.floor(rng() * subList.length)];
    const domain = DOMAINS[Math.floor(rng() * DOMAINS.length)];
    const mode = MODES[Math.floor(rng() * MODES.length)];
    const location = mode === 'Online' || mode === 'Work from Home'
      ? (rng() > 0.45 ? 'Online' : CITIES[Math.floor(rng() * CITIES.length)])
      : CITIES[Math.floor(rng() * (CITIES.length - 1))];
    const [orgName, orgLogo] = ORGS[Math.floor(rng() * ORGS.length)];
    const prefix = rolePrefixes[Math.floor(rng() * rolePrefixes.length)];

    let title;
    let stipendMin = 0;
    let stipendMax = 0;
    let rewardLabel = 'Certificate + Goodies';
    let isPaid = 0;

    if (cat === 'internship') {
      title = `${prefix} Intern — Cohort #${seq}`;
      stipendMin = 10000 + Math.floor(rng() * 30) * 1000;
      stipendMax = stipendMin + 10000 + Math.floor(rng() * 20) * 1000;
      rewardLabel = `₹${Math.round(stipendMin / 1000)}K - ${Math.round(stipendMax / 1000)}K/mo`;
      isPaid = 1;
    } else if (cat === 'job') {
      title = `${prefix} Engineer / Associate #${seq}`;
      stipendMin = (4 + Math.floor(rng() * 14)) * 100000;
      stipendMax = stipendMin + (2 + Math.floor(rng() * 8)) * 100000;
      rewardLabel = `₹${(stipendMin / 100000).toFixed(0)} - ${(stipendMax / 100000).toFixed(0)} LPA`;
      isPaid = 1;
    } else if (cat === 'hackathon' || cat === 'competition') {
      title = `${prefix} ${subType} #${seq}`;
      if (rng() > 0.2) {
        stipendMax = (25 + Math.floor(rng() * 475)) * 1000;
        rewardLabel = `₹${stipendMax.toLocaleString('en-IN')} Prize`;
        isPaid = 1;
      }
    } else if (cat === 'scholarship') {
      title = `${domain.split(' ')[0]} Merit Scholarship #${seq}`;
      stipendMax = (30 + Math.floor(rng() * 120)) * 1000;
      rewardLabel = `₹${stipendMax.toLocaleString('en-IN')} Grant`;
      isPaid = 1;
    } else {
      title = `${prefix} ${subType} #${seq}`;
      if (rng() > 0.45) {
        stipendMax = (10 + Math.floor(rng() * 40)) * 1000;
        rewardLabel = `₹${stipendMax.toLocaleString('en-IN')} Pool`;
        isPaid = 1;
      }
    }

    const daysAhead = 2 + Math.floor(rng() * 45);
    const deadlineDate = new Date(Date.now() + daysAhead * 86400000).toISOString().slice(0, 19).replace('T', ' ');
    const createdDaysAgo = Math.floor(rng() * 28);
    const createdDate = new Date(Date.now() - createdDaysAgo * 86400000).toISOString().slice(0, 19).replace('T', ' ');
    const applicantsCount = Math.floor(rng() * 1800) + 12;
    const viewsCount = applicantsCount * (4 + Math.floor(rng() * 9));
    const popularityScore = Number(((applicantsCount * 2.4) + (viewsCount * 0.15)).toFixed(2));
    const diff = difficulties[Math.floor(rng() * difficulties.length)];
    const teamMax = (cat === 'hackathon' || cat === 'competition') ? (2 + Math.floor(rng() * 3)) : 1;
    const skillA = SKILLS_POOL[Math.floor(rng() * SKILLS_POOL.length)];
    const skillB = SKILLS_POOL[Math.floor(rng() * SKILLS_POOL.length)];

    rows.push({
      slug: `syn-${cat}-${seq}-${Math.floor(rng() * 99999)}`,
      title,
      org_name: orgName,
      org_logo: orgLogo,
      category: cat,
      sub_type: subType,
      domain,
      mode,
      location,
      stipend_min: stipendMin,
      stipend_max: stipendMax,
      reward_label: rewardLabel,
      is_paid: isPaid,
      is_featured: 0,
      difficulty: diff,
      team_size_min: 1,
      team_size_max: teamMax,
      eligibility: cat === 'job' ? 'Graduates & Final-Year Candidates' : 'College Students & Early Professionals',
      deadline_at: deadlineDate,
      tags_text: `${cat} ${domain} ${subType} ${skillA} ${skillB} ${location} ${mode}`,
      rounds_json: JSON.stringify([
        { round: 1, name: 'Screening & Shortlist', status: 'Live', window: `Closes in ${daysAhead}d` },
        { round: 2, name: cat === 'job' || cat === 'internship' ? 'Technical Interview' : 'Final Jury Evaluation', status: 'Upcoming', window: 'Next Stage' }
      ]),
      description: `Synthetically indexed ${cat} in ${domain} hosted by ${orgName} (${mode}, ${location}). Ideal for practicing ${skillA} and ${skillB} at scale.`,
      applicants_count: applicantsCount,
      views_count: viewsCount,
      popularity_score: popularityScore,
      created_at: createdDate
    });
  }
  return rows;
}

function ingestSyntheticBatch(db, count = 2500, onProgress = null) {
  const rng = createRng(Date.now() & 0x7fffffff);
  const maxIdRow = db.prepare(`SELECT COALESCE(MAX(id), 0) AS maxId FROM opportunities`).get();
  const startIndex = Number(maxIdRow.maxId) + 1;
  const rows = generateSyntheticOpportunityBatch(count, startIndex, rng);

  const insertOpp = db.prepare(`
    INSERT INTO opportunities (
      slug, title, org_name, org_logo, category, sub_type, domain, mode, location,
      stipend_min, stipend_max, reward_label, is_paid, is_featured, difficulty,
      team_size_min, team_size_max, eligibility, deadline_at, tags_text, rounds_json,
      description, applicants_count, views_count, popularity_score, status, organizer_id, created_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 2, ?
    )
  `);

  const t0 = performance.now();
  db.exec('BEGIN');
  try {
    const chunkProgress = Math.max(1, Math.floor(rows.length / 4));
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      insertOpp.run(
        r.slug, r.title, r.org_name, r.org_logo, r.category, r.sub_type, r.domain, r.mode, r.location,
        r.stipend_min, r.stipend_max, r.reward_label, r.is_paid, r.is_featured, r.difficulty,
        r.team_size_min, r.team_size_max, r.eligibility, r.deadline_at, r.tags_text, r.rounds_json,
        r.description, r.applicants_count, r.views_count, r.popularity_score, r.created_at
      );
      if (onProgress && i > 0 && i % chunkProgress === 0) {
        onProgress(Math.min(90, 20 + Math.round((i / rows.length) * 70)));
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const elapsedMs = Number((performance.now() - t0).toFixed(2));
  const totalOpps = db.prepare(`SELECT COUNT(*) AS cnt FROM opportunities`).get().cnt;
  return {
    inserted: rows.length,
    totalOpportunities: totalOpps,
    ingestMs: elapsedMs,
    throughputRowsPerSec: Math.round((rows.length / Math.max(elapsedMs, 1)) * 1000)
  };
}

function seedDatabase(db, options = {}) {
  const { force = false, scale = 'full' } = options;
  const existing = db.prepare(`SELECT COUNT(*) AS cnt FROM opportunities`).get().cnt;
  if (existing > 0 && !force) {
    return { alreadySeeded: true, opportunities: existing };
  }

  const counts = scale === 'compact'
    ? { opportunities: 120, profiles: 200, applications: 300, events: 300 }
    : { opportunities: 25000, profiles: 25000, applications: 50000, events: 25000 };

  const rng = createRng(20261219);
  const tStart = performance.now();

  db.exec('BEGIN');
  try {
    if (force) {
      db.exec(`
        DELETE FROM analytics_events;
        DELETE FROM daily_aggregates;
        DELETE FROM notifications;
        DELETE FROM bookmarks;
        DELETE FROM applications;
        DELETE FROM team_members;
        DELETE FROM teams;
        DELETE FROM opportunities;
        DELETE FROM talent_profiles;
        DELETE FROM coding_submissions;
        DELETE FROM coding_problems;
        DELETE FROM mock_test_attempts;
        DELETE FROM mock_tests;
        DELETE FROM interview_sessions;
        DELETE FROM mock_interviews;
        DELETE FROM mentorship_bookings;
        DELETE FROM mentors;
        DELETE FROM course_enrollments;
        DELETE FROM courses;
        DELETE FROM users;
      `);
    }

    // 1. Seed Demo Accounts (Candidate, Organizer, Mentor)
    const demoPassHash = hashPassword('Demo@123');
    const insertUser = db.prepare(`
      INSERT INTO users (email, name, password_hash, role, avatar_initials, college, degree, grad_year, city, skills_json, bio, streak_days, xp_points, is_pro)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const candidateId = Number(insertUser.run(
      'candidate@unstop-edu.local',
      'Aarav Sharma',
      demoPassHash,
      'candidate',
      'AS',
      'IIT Delhi',
      'B.Tech Computer Science',
      2027,
      'New Delhi',
      JSON.stringify(['JavaScript', 'Python', 'SQL', 'Distributed Systems', 'React']),
      'Final-year builder exploring high-throughput search, backend engineering, and competitive hackathons.',
      14,
      1450,
      1
    ).lastInsertRowid);

    const organizerId = Number(insertUser.run(
      'organizer@unstop-edu.local',
      'Neha Kulkarni',
      demoPassHash,
      'organizer',
      'NK',
      'IIM Bangalore',
      'MBA Talent Strategy',
      2021,
      'Bengaluru',
      JSON.stringify(['Technical Recruiting', 'ATS Workflows', 'Hackathon Ops']),
      'University Relations & Engineering Hiring Lead at CloudScale AI.',
      5,
      980,
      1
    ).lastInsertRowid);

    insertUser.run(
      'mentor@unstop-edu.local',
      'Rohan Verma',
      demoPassHash,
      'mentor',
      'RV',
      'IIT Bombay',
      'M.Tech CS',
      2019,
      'Bengaluru',
      JSON.stringify(['Big Data', 'FTS5', 'System Design', 'LLMs']),
      'Staff ML & Search Architect mentoring students on distributed systems.',
      21,
      3200,
      1
    );

    // 2. Seed Curated Flagship Opportunities
    const insertOpp = db.prepare(`
      INSERT INTO opportunities (
        slug, title, org_name, org_logo, category, sub_type, domain, mode, location,
        stipend_min, stipend_max, reward_label, is_paid, is_featured, difficulty,
        team_size_min, team_size_max, eligibility, deadline_at, tags_text, rounds_json,
        description, applicants_count, views_count, popularity_score, status, organizer_id, created_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, datetime('now')
      )
    `);

    const flagshipIds = [];
    for (let i = 0; i < CURATED_OPPORTUNITIES.length; i++) {
      const o = CURATED_OPPORTUNITIES[i];
      const deadlineAt = new Date(Date.now() + o.daysLeft * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      const applicants = 620 + i * 145;
      const views = applicants * 9;
      const pop = Number(((applicants * 2.4) + (views * 0.15) + (o.is_featured * 1500)).toFixed(2));
      const res = insertOpp.run(
        o.slug, o.title, o.org_name, o.org_logo, o.category, o.sub_type, o.domain, o.mode, o.location,
        o.stipend_min, o.stipend_max, o.reward_label, o.is_paid, o.is_featured, o.difficulty,
        o.team_size_min, o.team_size_max, o.eligibility, deadlineAt, o.tags_text, o.rounds_json,
        o.description, applicants, views, pop, organizerId
      );
      flagshipIds.push(Number(res.lastInsertRowid));
    }

    // 3. Seed Massive Big-Data Synthetic Opportunities (25,000 rows in full mode)
    const synBatch = generateSyntheticOpportunityBatch(counts.opportunities, 100, rng);
    const insertSynOpp = db.prepare(`
      INSERT INTO opportunities (
        slug, title, org_name, org_logo, category, sub_type, domain, mode, location,
        stipend_min, stipend_max, reward_label, is_paid, is_featured, difficulty,
        team_size_min, team_size_max, eligibility, deadline_at, tags_text, rounds_json,
        description, applicants_count, views_count, popularity_score, status, organizer_id, created_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?
      )
    `);
    for (const r of synBatch) {
      insertSynOpp.run(
        r.slug, r.title, r.org_name, r.org_logo, r.category, r.sub_type, r.domain, r.mode, r.location,
        r.stipend_min, r.stipend_max, r.reward_label, r.is_paid, r.is_featured, r.difficulty,
        r.team_size_min, r.team_size_max, r.eligibility, r.deadline_at, r.tags_text, r.rounds_json,
        r.description, r.applicants_count, r.views_count, r.popularity_score, organizerId, r.created_at
      );
    }

    // 4. Seed 25,000 Candidate Talent Profiles
    const insertProfile = db.prepare(`
      INSERT INTO talent_profiles (
        full_name, college, degree, grad_year, city, primary_domain, skills_text, xp_points, streak_days, rating_score, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const degrees = ['B.Tech CS', 'B.Tech IT', 'B.E. ECE', 'MBA', 'M.Tech AI', 'B.Sc Data Science', 'BBA'];
    for (let i = 0; i < counts.profiles; i++) {
      const fn = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
      const ln = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
      const college = COLLEGES[Math.floor(rng() * COLLEGES.length)];
      const degree = degrees[Math.floor(rng() * degrees.length)];
      const gradYear = 2025 + Math.floor(rng() * 4);
      const city = CITIES[Math.floor(rng() * (CITIES.length - 1))];
      const domain = DOMAINS[Math.floor(rng() * DOMAINS.length)];
      const s1 = SKILLS_POOL[Math.floor(rng() * SKILLS_POOL.length)];
      const s2 = SKILLS_POOL[Math.floor(rng() * SKILLS_POOL.length)];
      const s3 = SKILLS_POOL[Math.floor(rng() * SKILLS_POOL.length)];
      const xp = 100 + Math.floor(rng() * 4900);
      const streak = Math.floor(rng() * 60);
      const rating = Number((3.4 + rng() * 1.6).toFixed(2));
      const created = new Date(Date.now() - Math.floor(rng() * 180) * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      insertProfile.run(`${fn} ${ln}`, college, degree, gradYear, city, domain, `${s1}, ${s2}, ${s3}`, xp, streak, rating, created);
    }

    // 5. Seed 50,000 Applications for ATS Funnel & Analytics
    const insertApp = db.prepare(`
      INSERT INTO applications (
        opportunity_id, user_id, applicant_name, applicant_email, applicant_college,
        team_id, status, current_round, score, resume_note, applied_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)
    `);
    const appStatuses = ['applied', 'shortlisted', 'round_1_passed', 'interview', 'selected', 'rejected'];
    const totalOppCount = flagshipIds.length + synBatch.length;

    // Seed clean showcase applications for demo candidate & flagship ATS
    insertApp.run(flagshipIds[0], candidateId, 'Aarav Sharma', 'candidate@unstop-edu.local', 'IIT Delhi', 'shortlisted', 2, 92.5, 'Led campus AI strategy sprint & won regional finals.', new Date().toISOString().slice(0, 19).replace('T', ' '), new Date().toISOString().slice(0, 19).replace('T', ' '));
    insertApp.run(flagshipIds[5], candidateId, 'Aarav Sharma', 'candidate@unstop-edu.local', 'IIT Delhi', 'round_1_passed', 2, 88.0, 'Built SQLite FTS5 + Kafka ingestion pipeline demo.', new Date().toISOString().slice(0, 19).replace('T', ' '), new Date().toISOString().slice(0, 19).replace('T', ' '));

    for (let i = 0; i < counts.applications; i++) {
      // Bias 20% toward flagship opportunities so Organizer ATS feels densely populated immediately
      const oppId = rng() < 0.25
        ? flagshipIds[Math.floor(rng() * flagshipIds.length)]
        : 1 + Math.floor(rng() * totalOppCount);
      const fn = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
      const ln = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
      const college = COLLEGES[Math.floor(rng() * COLLEGES.length)];
      const statusRoll = rng();
      let status = 'applied';
      let round = 1;
      if (statusRoll > 0.88) { status = 'selected'; round = 3; }
      else if (statusRoll > 0.78) { status = 'interview'; round = 3; }
      else if (statusRoll > 0.65) { status = 'round_1_passed'; round = 2; }
      else if (statusRoll > 0.45) { status = 'shortlisted'; round = 2; }
      else if (statusRoll < 0.14) { status = 'rejected'; round = 1; }
      const score = Number((45 + rng() * 54).toFixed(1));
      const ts = new Date(Date.now() - Math.floor(rng() * 30) * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      insertApp.run(
        oppId,
        null,
        `${fn} ${ln}`,
        `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@student.edu`,
        college,
        status,
        round,
        score,
        'Verified portfolio project & assessment submission.',
        ts,
        ts
      );
    }

    // 6. Seed 25,000 Big-Data Clickstream / Analytics Events
    const insertEvent = db.prepare(`
      INSERT INTO analytics_events (event_type, entity_type, entity_id, domain, location, user_id, latency_ms, payload_json, created_at)
      VALUES (?, 'opportunity', ?, ?, ?, NULL, ?, '{}', ?)
    `);
    const evtTypes = ['search_query', 'opportunity_view', 'apply_submit', 'code_run', 'test_submit'];
    for (let i = 0; i < counts.events; i++) {
      const et = evtTypes[Math.floor(rng() * evtTypes.length)];
      const eid = 1 + Math.floor(rng() * totalOppCount);
      const dom = DOMAINS[Math.floor(rng() * DOMAINS.length)];
      const loc = CITIES[Math.floor(rng() * CITIES.length)];
      const lat = Number((1.2 + rng() * 24).toFixed(2));
      const ts = new Date(Date.now() - Math.floor(rng() * 14) * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      insertEvent.run(et, eid, dom, loc, lat, ts);
    }

    // 7. Seed Coding Problems, Mock Tests, Mock Interviews, Mentors, Courses
    const insertProblem = db.prepare(`
      INSERT INTO coding_problems (slug, title, difficulty, topic, sprint_day, tags_json, description, examples_json, starter_code, function_name, test_cases_json, acceptance_rate, submissions_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of CODING_PROBLEMS) {
      insertProblem.run(
        p.slug, p.title, p.difficulty, p.topic, p.sprint_day, p.tags_json,
        p.description, p.examples_json, p.starter_code, p.function_name, p.test_cases_json,
        Number((54 + rng() * 28).toFixed(1)), 1200 + Math.floor(rng() * 9000)
      );
    }

    const insertMockTest = db.prepare(`
      INSERT INTO mock_tests (slug, title, category, role_name, description, companies_json, skills_json, duration_min, questions_json, attempts_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const mt of MOCK_TESTS) {
      insertMockTest.run(
        mt.slug, mt.title, mt.category, mt.role_name, mt.description,
        mt.companies_json, mt.skills_json, mt.duration_min, mt.questions_json,
        850 + Math.floor(rng() * 5400)
      );
    }

    const insertMockInterview = db.prepare(`
      INSERT INTO mock_interviews (slug, title, category, role_name, description, companies_json, skills_json, prompts_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const mi of MOCK_INTERVIEWS) {
      insertMockInterview.run(
        mi.slug, mi.title, mi.category, mi.role_name, mi.description,
        mi.companies_json, mi.skills_json, mi.prompts_json
      );
    }

    const insertMentor = db.prepare(`
      INSERT INTO mentors (name, title, company, domain, rating, sessions_count, price_label, availability_json, bio, skills_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of MENTORS_DATA) {
      insertMentor.run(m.name, m.title, m.company, m.domain, m.rating, m.sessions_count, m.price_label, m.availability_json, m.bio, m.skills_json);
    }

    const insertCourse = db.prepare(`
      INSERT INTO courses (slug, title, track, level, instructor, duration_hours, enrolled_count, syllabus_json, is_pro)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of COURSES_DATA) {
      insertCourse.run(c.slug, c.title, c.track, c.level, c.instructor, c.duration_hours, c.enrolled_count, c.syllabus_json, c.is_pro);
    }

    // 8. Seed Default Bookmarks, Course Enrollment, Notifications, and Initial Rollup
    db.prepare(`INSERT OR IGNORE INTO bookmarks (user_id, opportunity_id) VALUES (?, ?)`).run(candidateId, flagshipIds[0]);
    db.prepare(`INSERT OR IGNORE INTO bookmarks (user_id, opportunity_id) VALUES (?, ?)`).run(candidateId, flagshipIds[1]);
    db.prepare(`INSERT OR IGNORE INTO course_enrollments (user_id, course_id, completed_modules_json, progress_pct) VALUES (?, 1, '["m1"]', 20)`).run(candidateId);
    db.prepare(`INSERT INTO notifications (user_id, title, body, link_route) VALUES (?, ?, ?, ?)`).run(
      candidateId,
      'Shortlisted for Global Brandstorm 2027!',
      'Your Round 1 strategy submission advanced to Round 2.',
      `#/opportunity/${flagshipIds[0]}`
    );
    db.prepare(`INSERT INTO notifications (user_id, title, body, link_route) VALUES (?, ?, ?, ?)`).run(
      candidateId,
      '14-Day Coding Sprint Streak Active',
      'Solve Day 02 or Day 04 in the Coding Practice sandbox to earn +50 XP.',
      '#/practice'
    );

    // Populate daily_aggregates materialized table
    db.exec(`
      INSERT INTO daily_aggregates (metric_date, category, domain, opportunities_count, applications_count, views_count, avg_stipend)
      SELECT
        date(created_at) AS metric_date,
        category,
        domain,
        COUNT(*) AS opportunities_count,
        SUM(applicants_count) AS applications_count,
        SUM(views_count) AS views_count,
        COALESCE(ROUND(AVG(CASE WHEN stipend_max > 0 THEN stipend_max ELSE NULL END), 0), 0) AS avg_stipend
      FROM opportunities
      GROUP BY date(created_at), category, domain;
    `);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const elapsedMs = Number((performance.now() - tStart).toFixed(2));
  return {
    alreadySeeded: false,
    elapsedMs,
    seeded: counts
  };
}

module.exports = {
  seedDatabase,
  ingestSyntheticBatch,
  DOMAINS,
  CITIES
};
