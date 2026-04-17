export const DEFAULT_ALLOCS = [
  { id:'nifty',   name:'Nifty 50 / Large Cap',     group:'Equity',              cat:'Equity · Large Cap',      color:'#1B3A6B', pct:25 },
  { id:'midcap',  name:'Mid Cap',                   group:'Equity',              cat:'Equity · Mid Cap',        color:'#2E6EA6', pct:20 },
  { id:'sc1',     name:'Small Cap',                 group:'Equity',              cat:'Equity · Small Cap',      color:'#3A8FBF', pct:15 },
  { id:'flexi',   name:'Flexi Cap',                 group:'Equity',              cat:'Equity · Flexi Cap',      color:'#5BA8D0', pct:10 },
  { id:'gold',    name:'Gold / Silver ETF',         group:'Precious Metals',     cat:'Precious Metals',         color:'#B8860B', pct:15 },
  { id:'credit',  name:'Credit Risk / Corp Bond',   group:'Debt / Quasi-Debt',   cat:'Debt · Credit',           color:'#8B5E3C', pct:5  },
  { id:'liquid',  name:'Liquid / Overnight Fund',   group:'Debt / Quasi-Debt',   cat:'Debt · Liquid',           color:'#6B8F71', pct:10 },
];

export const TAX_ITEMS = [
  { id:'eq',  name:'Equity LTCG',           rate:'12.5%', cls:'eq', note:'Gains above ₹1.25L/yr taxed at 12.5%. Below ₹1.25L: exempt. Held > 1 year.' },
  { id:'eq2', name:'Equity STCG',           rate:'20%',   cls:'eq', note:'Gains on equity/equity MF sold within 1 year. Flat 20%.' },
  { id:'db',  name:'Debt Fund Gains',       rate:'Slab',  cls:'db', note:'Gains from debt MFs taxed at your income slab rate. No indexation.' },
  { id:'gd',  name:'Gold ETF / Fund Gains', rate:'12.5%', cls:'gd', note:'LTCG on gold ETF/funds (held >1 yr): 12.5%. STCG: slab rate.' },
];

export const HEALTH_PROFILES = {
  conservative: {
    label: 'Conservative', color: '#2A8C7A',
    desc: 'Target: Equity 40–55% · Gold 10–20% · Debt 25–40%',
    equity: { min:40, max:55 }, metals: { min:10, max:20 }, debt: { min:25, max:40 },
    maxSingle: 30, maxSmallCap: 15,
    suggested: { nifty:20, midcap:15, sc1:10, flexi:10, gold:15, credit:15, liquid:15 },
  },
  moderate: {
    label: 'Moderate', color: '#1B3A6B',
    desc: 'Target: Equity 55–70% · Gold 8–15% · Debt 18–30%',
    equity: { min:55, max:70 }, metals: { min:8, max:15 }, debt: { min:18, max:30 },
    maxSingle: 35, maxSmallCap: 25,
    suggested: { nifty:20, midcap:20, sc1:15, flexi:10, gold:10, credit:10, liquid:15 },
  },
  aggressive: {
    label: 'Aggressive', color: '#C0392B',
    desc: 'Target: Equity 65–80% · Gold 5–15% · Debt 10–20%',
    equity: { min:65, max:80 }, metals: { min:5, max:15 }, debt: { min:10, max:20 },
    maxSingle: 40, maxSmallCap: 35,
    suggested: { nifty:15, midcap:20, sc1:25, flexi:10, gold:15, credit:5, liquid:10 },
  },
};

