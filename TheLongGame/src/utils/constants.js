export const DEFAULT_ALLOCS = [
  { id:'nifty',    name:'Nifty 50 / Large Cap',      group:'Equity',            cat:'Equity · Large Cap',    color:'#1B3A6B', pct:25, rate:12,
    desc:'Tracks the top 50 companies by market cap. Low cost, low churn, low drama.',
    rateNote:'Nifty 50 TRI ~13% CAGR over 10 yrs (2015–25). Used 12% conservatively.' },
  { id:'midcap',   name:'Mid Cap',                    group:'Equity',            cat:'Equity · Mid Cap',      color:'#2E6EA6', pct:20, rate:14,
    desc:'Companies ranked 101–250 by market cap. Higher growth potential, higher volatility.',
    rateNote:'Nifty Midcap 150 TRI ~18% CAGR over 10 yrs. Used 14% after mean-reversion.' },
  { id:'sc1',      name:'Small Cap',                  group:'Equity',            cat:'Equity · Small Cap',    color:'#3A8FBF', pct:15, rate:15,
    desc:'Companies below rank 250. High potential, high risk. Needs a 7+ yr horizon.',
    rateNote:'Nifty Smallcap 250 TRI ~19% CAGR over 10 yrs. Used 15% conservatively.' },
  { id:'flexi',    name:'Flexi Cap',                  group:'Equity',            cat:'Equity · Flexi Cap',    color:'#5BA8D0', pct:10, rate:12,
    desc:'No allocation mandate — fund manager moves freely across market caps.',
    rateNote:'Category avg ~12–13% CAGR over 10 yrs. Benchmarked to Nifty 500.' },
  { id:'multicap', name:'Multi Cap',                  group:'Equity',            cat:'Equity · Multi Cap',    color:'#1E6B9A', pct:0,  rate:13,
    desc:'SEBI-mandated 25% minimum each in large, mid & small cap. Forced diversification.',
    rateNote:'Category launched post-2020. ~13% estimated from blended cap exposure.' },
  { id:'gold',     name:'Gold / Silver ETF',          group:'Precious Metals',   cat:'Precious Metals',       color:'#B8860B', pct:15, rate:8,
    desc:'Non-correlated to equity. Acts as a hedge during market crashes.',
    rateNote:'Gold in INR ~10% CAGR over 10 yrs (2015–25). Used 8% conservatively.' },
  { id:'gilt',     name:'Gilt / Govt Bond Fund',      group:'Debt',              cat:'Debt · Sovereign',      color:'#3D7A4E', pct:0,  rate:7,
    desc:'Lends only to the government. Zero credit risk, but high interest rate sensitivity.',
    rateNote:'10-yr G-sec yield ~6.8–7.2%. Long-duration funds have NAV volatility.' },
  { id:'credit',   name:'Credit Risk / Corp Bond',    group:'Debt',              cat:'Debt · Credit',         color:'#8B5E3C', pct:5,  rate:8,
    desc:'Lends to lower-rated borrowers for higher yield. Default risk is real.',
    rateNote:'Category avg ~8–9% CAGR over 10 yrs. Adjust down if risk-averse.' },
  { id:'liquid',   name:'Liquid / Overnight Fund',    group:'Debt',              cat:'Debt · Liquid',         color:'#6B8F71', pct:10, rate:6.5,
    desc:'Ultra-short loans, near-zero risk. Beats savings accounts. T+1 redemption.',
    rateNote:'Tracks repo rate (~6.5%). Ideal for emergency fund and short-term parking.' },
  { id:'hybrid',   name:'Balanced Advantage Fund',    group:'Hybrid',            cat:'Hybrid · BAF',          color:'#6B4C8F', pct:0,  rate:10,
    desc:'Dynamically shifts equity/debt ratio based on market valuations. All-weather.',
    rateNote:'Top BAFs ~10–11% CAGR over 10 yrs. Lower volatility than pure equity.' },
];

export const TAX_ITEMS = [
  { id:'eq',  name:'Equity LTCG',           rate:'12.5%', cls:'eq', note:'Gains above ₹1.25L/yr taxed at 12.5%. Below ₹1.25L: exempt. Held > 1 year.' },
  { id:'eq2', name:'Equity STCG',           rate:'20%',   cls:'eq', note:'Gains on equity/equity MF sold within 1 year. Flat 20%.' },
  { id:'db',  name:'Debt Fund Gains',       rate:'Slab',  cls:'db', note:'Gains from debt MFs taxed at your income slab rate. No indexation.' },
  { id:'gd',  name:'Gold ETF / Fund Gains', rate:'12.5%', cls:'gd', note:'LTCG on gold ETF/funds (held >1 yr): 12.5%. STCG: slab rate.' },
];


export const PLANNER_MODES = [
  { id:'mf',     icon:'TrendingUp', name:'Moneyball',                  sub:'SIP · Lumpsum · Tax'    },
  { id:'nps',    icon:'Hourglass',  name:'Succession',                 sub:'NPS · Retirement'       },
  { id:'goal',   icon:'Flag',       name:'The Bucket List',            sub:'Goals · Timeline'       },
  { id:'ef',     icon:'Umbrella',   name:'The Martian',                sub:'Emergency · Safety'     },
  { id:'ins',    icon:'Shield',     name:'The Umbrella Academy',       sub:'Insurance · Gaps'       },
  { id:'tax',    icon:'Calculator', name:'The Accountant',             sub:'New vs Old · Breakdown' },
];

