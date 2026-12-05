---
h1: UK Compound Interest Calculator
description: "Free UK compound interest calculator: how a lump sum and monthly savings grow, the AER you earn, and when the interest could be taxed."
intro: Enter what you have now, what you can add each month, the gross rate and the number of years. You'll see the balance you could reach, the AER, and how much of it is interest.
updated: 2026-11-24
faqs:
  - q: What is compound interest?
    a: It's interest on your interest. Once interest is added to your account, the next lot is worked out on the bigger balance. In our example, the account earns £267.29 in the first year and £2,077.00 in year 15, with the same deposit every month.
  - q: How much interest would £20,000 earn in a year?
    a: At a 4.5% gross rate, £918.80 if interest is added monthly, or £900.00 if it's added once a year. Enter your own amount and rate above to see the figure for your account.
  - q: What's the difference between gross rate and AER?
    a: The gross rate is the yearly rate before compounding and before tax. The AER shows what you'd earn in a year once interest is added and compounded, so it lets you compare accounts that pay monthly and yearly. A 4.5% gross rate paid monthly is an AER of 4.59%.
  - q: Is monthly or yearly interest better?
    a: Compare the AERs, because they already include compounding. At the same 4.5% AER, an account paying monthly would quote a gross rate of about 4.41%. In our example, 4.5% gross compounded daily ends £37.96 above monthly after 15 years, and yearly ends £416.79 below.
  - q: Do I pay tax on savings interest?
    a: Only above your allowances. The Personal Savings Allowance is £1,000 a year for basic-rate taxpayers, £500 for higher-rate and nothing for additional-rate, and interest in an ISA is tax-free. Budget 2026 said tax rates on savings income will rise to 24%, 44% and 49% from 6 April 2027, once the Finance Bill 2026-27 is law. The calculator doesn't include tax.
  - q: How much can I pay into a Junior ISA?
    a: Up to £9,000 in the 2026 to 2027 tax year, from anyone. A parent or guardian opens it for a child under 16, the money belongs to the child, and it can't be taken out until they turn 18, apart from some exceptions.
  - q: How long does it take to double my money?
    a: "Divide 72 by the rate for a quick guide: at 4.5% that's 16 years. Compounded monthly, the exact time is 15.4 years."
sources:
  - name: GOV.UK, Individual Savings Accounts (ISAs)
    url: https://www.gov.uk/individual-savings-accounts
  - name: GOV.UK, Junior Individual Savings Accounts (ISA)
    url: https://www.gov.uk/junior-individual-savings-accounts
  - name: GOV.UK, Tax on savings interest, how much is tax-free
    url: https://www.gov.uk/apply-tax-free-interest-on-savings/how-much-is-tax-free
  - name: GOV.UK, Income Tax, changes to tax rates for property and savings income
    url: https://www.gov.uk/government/publications/income-tax-changes-to-tax-rates-for-property-and-savings-income/income-tax-changes-to-tax-rates-for-property-and-savings-income
  - name: Bank of England, Inflation and the 2% target
    url: https://www.bankofengland.co.uk/monetary-policy/inflation
checked:
  against: "calculator.net's investment calculator"
  date: 2026-10-20
  result: "£10,000 plus £200 a month at 5% compounded monthly for 20 years grows to £109,333.14 in both. Cases with annual and daily compounding also match to the penny."
---

## How to use this calculator

Fill in what you know; the balance changes as you type.

- **Starting amount** and **Monthly deposit:** what you have now and what you'll add. Either one can be 0.
- **Annual interest rate:** the gross rate. UK accounts usually show a gross rate and an AER side by side. If you only have the AER, enter that and set compounding to "Annually".
- **Interest compounds:** how often your bank or building society adds interest. Check your account's summary box.
- **How long:** whole years, up to 100.
- **Deposits are made at the:** start or end of each month. Paying in on the 1st earns slightly more than on the last day.

You get the final balance, what you paid in, the interest and the AER. The chart and table below show every year. If your account sends the interest somewhere else, such as your current account, it won't compound and you'll end up with less than shown.

## Example: £5,000 plus £150 a month at 4.5%

You open an easy-access account with £5,000, pay in £150 at the end of each month, and the rate stays at 4.5% gross with interest added monthly.

| After | Paid in | Interest | Balance |
| --- | --- | --- | --- |
| 5 years | £14,000.00 | £2,330.81 | £16,330.81 |
| 10 years | £23,000.00 | £7,514.67 | £30,514.67 |
| 15 years | £32,000.00 | £16,269.98 | £48,269.98 |
| 25 years | £50,000.00 | £48,318.41 | £98,318.41 |

The last 10 years add £32,048.44 of interest, nearly twice what the first 15 did. The rate matters too: over 15 years, 3.5% gives £43,888.74 and 5.5% gives £53,199.75. Paying in £250 a month instead of £150 gives £73,911.44.

### When the interest could be taxed

Interest in year 4 is £565.49, which is over the £500 Personal Savings Allowance for a higher-rate taxpayer. In year 8 it's £1,031.06, over the £1,000 basic-rate allowance. Before then, with no other savings interest, those taxpayers would owe nothing. Additional-rate taxpayers have no allowance, so all of it could be taxed. An ISA avoids the question: in year 1 you'd pay in £6,800, well inside the £20,000 allowance for the 2026 to 2027 tax year.

### Starting early for a child

Put £50 a month into an account at 4.5% from birth and it reaches **£16,593.40** at 18, of which £5,793.40 is interest. Wait until the child is 9 and the same £50 a month reaches £6,642.23. You'd have paid in half as much, but end with £9,951.17 less. A Junior ISA keeps the interest tax-free, though the money is locked until 18.

### What it buys later

Prices rise too. If inflation runs at the Bank of England's 2% target, the £48,269.98 after 15 years would buy what £35,865.30 buys today.

## How it's calculated

Deposits are monthly but interest may be added on another schedule, so the rate is first converted to the monthly growth that gives the same result over a year:

**i = (1 + r ÷ n)^(n ÷ 12) − 1**

where **r** is the gross rate as a decimal and **n** the number of times a year interest is added (365, 12, 4, 2 or 1). Each month the balance grows by i, then your deposit goes in, or the other way round if you pay at the start. With no monthly deposits the result is **P × (1 + r ÷ n)^(n × t)** after t years.

**AER = (1 + r ÷ n)^n − 1.** At 4.5% added monthly that's 4.59%.

Your rate is assumed to stay the same. Tax, charges and inflation aren't deducted. Figures are rounded only when shown.

## Tips for UK savers

1. **Compare on AER.** It puts accounts that pay monthly, quarterly or yearly on the same footing.
2. **Check where the interest goes.** Interest paid into another account doesn't compound.
3. **Use your ISA allowance early in the tax year.** A new allowance starts each 6 April, and interest inside an ISA is tax-free.
4. **Note when a bonus rate ends.** An easy-access rate can be cut, so check yours a couple of times a year.
5. **Leave it alone.** Withdrawing even a small sum removes all the interest it would have earned later.
6. **Remember that prices rise.** Use the inflation figure above to judge what a long-term balance might buy.
