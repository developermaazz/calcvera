---
h1: US Credit Card Payoff Calculator
description: Free US credit card payoff calculator. See how long it takes to pay off your card and the interest you'll pay, or the payment needed by a date.
intro: Enter your card balance and APR to see how long a monthly payment takes to clear it and how much interest you'll pay, or the payment you need to be debt-free by a set date.
updated: 2026-12-05
faqs:
  - q: How long will it take to pay off my credit card?
    a: It depends on your balance, APR and monthly payment. At 21.99% APR, a $5,000 balance takes 34 months to clear at $200 a month, but 137 months, more than 11 years, at $100 a month. Enter your own numbers above to see your date.
  - q: How much should I pay to clear my card in 2 years?
    a: Choose "Clear it by a target date" and enter 24 months. For $5,000 at 21.99% APR, you'd need to pay $259.37 a month, and you'd pay $1,224.79 in interest.
  - q: Why does paying the minimum take so long?
    a: Minimum payments are set low, and much of each one goes to interest. Federal rules require card statements to carry a Minimum Payment Warning saying that paying only the minimum means more interest and a longer time to pay off, with an estimate of how long it would take.
  - q: What is the 36-month payment on my statement?
    a: When paying only the minimum would take more than three years, your statement must also show the monthly payment that would clear the balance in 36 months, and how much you'd save compared with paying the minimum. This calculator's target-date option works the same way for any number of months.
  - q: Does this calculator include new purchases?
    a: No. It assumes you stop using the card while you pay it off. New purchases, fees or a rate change will make the payoff take longer.
  - q: Is it better to pay off my card or use a consolidation loan?
    a: If you can get a loan at a much lower rate with a small fee, consolidating may save money. Compare both options with our debt consolidation calculator before deciding.
sources:
  - name: Consumer Financial Protection Bureau, Regulation Z § 1026.7(b)(12), minimum payment disclosures
    url: https://www.consumerfinance.gov/rules-policy/regulations/1026/7/
checked:
  against: "calculator.net's credit card calculator"
  date: 2026-10-18
  result: "$5,000 at 21.99% APR paying $200 a month takes 34 months in both, and paying it off in 24 months needs $259.37 a month in both. On fixed payments, total interest there is up to 35 cents lower because it rounds each month's interest to the cent; we keep full precision."
---

A $5,000 credit card balance at 21.99% APR takes 34 months to pay off at $200 a month, with $1,748.69 of interest. At $100 a month, it takes 137 months and costs $8,656.83. Enter your balance, APR and payment above to see your payoff date, or the payment for a target date.

## How to use this calculator

The results update as you type.

- **Card balance:** what you owe today, from your latest statement or app.
- **Interest rate (APR):** the purchase APR shown on your statement. If your card has a promotional rate that's ending, use the rate that applies afterwards.
- **How do you want to pay it off?** Choose a fixed monthly payment to see how long it takes, or a target number of months to see the payment you need.
- **Monthly payment or months:** the amount you can pay each month, or how many months you want to take.

The results show your monthly payment, when you'll be debt-free, the total interest and the total you'll pay. If you're paying a fixed amount, you'll also see what an extra $50 a month would save. Below the calculator, the chart and schedule show how each year's payments split between interest and your balance.

## Example: a $5,000 balance at 21.99% APR

Say you owe $5,000 at 21.99% APR and stop using the card.

| Monthly payment | Time to pay off | Total interest |
| --- | --- | --- |
| $100 | 137 months (11 years 5 months) | $8,656.83 |
| $200 | 34 months (2 years 10 months) | $1,748.69 |
| $250 | 26 months (2 years 2 months) | $1,284.93 |

Doubling the payment from $100 to $200 doesn't halve the time: it cuts it by three-quarters and saves $6,908.14 in interest. That's because in the first month, about $92 of interest is charged. At $100 a month, only around $8 of the first payment reduces the balance. At $200, about $108 does.

Going the other way, if you want to be debt-free in 24 months, you'd need $259.37 a month and would pay $1,224.79 in interest. Allowing 36 months lowers the payment to $190.93, but interest rises to $1,873.35.

## How long common balances take to pay off

At 21.99% APR, the rate in the example above, this is how many months each balance takes to clear at a fixed monthly payment, with no new purchases.

| Balance | Pay $100 | Pay $200 | Pay $300 | Pay $500 |
| --- | --- | --- | --- | --- |
| $1,000 | 12 | 6 | 4 | 3 |
| $2,000 | 26 | 12 | 8 | 5 |
| $3,000 | 44 | 18 | 12 | 7 |
| $5,000 | 137 | 34 | 21 | 12 |
| $7,500 | Never | 64 | 34 | 18 |
| $10,000 | Never | 137 | 52 | 26 |

"Never" means the payment doesn't cover the interest: $100 is less than the $137.44 charged in the first month on $7,500, so the balance would only grow. Near that point, a little more makes a big difference. On $10,000, $200 a month takes 137 months and $17,313.65 of interest, while $300 takes 52 months and $5,591.38.

### $5,000 at $200 a month, at different rates

| APR | Months | Total interest |
| --- | --- | --- |
| 15% | 31 | $1,032.66 |
| 18% | 32 | $1,313.96 |
| 21.99% | 34 | $1,748.69 |
| 25% | 36 | $2,136.55 |
| 30% | 40 | $2,944.81 |

At this payment, a higher rate adds a few months, but the interest at 30% is nearly three times the interest at 15%. That's why asking for a lower rate, or moving the balance to a cheaper loan, can be worth the effort.

## How it's calculated

Each month, interest is the balance × APR ÷ 12. The rest of your payment reduces the balance, and your last payment is only what's left.

**Fixed payment: months to pay off = −ln(1 − balance × r ÷ payment) ÷ ln(1 + r)**, rounded up to a whole month, where r is the monthly rate (APR ÷ 12 ÷ 100). For this to work, your payment must be more than the first month's interest. If it isn't, the balance never goes down, and the calculator tells you.

**Target date: payment = balance × r ÷ (1 − (1 + r)^−n)**, where n is the number of months. At 0% APR, it's simply the balance ÷ n.

Card issuers usually work out interest daily on your average balance, so your statement figures can differ a little from this estimate. The calculator assumes a steady rate, no fees and no new purchases. Figures are calculated at full precision and rounded for display.

## Tips to pay off your card faster

1. **Pay a fixed amount, not the minimum.** Minimum payments fall as your balance falls, which stretches the payoff out. Keeping your payment the same speeds things up.
2. **Add a little more each month.** As the example shows, an extra $50 on $200 clears the card 8 months sooner and saves $463.76.
3. **Stop adding new purchases.** Every new charge resets part of your progress. Use a debit card or cash while you pay the balance down.
4. **Pay the highest-rate card first if you have several.** Extra money goes furthest on the card that charges the most interest.
5. **Ask about a lower rate.** Some issuers will lower your APR if you ask, especially if you've paid on time. Even a few points makes a difference.
6. **Compare a consolidation loan.** A lower-rate personal loan can cut interest, but check the fee. Our debt consolidation calculator shows the break-even month.