export const TOOLS_MODES = [
  { id:'budget', icon:'PieChart',     name:'Confessions of a Shopaholic', sub:'50/30/20 · Sandbox'   },
  { id:'home',   icon:'Home',         name:'The Money Pit',               sub:'35/50 · Rent vs Buy'  },
  { id:'car',    icon:'Car',          name:'Fast & Furious',              sub:'20-4-10 · Afford'     },
  { id:'loan',   icon:'Scissors',     name:'Kill Bill',                   sub:'Prepay · Invest'      },
  { id:'cc',     icon:'CreditCard',   name:'Liar Liar',                   sub:'Credit Card · True Cost'},
  { id:'debt',   icon:'ArrowUpRight', name:'Prison Break',                sub:'Avalanche · Snowball' },
  { id:'fire',   icon:'Rocket',       name:'Office Space',                sub:'FIRE · 3.5% Rule'     },
];

export const GUIDE_LESSONS = [
  {
    label: 'Why bother?',
    color: '#6A93BC',
    icon: '₹',
    title: 'Why bother investing at all?',
    tagline: "Because inflation is already spending your savings — and it didn't ask.",
    content: `
      <h3>Your Money is Shrinking Right Now</h3>
      <p>Not dramatically. Not visibly. But at roughly 6% a year, the ₹1 lakh sitting in your savings account today will have the purchasing power of about ₹74,000 by 2028. You didn't spend it. You didn't lose it. Inflation just quietly helped itself. This is the part nobody tells you when they say "save more."</p>
      <h3>The Opportunity Cost Nobody Talks About</h3>
      <p>Every rupee sitting idle has an invisible price tag — the return it could have earned but didn't. If ₹10,000/month invested at 12% over 20 years becomes ₹99 lakh, then <strong>not investing that ₹10,000/month costs you ₹99 lakh</strong>. That's not a gain you missed. That's a loss you chose, just slowly.</p>
      <h3>Doing Nothing is Also a Decision</h3>
      <p>Most people think of "not investing" as a neutral, safe choice. It isn't. It's an active decision to let inflation win. The stock market goes up and down — but over 15+ year periods, Indian equity markets have never delivered negative returns. The real risk isn't volatility. It's time you'll never get back.</p>
      <p><strong>Bottom line:</strong> You don't need to be rich to invest. You need to invest to not get poorer.</p>
    `
  },
  {
    label: 'The Oh-Sh*t Fund',
    color: '#D4827C',
    icon: '⛨',
    title: 'Emergency Fund',
    tagline: 'The boring pile of money that makes every other investment possible.',
    content: `
      <h3>The One Rule of Investing Nobody Follows First</h3>
      <p>Before you touch a SIP, before you think about equity or gold or NPS — you need an emergency fund. 3 to 6 months of your essential expenses, sitting somewhere accessible. Not in stocks. Not in FDs you'll have to break. In a liquid fund or arbitrage fund where you can have the money in your account within 48 hours.</p>
      <h3>Why it Matters More Than Returns</h3>
      <p>Without an emergency fund, a job loss or a hospital bill doesn't just hurt your finances — it <strong>destroys your investments</strong>. You're forced to redeem at exactly the wrong time, pay exit loads, potentially trigger STCG, and undo years of compounding in one bad week. The emergency fund is insurance for your investment plan, not just your life.</p>
      <h3>Where to Keep it</h3>
      <p>A savings account pays 3.5% and taxes it at your slab rate. A liquid fund pays ~6.8% with T+1 redemption. An arbitrage fund pays ~7.5% and gets equity taxation after one year — meaning at 30% slab, it's dramatically more efficient. The Productive Paranoia tab in the Emergency Fund planner shows exactly how much extra you keep.</p>
      <p><strong>Bottom line:</strong> Fund the emergency fund first, completely, before a single SIP goes out. Everything else is optional. This isn't.</p>
    `
  },
  {
    label: 'Adulting, Part 1',
    color: '#B5B0EA',
    icon: '◈',
    title: 'Term and Health Insurance',
    tagline: 'Sort this out before you invest a single rupee. No, really.',
    content: `
      <h3>Insurance is Not an Investment. Stop Treating it Like One.</h3>
      <p>The Indian insurance industry has spent decades selling products that are both bad insurance and bad investments simultaneously — endowment plans, money-back policies, ULIPs. The pitch is irresistible: "you get coverage AND returns!" The reality: the coverage is inadequate and the returns are worse than an FD. If you own one of these, you've been sold a compromise. <strong>Separate your insurance from your investments. Always.</strong></p>
      <h3>Term Insurance — the Only Life Insurance Worth Buying</h3>
      <p>A term plan pays a fixed sum to your family if you die during the policy term. That's it. No maturity benefit, no returns, no survival corpus. Which is exactly why it's so cheap — a ₹1 crore cover for a 30-year-old costs roughly ₹8,000–12,000 per year. Buy it early, buy enough (10–15x annual income), and buy from a company with a high claim settlement ratio.</p>
      <h3>Health Insurance — the Emergency Fund's Best Friend</h3>
      <p>A ₹5 lakh emergency fund gets wiped out by one hospitalisation in a decent private hospital. A ₹10 lakh health insurance policy costs ₹8,000–15,000 per year and covers it. These two things are not alternatives — they work together. <strong>If you have dependants or a family history of illness, ₹10 lakh cover minimum. ₹25 lakh if you can swing it.</strong></p>
      <h3>What to Avoid</h3>
      <p>Return of Premium term plans. Hospital cash plans as a substitute for health insurance. Critical illness riders bolted onto investment plans. Insurance from your bank at loan disbursement. The rule: buy pure term, buy pure health, buy nothing else until these are sorted.</p>
      <p><strong>Bottom line:</strong> Term insurance protects your family's future. Health insurance protects your savings. Sort both before you think about SIPs.</p>
    `
  },
  {
    label: 'Where Did It All Go',
    color: '#C0997A',
    icon: '◎',
    title: 'Budgeting',
    tagline: "Not a punishment. Just knowing where your money went before it ghosts you.",
    content: `
      <h3>Why Budgeting Feels Awful and How to Make it Not</h3>
      <p>Most budgeting advice tells you to track every coffee and feel guilty about it. That approach lasts approximately eleven days before you give up and buy a larger coffee out of spite. The goal isn't to suffer — it's to ensure your money is going where you decided it should, not where inertia sent it. There's a difference.</p>
      <h3>The 50-30-20 Rule (and When to Ignore It)</h3>
      <p>The classic framework: 50% of take-home pay to needs (rent, EMIs, food, utilities), 30% to wants (eating out, subscriptions, weekend plans), 20% to savings and investments. It's a starting point, not scripture. If you're in a high cost-of-living city or paying off a loan, your 50% might be 65%. That's fine — adjust the wants bucket, not the savings bucket. <strong>The savings percentage is the last thing you cut.</strong></p>
      <h3>Pay Yourself First — Then Budget What's Left</h3>
      <p>On salary day, move your SIP amount and emergency fund contribution out immediately, before you see it. Budget only what remains. This inverts the usual approach of "invest whatever's left at month end" — which, for most people, is zero. Automation makes this effortless. Your future self contributes nothing to this process except patience.</p>
      <h3>The One Number Worth Tracking</h3>
      <p>Your savings rate — the percentage of your income you invest each month. A 20% savings rate at ₹1 lakh/month beats a 5% savings rate at ₹3 lakh/month over a lifetime.</p>
      <p><strong>Bottom line:</strong> Budget to protect your savings rate. Everything else — the lattes, the subscriptions, the impulse buys — is negotiable. The savings rate isn't.</p>
    `
  },
  {
    label: 'Good Debt, Bad Debt',
    color: '#E07B54',
    icon: '⊖',
    title: 'Loans, EMIs, and the Debt Hierarchy',
    tagline: "Not all debt is created equal. Some builds your future. The rest just rents it.",
    content: `
      <h3>Productive Debt vs Destructive Debt</h3>
      <p>A home loan at 8.5% builds equity in an appreciating asset and gives you a tax deduction. An education loan at 10% invests in your earning power. These are productive — the asset or outcome justifies the cost. A personal loan at 18% to fund a holiday, or a credit card balance at 42% for an iPhone — these are destructive. You are paying a premium to bring future spending into the present, and the premium is enormous.</p>
      <h3>The Debt Hierarchy — Which to Kill First</h3>
      <p>Always in this order: <strong>credit card balances</strong> (36–48% p.a. — nothing else comes close to this rate), then <strong>personal loans</strong> (15–24%), then <strong>car loans</strong> (8–11%), then <strong>home loans</strong> (8–9%, tax benefit, low priority to prepay). Every extra rupee goes to the top of the list until it's gone. This is not optional — it is the highest-return investment you can make.</p>
      <h3>The Credit Card Trap in Numbers</h3>
      <p>If you owe ₹1 lakh on a credit card at 42% p.a. and pay only the minimum each month, it will take over 8 years to clear and cost you roughly ₹2.5 lakh in interest. The card company isn't charging you for credit — they're charging you for convenience, and the fee is compounding monthly. <strong>Treat a credit card balance like a house fire. Not a bill.</strong></p>
      <h3>The Rule on Borrowing</h3>
      <p>Never borrow for depreciating assets (cars, gadgets, holidays). Never borrow to invest in equity — leverage in a volatile asset is a mechanism for losing everything. Borrow only when the asset or outcome durably outlasts the repayment period.</p>
      <p><strong>Bottom line:</strong> Good debt pays for something that grows. Bad debt pays for something that's already gone. Know which one you have before you sign.</p>
    `
  },
  {
    label: 'The Score Nobody Explains',
    color: '#5B8DB8',
    icon: '◑',
    title: 'Credit Score — What it Is and Why it Matters',
    tagline: "A three-digit number that shapes your home loan rate, your rent, and your options.",
    content: `
      <h3>What CIBIL Actually Is</h3>
      <p>TransUnion CIBIL is India's largest credit bureau. Every time you take a loan, use a credit card, or miss a payment, it gets reported here. CIBIL aggregates this into a score between 300 and 900. Lenders pull this score before approving any loan or credit card. A score above 750 gets you the best rates. Below 650 and you may not get approved at all — or pay significantly more.</p>
      <h3>The Five Factors (and Their Weight)</h3>
      <p><strong>Payment history (35%):</strong> One missed EMI can drop your score by 50–100 points. Automate every payment. <strong>Credit utilisation (30%):</strong> Keep your total outstanding balance under 30% of your total credit limit — not just on one card, across all of them. <strong>Age of credit (15%):</strong> Older accounts improve your score. Don't close a card you've had for 8 years just because you don't use it. <strong>Credit mix (10%):</strong> Having both a loan and a credit card looks better than only one type. <strong>Hard enquiries (10%):</strong> Every loan application triggers a hard pull. Multiple applications in a short window signal desperation and hurt your score.</p>
      <h3>Common Mistakes That Silently Destroy It</h3>
      <p>Closing your oldest credit card. Maxing out cards and paying them off in full — the high utilisation at statement date still gets reported. Applying for a loan, getting rejected, then applying again immediately. Having zero credit history at all — a blank slate is not a good score, it's just unscored.</p>
      <p><strong>Bottom line:</strong> Pay everything on time, keep utilisation under 30%, and don't apply for credit you don't need. Your future home loan EMI depends on the decisions you're making right now.</p>
    `
  },
  {
    label: "Time's Cheat Code",
    color: '#6BBFB3',
    icon: '∞',
    title: 'Compounding',
    tagline: 'The only magic trick that actually works — and requires absolutely no skill.',
    content: `
      <h3>The Idli Batter Theory of Wealth</h3>
      <p>Leave idli batter overnight and it doubles in volume — not because you added anything, but because it kept working while you slept. Money in a good investment does the same thing. The returns from year one get reinvested and earn their own returns. Then those returns earn returns. By year 20, you're not earning on your original investment — you're earning on a mountain that built itself.</p>
      <h3>The Number That Changes Everything</h3>
      <p>₹10,000 invested at 12% becomes ₹96,000 in 20 years. Not impressive enough? ₹10,000/month for 20 years becomes <strong>₹99 lakh</strong>. The difference between investing ₹10,000 once and investing it every month is compounding working on a growing base. Time is the multiplier. The earlier you start, the more years the mountain has to build itself.</p>
      <h3>What Kills Compounding</h3>
      <p>Stopping. Redeeming early. Switching funds constantly chasing last year's top performer. Every time you exit an investment, you reset the clock on compounding. A 15-year SIP interrupted at year 8 doesn't give you half the result — it gives you far less, because you lost the years when compounding accelerates most.</p>
      <p><strong>Bottom line:</strong> The best investment is a boring one you never touch for a very long time.</p>
    `
  },
  {
    label: 'Set It, Forget It, Get Rich',
    color: '#6BBFB3',
    icon: '⟳',
    title: 'SIPs — Systematic Investment Plans',
    tagline: 'The most boring thing that will make you rich.',
    content: `
      <h3>What a SIP Actually is</h3>
      <p>A SIP is just an auto-debit instruction that moves a fixed amount from your bank to a mutual fund on a fixed date every month. That's it. There's no algorithm, no intelligence, no timing required. You set it up once and the money moves before you even notice it's gone. The boringness is the point.</p>
      <h3>Why the Fixed Amount Beats Trying to Time the Market</h3>
      <p>When markets are high, your fixed ₹10,000 buys fewer units. When markets crash, the same ₹10,000 buys more units. Over time, your average cost per unit lands lower than the average market price — you automatically buy more when things are cheap. This isn't luck. It's arithmetic. <strong>Discipline beats timing, every time, for almost every investor.</strong></p>
      <h3>Step-up SIPs — the Quiet Accelerant</h3>
      <p>A Step-Up SIP increases your monthly investment by a fixed percentage every year — typically 10%. If your SIP starts at ₹10,000 and steps up 10% annually, by year 5 you're investing ₹14,641/month. The Step-Up tab in Moneyball shows how dramatically this compresses the time needed to reach any goal.</p>
      <p><strong>Bottom line:</strong> Automate it, forget about it, and let compounding do what compounding does. Your future self will be quietly smug about this.</p>
    `
  },
  {
    label: 'The Age Equation',
    color: '#5DAA8F',
    icon: '◐',
    title: 'Asset Allocation by Life Stage',
    tagline: "Your portfolio should age with you. Most people forget to tell theirs.",
    content: `
      <h3>Why Allocation Matters More Than Fund Selection</h3>
      <p>Studies consistently show that 90%+ of portfolio returns are explained by asset allocation — the split between equity, debt, and gold — not by which specific funds you picked. A 60-year-old and a 25-year-old should not own the same portfolio. The 25-year-old can ride out a 40% crash. The 60-year-old cannot afford to wait 7 years to recover.</p>
      <h3>The Life Stage Framework</h3>
      <p><strong>20s:</strong> 80–90% equity, 5–10% gold, minimal debt. Time is your single greatest asset — use it. A crash at 25 is a buying opportunity. <strong>30s:</strong> 70–80% equity, 10–15% gold, 10% debt. EMIs eating into SIPs is the real enemy here — minimise lifestyle debt. <strong>40s:</strong> 60–70% equity, 15% gold, 15–20% debt. Start reducing risk, not returns. Begin shifting goals-based buckets. <strong>50s+:</strong> 40–55% equity, 20% gold, 25%+ debt. Capital preservation matters as much as growth. Volatility has a different meaning when retirement is near.</p>
      <h3>The 100-Minus-Age Rule (and Its Limits)</h3>
      <p>The old rule: put (100 minus your age)% in equity. At 30, that's 70% equity. It's a useful starting point but doesn't account for your actual risk tolerance, income stability, or obligations. A 35-year-old with no dependants, a stable salary, and a 20-year horizon can run 85% equity comfortably. A 35-year-old with a home loan, two children, and variable income probably can't.</p>
      <h3>Rebalancing — Don't Let Drift Decide Your Allocation</h3>
      <p>A bull market will push your equity allocation well above target. After two good years, your intended 70/15/15 split might be 82/9/9. Rebalancing — trimming equity, adding to debt and gold — resets the split and forces you to sell high and buy relatively low. Do it once a year in March, alongside your LTCG harvest.</p>
      <p><strong>Bottom line:</strong> Your allocation is the most important investment decision you make. Review it every year. Let it evolve as your life does.</p>
    `
  },
  {
    label: 'The Chaos Spectrum',
    color: '#7AAED0',
    icon: '⬡',
    title: 'Equity Mutual Fund Categories',
    tagline: 'Equity funds, ranked by chaos level.',
    content: `
      <h3>Large Cap — the Boring Uncle</h3>
      <p>Large cap funds invest in the top 100 companies by market capitalisation. Think Reliance, HDFC Bank, Infosys. These companies aren't going anywhere. Returns are steadier, drawdowns smaller, and you sleep fine. If you want equity exposure without the heartburn, large cap or a Nifty 50 index fund is where you start.</p>
      <h3>Mid Cap — the Ambitious Cousin</h3>
      <p>Companies ranked 101–250 by market cap. They've survived startup chaos but haven't hit the big leagues yet. Higher growth potential, but also more volatility. A 30% crash is not unusual. If you can stomach watching your portfolio turn red without hitting the sell button, mid cap rewards patience generously.</p>
      <h3>Small Cap — the Caffeinated Gambler (with a Plan)</h3>
      <p>Companies ranked below 250. Some will become tomorrow's large caps. Many won't. Small cap funds can double in a bull run and halve in a bear market. <strong>This is not where you put money you might need in 5 years.</strong> 10-year horizon minimum. Keep it under 35% of your equity portfolio.</p>
      <h3>Multi Cap, Flexi Cap, and Balanced Advantage</h3>
      <p>Multi cap funds are SEBI-mandated to hold at least 25% each in large, mid, and small — forced diversification by regulation. Flexi cap has no such floor; the manager moves freely based on conviction. Balanced Advantage Funds (BAFs) dynamically shift between equity and debt based on market valuation models — they're not pure equity, but they're not debt either. Good for investors who want equity returns with reduced stomach-churning.</p>
      <p><strong>Bottom line:</strong> Own a bit of all three sizes. More large cap for stability, more mid/small cap for growth, based on how long you can stay invested.</p>
    `
  },
  {
    label: 'Pick Your Fighter',
    color: '#7B68AA',
    icon: '◈',
    title: 'Index Funds vs Active Funds',
    tagline: "Most fund managers lose to the market. The ones who win, you can't predict in advance.",
    content: `
      <h3>What an Index Fund Is</h3>
      <p>An index fund simply buys every stock in an index — Nifty 50, Nifty 500, Nifty Next 50 — in the same proportion as the index. No fund manager making calls, no research team, no stock picking. The expense ratio is typically 0.1–0.2% per year. Returns match the index, minus that tiny cost. That's the whole product.</p>
      <h3>The Data on Active Funds</h3>
      <p>The SPIVA India Scorecard — which tracks how active funds perform vs their benchmark — consistently shows that 70–80% of active large cap funds underperform the Nifty 50 over a 10-year period. After accounting for expense ratios (typically 0.8–1.5% for active vs 0.1% for index), the gap widens further. The uncomfortable truth: most active large cap managers are not adding value. You're paying for a service they're not delivering.</p>
      <h3>Where Active Funds Do Earn Their Cost</h3>
      <p>Mid cap and small cap markets are less efficient — fewer analysts, less institutional coverage, more pricing anomalies. A skilled manager here can genuinely outperform. The evidence for active outperformance in mid and small cap categories is meaningfully stronger than in large cap. This is where active management justifies its cost.</p>
      <h3>The Simple Portfolio</h3>
      <p>For most investors, a Nifty 50 index fund (large cap, passive, ultra-low cost) combined with one or two active mid and small cap funds covers the full equity spectrum efficiently. Adding more funds on top of this typically adds overlap and complexity without adding returns.</p>
      <p><strong>Bottom line:</strong> Go passive for large cap. Go active for mid and small cap. Keep it simple.</p>
    `
  },
  {
    label: 'The Sensible Sibling',
    color: '#9BBDD4',
    icon: '▲',
    title: 'Debt Instruments',
    tagline: 'The boring half of your portfolio that quietly does all the heavy lifting.',
    content: `
      <h3>What a Debt Fund Actually is</h3>
      <p>When you invest in a debt mutual fund, your money is being lent to borrowers — the government, large corporations, or banks — in exchange for interest. The fund holds a basket of these loans, collects the interest, and passes it to you as returns. No equity, no stock market drama. Just lending money and getting paid for it. The risk is whether the borrower pays back.</p>
      <h3>Liquid and Overnight Funds — Your Savings Account's Smarter Cousin</h3>
      <p>Liquid funds lend money for very short periods — typically up to 91 days — to highly creditworthy borrowers. Returns are around 6.5–7% with T+1 redemption. Overnight funds lend for literally one day at a time, with zero credit risk and slightly lower returns. Both are significantly better than a savings account for money you might need in days or weeks. <strong>These are where your emergency fund lives.</strong></p>
      <h3>Gilt Funds — Government Paper, No Credit Risk</h3>
      <p>Gilt funds lend exclusively to the Indian government — sovereign debt. Zero credit risk. But they carry high interest rate risk: when RBI raises rates, existing bond prices fall, and gilt fund NAVs drop. In a rising rate environment, gilt funds can give negative returns over the short term. They suit investors with a 3–5 year horizon who want safety without credit exposure.</p>
      <h3>Credit Risk Funds — the Gamble Dressed as Debt</h3>
      <p>These funds chase higher yields by lending to lower-rated borrowers. When it works, returns are great. When a borrower defaults (and some have, spectacularly), the fund's NAV can drop overnight. <strong>Credit risk funds are not safe debt. They are equity-like risk with debt-like returns.</strong> Avoid unless you know exactly what you're getting into.</p>
      <p><strong>Bottom line:</strong> Use liquid or overnight funds for your emergency fund and short-term parking. Use gilt funds only if you understand rate risk. Avoid credit risk funds unless you specifically know and accept what you're buying.</p>
    `
  },
  {
    label: 'The Doomsday Slice',
    color: '#D9B040',
    icon: '✦',
    title: 'Gold and Silver',
    tagline: 'The investment everyone judges you for — until a crisis hits.',
    content: `
      <h3>Why it Belongs in a Portfolio</h3>
      <p>Gold has near-zero correlation with equity markets. When stocks crash, gold typically holds or rises. During the 2020 COVID crash, Nifty fell 38% while gold rose 28%. It's not about getting rich from gold — it's about <strong>not getting destroyed</strong> when everything else is. 8–15% of your portfolio in gold is an insurance policy with good long-term returns attached.</p>
      <h3>ETF Vs SGB Vs FoF — Choose Wisely</h3>
      <p>Sovereign Gold Bonds (SGBs) are the gold standard (sorry). Issued by RBI, they pay 2.5% annual interest on top of gold price appreciation, and capital gains are tax-free at maturity. The problem: new issuances have been paused. <strong>Gold ETFs</strong> are the next best — traded on exchange, no storage risk, direct gold price exposure, low expense ratio. Avoid Gold Fund of Funds: they hold ETFs but add an extra expense layer for no reason.</p>
      <h3>Silver — the Speculative Sibling</h3>
      <p>Silver is more volatile than gold, has industrial demand drivers that gold doesn't, and can outperform wildly in commodity cycles. A small allocation (3–5%) makes sense as a complement, not a replacement. Silver ETFs are available on NSE and work the same way as gold ETFs.</p>
      <p><strong>Bottom line:</strong> Hold gold not because you believe in it, but because it believes in nothing — and that's exactly the point.</p>
    `
  },
  {
    label: 'The Commission Trap',
    color: '#D4827C',
    icon: '◆',
    title: 'Direct vs Regular Plans',
    tagline: "Same fund. One costs you more. Guess which one your bank recommends.",
    content: `
      <h3>What's the Difference?</h3>
      <p>Every mutual fund has two versions: <strong>Regular</strong> and <strong>Direct</strong>. They own exactly the same stocks, are managed by the same fund manager, and have the same NAV movements. The only difference is the expense ratio. Regular plans include a commission paid to the distributor (your bank, broker, or agent). Direct plans don't — so they're cheaper.</p>
      <h3>How Much Does it Actually Cost?</h3>
      <p>The difference looks small — typically 0.5% to 1% per year. But compounded over 20 years, that gap is enormous. On a ₹50 lakh corpus, a 0.7% annual difference in expense ratio costs you approximately ₹14–18 lakh over 20 years. That money doesn't disappear — it goes to the distributor who sold you the regular plan. Every. Single. Year.</p>
      <h3>How to Go Direct</h3>
      <p>Invest through the fund house's own website or app, or through platforms like Zerodha Coin, Groww, or MFCentral. Look for "Direct" and "Growth" in the plan name — both matter. Direct because it skips the commission. Growth because it reinvests returns instead of paying them out as dividends (which are taxable).</p>
      <p><strong>Bottom line:</strong> There is no scenario where a Regular plan is better for the investor. Direct + Growth is the only way to invest in mutual funds.</p>
    `
  },
  {
    label: "The Government's Cut",
    color: '#AA82C8',
    icon: '⌗',
    title: 'LTCG and Tax',
    tagline: "Keeping what you earned from the people who didn't earn it.",
    content: `
      <h3>What is LTCG?</h3>
      <p>When you sell equity mutual fund units held for more than 12 months, the profit is called Long Term Capital Gain. The government taxes it at 12.5% — but only on gains above ₹1.25 lakh per financial year. Below that threshold, it's completely tax-free. This ₹1.25L exemption is the most underused gift in Indian personal finance.</p>
      <h3>The Harvest Trick</h3>
      <p>Every March, you can redeem just enough units to book exactly ₹1.25L in gains — tax-free — and immediately reinvest the same amount. Your investment continues, your cost basis resets higher, and you've avoided future tax on those gains. Do this every year for 15 years and you save approximately ₹2.3 lakh in total taxes. The Tax tab in Moneyball calculates this for you.</p>
      <h3>Debt Funds and Gold — Different Rules</h3>
      <p>Debt mutual funds are taxed at your income slab rate regardless of holding period — no LTCG benefit. Gold and silver have a 24-month holding threshold for LTCG at 12.5%, but no ₹1.25L exemption. This is why <strong>the type of fund matters as much as the return</strong> when calculating what you actually keep.</p>
      <p><strong>Bottom line:</strong> Harvest ₹1.25L in equity gains every March without fail. It's legal, it's simple, and nobody who knows about it skips it.</p>
    `
  },
  {
    label: 'The Behaviour Gap',
    color: '#C0826B',
    icon: '◆',
    title: 'Why Smart People Make Stupid Investment Decisions',
    tagline: "The biggest threat to your wealth isn't the market. It's you.",
    content: `
      <h3>The Behaviour Gap</h3>
      <p>DALBAR's annual studies show that the average equity investor consistently earns 2–4% less per year than the funds they invest in. Not because of bad funds — because of bad timing. They buy after markets have already run up (FOMO) and sell after markets have already crashed (panic). The fund did fine. The investor did not. This gap between fund returns and investor returns is called the behaviour gap.</p>
      <h3>The Biases That Cost You Money</h3>
      <p><strong>Recency bias:</strong> Last year's best-performing fund feels like next year's best fund. It rarely is. Fund flows peak at market tops for exactly this reason. <strong>Loss aversion:</strong> Losing ₹1 lakh feels twice as bad as gaining ₹1 lakh feels good. This makes investors hold losing funds too long (hoping to "recover") and sell winning ones too early. <strong>Herd behaviour:</strong> If everyone you know is buying crypto / smallcaps / sectoral funds, the feeling that you're missing out is almost physically uncomfortable. That discomfort is your biggest investing enemy.</p>
      <h3>FOMO Buying and Panic Selling — the Full Cycle</h3>
      <p>The typical cycle: markets rally 40% → investor enters → markets correct 25% → investor exits at a loss → markets recover and go on to new highs → investor re-enters after it's "safe again" → repeat. Every step in this cycle is rational-feeling and financially disastrous. The solution is not willpower. It's automation and deliberate friction.</p>
      <h3>The Antidote</h3>
      <p>Automate your SIPs so the decision doesn't exist. Set a calendar reminder to review your portfolio once a year — not once a month. When markets crash, do nothing. When markets rally 50%, do nothing except your annual rebalance. The returns come from staying invested, not from being clever.</p>
      <p><strong>Bottom line:</strong> The best investor is one who has removed themselves from the decision loop as much as possible.</p>
    `
  },
  {
    label: 'Is Your Portfolio Sick?',
    color: '#6A93BC',
    icon: '⊕',
    title: 'Portfolio Hygiene',
    tagline: '"Diversified" isn\'t the same as "threw money at ten different things."',
    content: `
      <h3>Concentration and Overlap — the Silent Killers</h3>
      <p>Most people think they're diversified because they have five funds. Then you look under the hood and all five hold Reliance, HDFC Bank, and Infosys in their top three positions. Owning five funds that own the same 50 stocks is not diversification — it's expensive redundancy. True diversification means your funds respond differently to the same market event. Check your portfolio on tools like Morningstar, Valueresearch, or your fund house app to see how much your holdings actually overlap.</p>
      <h3>The Right Number of Funds</h3>
      <p>More funds does not mean less risk. For most investors, 4–6 funds cover everything: one large cap index fund, one or two active mid/small cap funds, one gold ETF, and one debt fund for stability. Beyond 8 funds, you're almost certainly creating overlap and administrative noise without any diversification benefit.</p>
      <h3>Rebalancing — the Annual Discipline</h3>
      <p>Over time, your winners grow faster and your losers shrink — which means your actual allocation drifts from your intended one. If you wanted 70% equity and 15% gold, a two-year bull run might push you to 82% equity and 9% gold. Rebalancing means trimming what's grown and adding to what hasn't — which also forces you to sell high and buy relatively low. Do it once a year in March, alongside your LTCG harvest.</p>
      <h3>When to Exit a Fund</h3>
      <p>Not when it underperforms for six months. Not when a friend says there's a better fund. Exit when: the fund manager changes (especially in active mid/small cap), the fund's style drifts significantly from its mandate, or it consistently underperforms its category benchmark by more than 2–3% over 3+ years. <strong>Patience is a strategy. Panic is just expensive.</strong></p>
      <p><strong>Bottom line:</strong> Check your portfolio once a year, rebalance with discipline, and resist the urge to do anything exciting in between.</p>
    `
  },
  {
    label: 'The End-life Crisis',
    color: '#48A891',
    icon: '◉',
    title: 'NPS — National Pension System',
    tagline: 'The retirement account nobody talks about enough.',
    content: `
      <h3>What it is</h3>
      <p>NPS is a government-backed retirement savings account. You contribute monthly, it gets invested across equity, corporate bonds, and government securities, and at 60 you exit with a corpus. It's not glamorous. It's not liquid. But it has a tax benefit that nothing else in India comes close to matching.</p>
      <h3>The 80CCD(2) Advantage</h3>
      <p>If your employer contributes to your NPS Tier I account, that contribution is deductible under Section 80CCD(2) — up to 14% of your basic salary in the New Tax Regime, with <strong>no upper rupee limit</strong>. At ₹1 lakh monthly basic and 30% slab, this saves you ₹5.04 lakh in tax per year. That's not a rounding error. That's a second SIP funded entirely by avoided taxes.</p>
      <h3>The PFRDA 2025 Exit Rules</h3>
      <p>The December 2025 gazette changed the exit rules significantly. Corpus up to ₹8 lakh: fully withdraw as tax-free lump sum, no annuity required. ₹8–12 lakh: up to ₹6L lump sum, balance via Systematic Unit Redemption. Above ₹12 lakh: 80% lump sum (60% tax-free, 20% taxable at slab) plus 20% mandatory annuity. The Succession planner models all three brackets.</p>
      <p><strong>Bottom line:</strong> If your employer offers NPS, maximise the 80CCD(2) contribution before any other tax planning. It's the most efficient rupee in your financial plan.</p>
    `
  },
  {
    label: 'Real Estate Reality Check',
    color: '#8B7B5E',
    icon: '⌂',
    title: 'Property as an Investment',
    tagline: "India's most emotionally satisfying financial mistake.",
    content: `
      <h3>The Myths, Addressed Directly</h3>
      <p><strong>"Property always goes up."</strong> Not in real terms. Between 2014 and 2021, residential property in most Indian cities delivered 2–4% price appreciation per year — below inflation. <strong>"Rent is throwing money away."</strong> So is interest. At 8.5% over 20 years, you pay ₹2.10 for every ₹1 you borrowed. A ₹60 lakh loan costs ₹1.27 crore in total repayments. That's not building equity — that's paying to build equity, slowly, after years of mostly paying interest.</p>
      <h3>The Numbers Nobody Shows You</h3>
      <p>Rental yield on residential property in India: 2–3% in most cities (Mumbai: 1.5–2.5%, Bengaluru: 2.5–3.5%). A liquid fund pays 6.5%. The hidden costs: 5–8% stamp duty and registration at purchase, 1–2% annual maintenance, property tax, broker fees (1–2% of sale price) at exit, and years of illiquidity in between. When you factor these in, actual net returns on residential property over 10–15 year periods often trail a simple Nifty 50 index fund significantly.</p>
      <h3>The Illiquidity Problem</h3>
      <p>You can't sell 30% of your apartment. You sell all of it, when you can find a buyer willing to pay your price, after months of negotiation, a broker fee, and registration delays. In a market downturn, buyers disappear. The same ₹50 lakh in equity funds can be partially redeemed in 48 hours. That optionality has a value that most real estate calculations ignore.</p>
      <h3>When Property Does Make Sense</h3>
      <p>As a primary residence for stability and freedom — not investment. Commercial property in the right micro-market can deliver 6–8% yield. REITs give you real estate exposure without the illiquidity, minimum ticket, or maintenance headache. If you're buying to live in it for 10+ years and can afford it without financial strain, that's a lifestyle decision and a valid one. Just don't call it your best investment.</p>
      <p><strong>Bottom line:</strong> Buy property to live in it. Build wealth with everything else.</p>
    `
  },
  {
    label: 'FI / RE-ally?',
    color: '#4A9B8E',
    icon: '◉',
    title: 'FIRE — Financial Independence, Retire Early',
    tagline: "The maths is simple. The execution is where most people discover they didn't actually want it.",
    content: `
      <h3>What FIRE Actually Is</h3>
      <p>FIRE stands for Financial Independence, Retire Early. The core idea: accumulate enough wealth that the returns on your corpus permanently fund your lifestyle — without you needing to work. Not a fantasy. Thousands of people have done it. The maths is not complicated. The lifestyle required to get there, and the lifestyle on the other side, are where it gets complicated.</p>
      <h3>The 4% Rule — and Why India Needs 3.5%</h3>
      <p>The original 4% rule comes from the Trinity Study (US, 1998): withdraw 4% of your corpus annually and historically, over a 30-year retirement, the portfolio survives. For India, the adjustments are significant: inflation runs at 6–7% vs 3% in the US, retirement could last 40–50 years (retiring at 40 in a country with improving healthcare), and there is no social security safety net. Most Indian FIRE planners use a <strong>3.5% withdrawal rate</strong>, which implies a 28–30x corpus target instead of 25x.</p>
      <h3>The Numbers</h3>
      <p>If your annual expenses are ₹12 lakh: you need ₹3–3.6 crore (25x to 30x) before you can stop working. That corpus, invested in a balanced portfolio returning ~10%, generates ₹30–36 lakh per year — of which you spend ₹12 lakh and reinvest the rest to stay ahead of inflation. The Moneyball and Office Space planners together let you model exactly how long this takes from your current SIP.</p>
      <h3>The Variants</h3>
      <p><strong>Lean FIRE:</strong> minimalist lifestyle, smaller corpus needed, more financial fragility. <strong>Fat FIRE:</strong> comfortable lifestyle maintained, larger corpus, harder to reach. <strong>Coast FIRE:</strong> you've invested enough that compounding alone will get you to full FIRE by retirement age — you stop saving aggressively but keep working to cover current expenses. For many, Coast FIRE is the most realistic and least life-disrupting version.</p>
      <h3>The India-Specific Reality</h3>
      <p>No employer health insurance post-retirement (healthcare inflation in India is 12–14%). Family obligations — ageing parents, children's education — don't stop at 45. Social pressure around not working can be significant in Indian families. <strong>Most Indian FIRE practitioners end up doing some form of work</strong> — consulting, a passion project, a business — not because they have to, but because complete inactivity turned out to be its own problem.</p>
      <p><strong>Bottom line:</strong> FIRE is a worthy goal even if you never fully achieve it. Every rupee closer to financial independence is a rupee of optionality — the ability to say no to bad jobs, bad bosses, and bad situations. That's worth pursuing regardless of whether you retire at 40.</p>
    `
  },
];
export const CURRENT_FY = 'FY 2025–26';
