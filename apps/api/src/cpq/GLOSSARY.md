# Stoïk CPQ Lite

CPQ stands for Configure, Price, Quote. Account executives use Stoïk CPQ Lite to quote security products to companies, and to turn a signed quote into a contract.

## Language

### People

**AE**:
The account executive who builds the quote and has it signed.
_Avoid_: Broker, seller, sales rep

**Company**:
The business an AE sells security products to. Not the company of the other tests: each test has its own.
_Avoid_: Prospect, customer, account

### Products and prices

**Product**:
A security service an AE can sell: MDR (managed detection and response), Email Security or Human Security.
_Avoid_: Item, SKU, option

**Unit**:
What a quantity of a product counts: an endpoint for MDR, a mailbox for Email Security, an employee for Human Security.
_Avoid_: Seat, license

**Price book**:
The unit price of every product, per year, for each price tier. The sales team owns it. They change data, never the formula.
_Avoid_: Price list, rate card, grid

**Price tier**:
"Up to this quantity, each unit costs this much". The first tier whose upper bound includes the quantity gives the unit price of every unit, not only of those above the previous tier. The last tier of a product sets the largest quantity sold.
_Avoid_: Band, bracket, threshold

**List price**:
The price of a quote line for a year: its quantity multiplied by its unit price.
_Avoid_: Premium, amount, cost

### Quotes and contracts

**Quote**:
The products an AE offers to a company, at their list price. A quote is either draft or signed.
_Avoid_: Order, proposal, offer, cart

**Quote line**:
One product of a quote, with its quantity, its price tier, its unit price and its list price. A product appears on a quote at most once.
_Avoid_: Item, row

**Total per year**:
The sum of the list prices of the lines of a quote or a contract.
_Avoid_: Premium, ARR

**Draft quote**:
A quote the AE can still change. It is repriced whenever its lines change.

**Sign**:
The action that freezes a draft quote and creates its contract, starting today. A quote without any line cannot be signed.
_Avoid_: Validate, accept, close

**Contract**:
What a company bought for 12 months: the lines and the total of the signed quote, copied when it was signed. It never changes.
_Avoid_: Subscription, deal, order