export const PLANNER_MODES = [
  { id:'mf',     icon:'TrendingUp', name:'Moneyball',                  sub:'SIP · Lumpsum · Tax'    },
  { id:'nps',    icon:'Hourglass',  name:'Succession',                 sub:'NPS · Retirement'       },
  { id:'goal',   icon:'Flag',       name:'The Bucket List',            sub:'Goals · Timeline'       },
  { id:'ef',     icon:'Umbrella',   name:'The Martian',                sub:'Emergency · Safety'     },
  { id:'ins',    icon:'Shield',     name:'The Umbrella Academy',       sub:'Insurance · Gaps'       },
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
      <p>A savings account pays 3.5% and taxes it at your slab rate. A liquid fund pays ~6.8% with T+1 redemption. An arbitrage fund pays ~7.5% and gets equity taxation after one year — meaning at 30% slab, it's dramatically more efficient. The Productive Paranoia tab in this tool shows exactly how much extra you keep.</p>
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
      <p>A Step-Up SIP increases your monthly investment by a fixed percentage every year — typically 10%. If your SIP starts at ₹10,000 and steps up 10% annually, by year 5 you're investing ₹14,641/month. The "I Have a Dream" tab in this tool shows how dramatically a step-up compresses the time needed to reach any goal.</p>
      <p><strong>Bottom line:</strong> Automate it, forget about it, and let compounding do what compounding does. Your future self will be quietly smug about this.</p>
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
      <h3>Flexi Cap and Index Funds</h3>
      <p>Flexi cap funds move across large, mid, and small cap as the fund manager sees fit. Index funds (Nifty 50, Nifty 100) track the market passively with ultra-low expense ratios and no manager risk. For most investors, a Nifty 50 index fund plus a mid cap active fund covers 80% of what they need.</p>
      <p><strong>Bottom line:</strong> Own a bit of all three sizes. More large cap for stability, more mid/small cap for growth, based on how long you can stay invested.</p>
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
      <h3>Credit Risk Funds — the Gamble Dressed as Debt</h3>
      <p>These funds chase higher yields by lending to lower-rated borrowers. When it works, returns are great. When a borrower defaults (and some have, spectacularly), the fund's NAV can drop overnight. <strong>Credit risk funds are not safe debt. They are equity-like risk with debt-like returns.</strong> Avoid unless you know exactly what you're getting into.</p>
      <p><strong>Bottom line:</strong> Use liquid or overnight funds for your emergency fund and short-term parking. Avoid credit risk funds unless you specifically know and accept what you're getting into.</p>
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
    label: "The Government's Cut",
    color: '#AA82C8',
    icon: '⌗',
    title: 'LTCG and Tax',
    tagline: "Keeping what you earned from the people who didn't earn it.",
    content: `
      <h3>What is LTCG?</h3>
      <p>When you sell equity mutual fund units held for more than 12 months, the profit is called Long Term Capital Gain. The government taxes it at 12.5% — but only on gains above ₹1.25 lakh per financial year. Below that threshold, it's completely tax-free. This ₹1.25L exemption is the most underused gift in Indian personal finance.</p>
      <h3>The Harvest Trick</h3>
      <p>Every March, you can redeem just enough units to book exactly ₹1.25L in gains — tax-free — and immediately reinvest the same amount. Your investment continues, your cost basis resets higher, and you've avoided future tax on those gains. Do this every year for 15 years and you save approximately ₹2.3 lakh in total taxes. The LTCG Harvest Calculator in this tool does the maths for you.</p>
      <h3>Debt Funds and Gold — Different Rules</h3>
      <p>Debt mutual funds are taxed at your income slab rate regardless of holding period — no LTCG benefit. Gold and silver have a 24-month holding threshold for LTCG at 12.5%, but no ₹1.25L exemption. This is why <strong>the type of fund matters as much as the return</strong> when calculating what you actually keep.</p>
      <p><strong>Bottom line:</strong> Harvest ₹1.25L in equity gains every March without fail. It's legal, it's simple, and nobody who knows about it skips it.</p>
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
      <p>The December 2025 gazette changed the exit rules significantly. Corpus up to ₹8 lakh: fully withdraw as tax-free lump sum, no annuity required. ₹8–12 lakh: up to ₹6L lump sum, balance via Systematic Unit Redemption. Above ₹12 lakh: 80% lump sum (60% tax-free, 20% taxable at slab) plus 20% mandatory annuity. The "When I'm 60" tab models all three brackets.</p>
      <p><strong>Bottom line:</strong> If your employer offers NPS, maximise the 80CCD(2) contribution before any other tax planning. It's the most efficient rupee in your financial plan.</p>
    `
  },
  {
    label: "Is Your Portfolio Sick?",
    color: '#6A93BC',
    icon: '⊕',
    title: 'Is It Healthy?',
    tagline: "Because \"diversified\" isn't the same as \"threw money at ten different things.\"",
    content: `
      <h3>Concentration is the Silent Killer</h3>
      <p>Most people think they're diversified because they have multiple funds. Then you look under the hood and all five funds hold Reliance, HDFC Bank, and Infosys in their top three positions. True diversification means your funds don't overlap significantly, your asset classes respond differently to the same market event, and no single fund is more than 35–40% of your portfolio.</p>
      <h3>Rebalancing — the Annual Discipline</h3>
      <p>Over time, your winners grow faster and your losers shrink — which means your actual allocation drifts from your intended one. If you wanted 70% equity and 15% gold, a two-year bull run might push you to 82% equity and 9% gold. Rebalancing means trimming what's grown and adding to what hasn't — which also forces you to sell high and buy low automatically. Do it once a year, in March, alongside your LTCG harvest.</p>
      <h3>When to Exit a Fund</h3>
      <p>Not when it underperforms for six months. Not when a friend says there's a better fund. Exit when: the fund manager changes (especially in active mid/small cap), the fund's style drifts significantly, or it consistently underperforms its category benchmark by more than 2–3% over 3+ years. <strong>Patience is a strategy. Panic is just expensive.</strong></p>
      <p><strong>Bottom line:</strong> Check your portfolio once a year, rebalance with discipline, and resist the urge to do anything exciting in between.</p>
    `
  },
];
export const CURRENT_FY = 'FY 2025–26';
