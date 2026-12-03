'use strict';

const readline = require('node:readline');

const MAX_CENTS = 99999999; // 999999.99, the COBOL PIC 9(6)V99 limit
const OPENING_BALANCE_CENTS = 100000; // 1000.00, as in data.cob

let balanceCents = OPENING_BALANCE_CENTS;

function formatCents(cents) {
  const whole = Math.floor(cents / 100);
  const fraction = cents % 100;
  return `${String(whole).padStart(6, '0')}.${String(fraction).padStart(2, '0')}`;
}

// Extra decimal places are truncated, not rounded, to match the COBOL behaviour.
function parseAmount(input) {
  const text = input.trim();
  if (text.startsWith('-')) {
    throw new Error('Negative amounts are not allowed.');
  }
  const match = /^(\d*)(?:\.(\d*))?$/.exec(text);
  if (!match || (match[1] === '' && (match[2] === undefined || match[2] === ''))) {
    throw new Error('Invalid amount. Enter a non-negative number.');
  }
  const whole = match[1] === '' ? 0 : Number(match[1]);
  const fraction = Number((match[2] ?? '').padEnd(2, '0').slice(0, 2));
  const cents = whole * 100 + fraction;
  if (cents > MAX_CENTS) {
    throw new Error('Amount exceeds the maximum of 999999.99.');
  }
  return cents;
}

function credit(amountCents) {
  const next = balanceCents + amountCents;
  if (next > MAX_CENTS) {
    throw new Error('Credit would exceed the maximum balance of 999999.99. Balance unchanged.');
  }
  balanceCents = next;
  return balanceCents;
}

function debit(amountCents) {
  if (balanceCents < amountCents) {
    throw new Error('Insufficient funds for this debit.');
  }
  balanceCents -= amountCents;
  return balanceCents;
}

function printMenu() {
  console.log('--------------------------------');
  console.log('Account Management System');
  console.log('1. View Balance');
  console.log('2. Credit Account');
  console.log('3. Debit Account');
  console.log('4. Exit');
  console.log('--------------------------------');
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const lines = rl[Symbol.asyncIterator]();

  const readLine = async (prompt) => {
    if (prompt) console.log(prompt);
    const result = await lines.next();
    return result.done ? null : result.value;
  };

  for (;;) {
    printMenu();
    const choice = await readLine('Enter your choice (1-4): ');
    if (choice === null) break;

    switch (choice.trim()) {
      case '1':
        console.log(`Current balance: ${formatCents(balanceCents)}`);
        break;
      case '2': {
        const input = await readLine('Enter credit amount: ');
        if (input === null) return finish(rl);
        try {
          const newBalance = credit(parseAmount(input));
          console.log(`Amount credited. New balance: ${formatCents(newBalance)}`);
        } catch (error) {
          console.log(error.message);
        }
        break;
      }
      case '3': {
        const input = await readLine('Enter debit amount: ');
        if (input === null) return finish(rl);
        try {
          const newBalance = debit(parseAmount(input));
          console.log(`Amount debited. New balance: ${formatCents(newBalance)}`);
        } catch (error) {
          console.log(error.message);
        }
        break;
      }
      case '4':
        return finish(rl);
      default:
        console.log('Invalid choice, please select 1-4.');
    }
  }
  rl.close();
}

function finish(rl) {
  console.log('Exiting the program. Goodbye!');
  rl.close();
}

if (require.main === module) {
  main();
}

module.exports = { formatCents, parseAmount, credit, debit, MAX_CENTS };
