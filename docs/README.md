# COBOL Account Management System

This document describes the COBOL programs in [src/cobol/](../src/cobol/), the key paragraphs and procedures in each one, and the business rules that govern account balances.

## Overview

The application is a small, interactive, console-based **Account Management System**. It runs a menu loop that lets a user view the balance, credit the account, or debit the account. The balance is held in memory only and is not persisted between runs.

The three programs form a call chain:

```text
MainProgram (main.cob)
    └── Operations (operations.cob)
            └── DataProgram (data.cob)
```

## Source Files

| File | Program ID | Role |
|------|------------|------|
| [main.cob](../src/cobol/main.cob) | `MainProgram` | Entry point. Shows the menu, reads the user's choice, and dispatches to `Operations`. |
| [operations.cob](../src/cobol/operations.cob) | `Operations` | Business logic. Implements balance inquiry, credit, and debit, and enforces the debit rule. |
| [data.cob](../src/cobol/data.cob) | `DataProgram` | Data store. Owns the stored balance and provides read and write access to it. |

### main.cob: `MainProgram`

**Purpose:** The user-facing menu driver.

**Working storage**

| Item | Picture | Description |
|------|---------|-------------|
| `USER-CHOICE` | `PIC 9` | The menu selection entered by the user. |
| `CONTINUE-FLAG` | `PIC X(3)` | Initialized to `'YES'`. Set to `'NO'` to end the loop. |

**Procedures**

- **`MAIN-LOGIC`**: Loops until `CONTINUE-FLAG = 'NO'`. Each iteration displays the menu and accepts a choice, then evaluates it:
  - `1` calls `Operations` with `'TOTAL '` (view balance).
  - `2` calls `Operations` with `'CREDIT'`.
  - `3` calls `Operations` with `'DEBIT '`.
  - `4` sets `CONTINUE-FLAG` to `'NO'`, ending the loop.
  - Any other value displays `Invalid choice, please select 1-4.`
  - After the loop ends, it displays a goodbye message and runs `STOP RUN`.

### operations.cob: `Operations`

**Purpose:** Performs the account operations requested by `MainProgram`.

**Parameters**

| Name | Picture | Direction | Description |
|------|---------|-----------|-------------|
| `PASSED-OPERATION` | `PIC X(6)` | Input | The operation code: `'TOTAL '`, `'CREDIT'`, or `'DEBIT '`. |

**Working storage**

| Item | Picture | Description |
|------|---------|-------------|
| `OPERATION-TYPE` | `PIC X(6)` | Local copy of `PASSED-OPERATION`. |
| `AMOUNT` | `PIC 9(6)V99` | The amount entered for a credit or debit. |
| `FINAL-BALANCE` | `PIC 9(6)V99` | Working copy of the balance. It is always refreshed from `DataProgram` before use, so its `VALUE 1000.00` is never the authoritative balance. |

**Procedure: `Operations` (single procedure division)**

- **`TOTAL `**: Reads the balance from `DataProgram` and displays `Current balance:`.
- **`CREDIT`**: Prompts for an amount and accepts it into `AMOUNT`. Reads the current balance, adds `AMOUNT` to it, writes the new balance back to `DataProgram`, and displays the new balance.
- **`DEBIT `**: Prompts for an amount and accepts it into `AMOUNT`. Reads the current balance, then:
  - If the balance is greater than or equal to `AMOUNT`, subtracts `AMOUNT`, writes the new balance back, and displays the new balance.
  - Otherwise, displays `Insufficient funds for this debit.` and leaves the balance unchanged.

If `PASSED-OPERATION` matches none of the three codes, the program does nothing and returns.

### data.cob: `DataProgram`

**Purpose:** A simple in-memory data store for the account balance. It is the only place where the balance is kept.

**Working storage**

| Item | Picture | Description |
|------|---------|-------------|
| `STORAGE-BALANCE` | `PIC 9(6)V99` | The persistent (in-process) account balance. Initialized to `1000.00`. |
| `OPERATION-TYPE` | `PIC X(6)` | Local copy of the requested operation. |

**Parameters**

| Name | Picture | Direction | Description |
|------|---------|-----------|-------------|
| `PASSED-OPERATION` | `PIC X(6)` | Input | `'READ'` to fetch the balance, or `'WRITE'` to store one. |
| `BALANCE` | `PIC 9(6)V99` | Input/Output | On `READ`, receives the stored balance. On `WRITE`, supplies the new balance to store. |

**Procedure: `DataProgram`**

- **`READ`**: Moves `STORAGE-BALANCE` into `BALANCE`.
- **`WRITE`**: Moves `BALANCE` into `STORAGE-BALANCE`.
- Any other operation code is ignored. The program then returns with `GOBACK`.

## Business Rules

The rules below are derived from the code. The system is a generic account manager. It contains **no student-specific logic** (for example, no student IDs, enrollment status, fees, or per-student accounts). Any student-account rules would need to be added to the code and then documented here.

### Balance

1. **Single account.** The system manages one account. The balance is not keyed by student or by any other identifier.
2. **Opening balance.** The balance starts at **1000.00** each time the program runs (`STORAGE-BALANCE` `VALUE 1000.00`).
3. **No persistence.** The balance is held in memory. Restarting the program resets it to 1000.00. Any changes are lost when the program ends.
4. **Balance range.** The balance is an unsigned `PIC 9(6)V99`, so it ranges from **0.00 to 999,999.99**. The account cannot go negative.

### Credits

5. **Credits are always accepted** in the current code. There is no maximum credit amount beyond the field size.
6. **Amount range.** Amounts are unsigned `PIC 9(6)V99`, so they range from **0.00 to 999,999.99**. A negative amount is not rejected: the sign is dropped, so `-50` is applied as `50`. Decimals beyond two places are truncated (`10.999` becomes `10.99`).
7. **Overflow.** The `ADD` statement has no `ON SIZE ERROR` clause. If the new balance would exceed 999,999.99, the high-order digits are dropped. For example, a credit of 500,000 on a balance of 501,000.00 resets the balance to 1,000.00. This is a known gap, not a deliberate rule.

### Debits

8. **No overdraft.** A debit succeeds only if `balance >= amount`. A debit equal to the full balance is allowed and leaves a balance of 0.00.
9. **Rejected debits leave the balance unchanged** and display `Insufficient funds for this debit.`
10. **No debit fees or limits** are applied.

### Input handling

11. **Menu choice.** The choice is read into a single digit (`PIC 9`). Only `1` through `4` are valid. Any other digit shows an error and redisplays the menu.
12. **Amount input.** The amount is read with `ACCEPT` and not validated. A non-numeric value (for example `abc`) is treated as `0`, and the program still reports the credit or debit as successful.

## Program Flow Examples

**View balance (menu option 1)**

1. `MainProgram` calls `Operations` with `'TOTAL '`.
2. `Operations` calls `DataProgram` with `'READ'`.
3. `DataProgram` returns `1000.00`.
4. `Operations` displays `Current balance:` followed by the balance field.

**Credit 250.00 (menu option 2)**

1. `Operations` reads the balance (1000.00), adds 250.00, and gets 1250.00.
2. `Operations` writes 1250.00 back through `DataProgram`.
3. Displays `Amount credited. New balance:` followed by the new balance (1250.00).

**Debit 2000.00 from a balance of 1000.00 (menu option 3)**

1. `Operations` reads the balance (1000.00). The check `1000.00 >= 2000.00` fails.
2. Displays `Insufficient funds for this debit.` The balance is not changed.

## Running the Program

The code is written in fixed-format COBOL. Compile and run it with GnuCOBOL (`cobc`) or another COBOL compiler. Because the three programs call each other by name, they must all be compiled together. One possible command with GnuCOBOL is:

```bash
cobc -x -o accounts src/cobol/main.cob src/cobol/operations.cob src/cobol/data.cob
./accounts
```

## Known Limitations

- The balance is not persisted, so every run starts at 1000.00.
- There is no student or customer identifier. Only one account exists.
- `ADD` and `SUBTRACT` have no size-error handling.
- `ACCEPT` input is not validated.
- `Operations` contains a `VALUE 1000.00` on `FINAL-BALANCE`, which is never used as the source of truth. It could be removed to avoid confusion.

## Data Flow Sequence Diagram

The diagram below shows how data moves between the user, `MainProgram`, `Operations`, and `DataProgram` for each menu option. The menu loop repeats until the user chooses option 4.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Main as MainProgram (main.cob)
    participant Ops as Operations (operations.cob)
    participant Data as DataProgram (data.cob)

    loop Menu loop until CONTINUE-FLAG = NO
        Main->>User: Display menu (1-4)
        User->>Main: ACCEPT USER-CHOICE

        alt Choice 1 - View balance
            Main->>Ops: CALL 'Operations' USING 'TOTAL '
            Ops->>Data: CALL 'DataProgram' USING 'READ', FINAL-BALANCE
            Note over Data: BALANCE = STORAGE-BALANCE
            Data-->>Ops: FINAL-BALANCE
            Ops->>User: Current balance
        else Choice 2 - Credit account
            Main->>Ops: CALL 'Operations' USING 'CREDIT'
            Ops->>User: Enter credit amount
            User->>Ops: ACCEPT AMOUNT
            Ops->>Data: CALL 'DataProgram' USING 'READ', FINAL-BALANCE
            Note over Data: BALANCE = STORAGE-BALANCE
            Data-->>Ops: FINAL-BALANCE
            Note over Ops: FINAL-BALANCE = FINAL-BALANCE + AMOUNT
            Ops->>Data: CALL 'DataProgram' USING 'WRITE', FINAL-BALANCE
            Note over Data: STORAGE-BALANCE = BALANCE
            Ops->>User: Amount credited. New balance
        else Choice 3 - Debit account
            Main->>Ops: CALL 'Operations' USING 'DEBIT '
            Ops->>User: Enter debit amount
            User->>Ops: ACCEPT AMOUNT
            Ops->>Data: CALL 'DataProgram' USING 'READ', FINAL-BALANCE
            Note over Data: BALANCE = STORAGE-BALANCE
            Data-->>Ops: FINAL-BALANCE
            alt Balance is at least AMOUNT
                Note over Ops: FINAL-BALANCE = FINAL-BALANCE - AMOUNT
                Ops->>Data: CALL 'DataProgram' USING 'WRITE', FINAL-BALANCE
                Note over Data: STORAGE-BALANCE = BALANCE
                Ops->>User: Amount debited. New balance
            else Balance is less than AMOUNT
                Ops->>User: Insufficient funds for this debit
            end
        else Choice 4 - Exit
            Main->>User: Exiting the program. Goodbye!
        else Any other choice
            Main->>User: Invalid choice, please select 1-4
        end
    end
```
